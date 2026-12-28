<?php

declare(strict_types=1);

namespace App\Services;

/** De uitkomst van het wijzigen van het wachtwoord, met wat de beheerder erover moet weten. */
final class PasswordChangeResult
{
    /** @param list<string> $errors */
    private function __construct(
        public readonly PasswordChangeStatus $status,
        public readonly array $errors = [],
        public readonly int $remainingAttempts = 0,
    ) {
    }

    public static function success(): self
    {
        return new self(PasswordChangeStatus::Success);
    }

    /** @param list<string> $errors */
    public static function invalid(array $errors): self
    {
        return new self(PasswordChangeStatus::Invalid, $errors);
    }

    public static function wrongCurrent(int $remainingAttempts): self
    {
        return new self(PasswordChangeStatus::WrongCurrent, [], $remainingAttempts);
    }

    public static function blocked(): self
    {
        return new self(PasswordChangeStatus::Blocked);
    }
}
