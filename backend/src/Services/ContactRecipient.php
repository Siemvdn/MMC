<?php

declare(strict_types=1);

namespace App\Services;

use App\Repositories\ContentFile;
use App\Repositories\ContentRepository;
use RuntimeException;

/**
 * Het adres waar berichten uit het contactformulier heen gaan, zoals de klant
 * het in het beheer (Bedrijfsgegevens) heeft ingesteld.
 *
 * Staat in site.json onder `contactFormEmail`. Leeg of ongeldig betekent: val
 * terug op MAIL_TO uit .env. Zo blijft het formulier werken zolang de klant
 * nog niets heeft ingevuld.
 */
final class ContactRecipient
{
    public const FIELD = 'contactFormEmail';

    public function __construct(private readonly ContentRepository $repository)
    {
    }

    /** Het ingestelde adres, of een lege string als er geen geldig adres is. */
    public function address(): string
    {
        try {
            $site = $this->repository->read(ContentFile::Site);
        } catch (RuntimeException) {
            return '';
        }

        $address = $site[self::FIELD] ?? '';

        return is_string($address) && filter_var($address, FILTER_VALIDATE_EMAIL) !== false
            ? $address
            : '';
    }
}
