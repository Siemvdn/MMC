<?php

declare(strict_types=1);

namespace App\Services;

use App\Config\Config;
use App\Utils\Logger;
use App\Validators\ContactValidator;

/**
 * Het contactformulier: valideert, verstuurt een mail, en bewaart niets
 * (CLAUDE.md §10, §15 — en de belofte op de contactpagina zelf).
 */
final class ContactService
{
    public const RATE_LIMIT_BUCKET = 'contact';

    private const SUBJECT = 'Nieuwe aanvraag via het contactformulier';

    /**
     * Een onzichtbaar veld in het formulier. Een mens ziet het niet en laat
     * het leeg; een spambot vult elk veld in dat hij vindt. Is het gevuld,
     * dan krijgt de afzender gewoon "verstuurd" te zien, maar gaat er geen
     * mail uit: zo leert de bot niet dat hij betrapt is.
     */
    public const HONEYPOT_FIELD = 'website';

    public function __construct(
        private readonly Config $config,
        private readonly ContactValidator $validator,
        private readonly RateLimiter $rateLimiter,
        private readonly Mailer $mailer,
        private readonly Logger $logger,
        private readonly ?ContactRecipient $recipient = null,
    ) {
    }

    /** @param array<array-key, mixed> $body */
    public function send(array $body, string $clientIp): ContactResult
    {
        if ($this->rateLimiter->isBlocked(self::RATE_LIMIT_BUCKET, $clientIp)) {
            return ContactResult::blocked();
        }

        /*
         * Elke poging telt mee, ook een geldige. Anders dan bij inloggen is er
         * hier geen "juist antwoord" dat de teller weer op nul zet — het doel
         * is spam beperken, niet raden tegenhouden.
         */
        $this->rateLimiter->registerFailure(self::RATE_LIMIT_BUCKET, $clientIp);

        if ($this->isFilledByBot($body)) {
            return ContactResult::success();
        }

        $validation = $this->validator->validate($body);

        if (!$validation->isValid()) {
            return ContactResult::invalid($validation->errors());
        }

        $submission = ContactSubmission::fromValidatedBody($body);

        // Het adres uit het beheer gaat voor; MAIL_TO is de terugvaloptie.
        $to = $this->recipient?->address() ?: $this->config->get('MAIL_TO');
        $from = $this->config->get('MAIL_FROM');

        if ($to === '' || $from === '') {
            $this->logger->error(
                'Contactformulier kan geen mail versturen: geen ontvanger (beheer of MAIL_TO) of geen MAIL_FROM.',
            );

            return ContactResult::mailFailed();
        }

        $sent = $this->mailer->send(
            $to,
            $from,
            $submission->email,
            self::SUBJECT,
            self::bodyFor($submission),
        );

        if (!$sent) {
            $this->logger->error('Het versturen van de contactmail is mislukt.');

            return ContactResult::mailFailed();
        }

        return ContactResult::success();
    }

    /** @param array<array-key, mixed> $body */
    private function isFilledByBot(array $body): bool
    {
        $trap = $body[self::HONEYPOT_FIELD] ?? '';

        return is_string($trap) && trim($trap) !== '';
    }

    private static function bodyFor(ContactSubmission $submission): string
    {
        return implode("\n", [
            sprintf('Naam: %s', $submission->name),
            sprintf('E-mailadres: %s', $submission->email),
            '',
            $submission->message,
        ]);
    }
}
