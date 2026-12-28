<?php

declare(strict_types=1);

namespace App\Services;

use App\Utils\JsonFileError;
use App\Utils\Logger;
use App\Validators\PasswordValidator;
use SensitiveParameter;

/**
 * Het beheerwachtwoord wijzigen (CLAUDE.md §11).
 *
 * Kan alleen als je ingelogd bent én het huidige wachtwoord nog eens geeft.
 * Zonder dat laatste is een openstaand scherm op een onbeheerde computer
 * genoeg om de echte beheerder voorgoed buiten te sluiten.
 */
final class PasswordService
{
    /** Los van het inloggen: hier mistikken mag de login niet blokkeren. */
    public const RATE_LIMIT_BUCKET = 'password-change';

    public function __construct(
        private readonly AdminCredentials $credentials,
        private readonly AuthService $auth,
        private readonly PasswordValidator $validator,
        private readonly RateLimiter $rateLimiter,
        private readonly Logger $logger,
    ) {
    }

    /** @throws JsonFileError als het opslaan mislukt; het oude wachtwoord blijft dan gelden */
    public function change(
        #[SensitiveParameter]
        string $current,
        #[SensitiveParameter]
        string $new,
        string $clientIp,
    ): PasswordChangeResult {
        // Eerst de eisen: een te kort nieuw wachtwoord hoort geen poging te kosten.
        $validation = $this->validator->validate($new, $this->credentials->username());

        if (!$validation->isValid()) {
            return PasswordChangeResult::invalid($validation->errors());
        }

        // Anders is een gekaapte sessie een manier om het wachtwoord alsnog
        // onbeperkt te raden, buiten de limiet op het inloggen om.
        if (!$this->rateLimiter->registerAttempt(self::RATE_LIMIT_BUCKET, $clientIp)) {
            return PasswordChangeResult::blocked();
        }

        if (!password_verify($current, $this->credentials->passwordHash())) {
            $this->logger->error('Wachtwoord wijzigen geweigerd: het huidige wachtwoord klopte niet.');

            return PasswordChangeResult::wrongCurrent(
                $this->rateLimiter->remainingAttempts(self::RATE_LIMIT_BUCKET, $clientIp),
            );
        }

        $this->rateLimiter->clear(self::RATE_LIMIT_BUCKET, $clientIp);

        if (hash_equals($current, $new)) {
            return PasswordChangeResult::invalid(['Kies een ander wachtwoord dan het huidige.']);
        }

        $this->credentials->replacePassword($new);

        // Elke sessie van vóór dit moment is nu ongeldig, ook deze. De
        // beheerder die het wijzigde, blijft wel ingelogd.
        $this->auth->beginSession();
        $this->logger->info('Het beheerwachtwoord is gewijzigd.');

        return PasswordChangeResult::success();
    }
}
