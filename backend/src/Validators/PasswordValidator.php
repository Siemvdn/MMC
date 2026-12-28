<?php

declare(strict_types=1);

namespace App\Validators;

use SensitiveParameter;

/**
 * De eisen aan een nieuw beheerwachtwoord.
 *
 * Lengte is wat een wachtwoord sterk maakt. Regels als "minstens één cijfer en
 * één leesteken" staan er bewust niet: die leveren vooral Welkom01! op.
 */
final class PasswordValidator
{
    /** Gelijk aan MINIMUM_LENGTH in tools/hash-password.php en aan de frontend. */
    public const MIN_LENGTH = 12;

    /**
     * Bcrypt kijkt niet verder dan 72 bytes. Een langer wachtwoord zou gewoon
     * werken, maar alles daarna telt stilletjes niet mee.
     */
    public const MAX_BYTES = 72;

    public function validate(#[SensitiveParameter] string $password, string $username): ValidationResult
    {
        $result = new ValidationResult();

        if (mb_strlen($password) < self::MIN_LENGTH) {
            $result->add(sprintf('Het nieuwe wachtwoord moet minstens %d tekens lang zijn.', self::MIN_LENGTH));
        }

        if (strlen($password) > self::MAX_BYTES) {
            $result->add(sprintf('Het nieuwe wachtwoord mag hoogstens %d tekens lang zijn.', self::MAX_BYTES));
        }

        if (preg_match('/[\x00-\x1F\x7F]/', $password) === 1) {
            $result->add('Het nieuwe wachtwoord bevat een teken dat niet kan.');
        }

        if ($username !== '' && mb_stripos($password, $username) !== false) {
            $result->add('Gebruik uw gebruikersnaam niet in het wachtwoord.');
        }

        return $result;
    }
}
