<?php

declare(strict_types=1);

namespace App\Tests\Validators;

use App\Validators\PasswordValidator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** Welke wachtwoorden het beheer accepteert. */
final class PasswordValidatorTest extends TestCase
{
    /** @return iterable<string, array{string}> */
    public static function acceptable(): iterable
    {
        yield 'precies lang genoeg' => [str_repeat('a', PasswordValidator::MIN_LENGTH)];
        yield 'een zin met spaties' => ['vier planken en een zaag'];
        yield 'precies het maximum' => [str_repeat('a', PasswordValidator::MAX_BYTES)];
        yield 'letters met accenten' => ['één crèmekleurige kast'];
    }

    #[DataProvider('acceptable')]
    public function testAccepts(string $password): void
    {
        self::assertSame([], (new PasswordValidator())->validate($password, 'beheerder')->errors());
    }

    /** @return iterable<string, array{string}> */
    public static function unacceptable(): iterable
    {
        yield 'te kort' => [str_repeat('a', PasswordValidator::MIN_LENGTH - 1)];
        // Bcrypt zou alles na 72 bytes stilletjes negeren.
        yield 'te lang' => [str_repeat('a', PasswordValidator::MAX_BYTES + 1)];
        yield 'te lang in bytes, niet in tekens' => [str_repeat('é', 40)];
        yield 'met een onzichtbaar teken' => ["vier planken\0en een zaag"];
        yield 'met de gebruikersnaam erin' => ['mijnBeheerder2026'];
    }

    #[DataProvider('unacceptable')]
    public function testRejects(string $password): void
    {
        self::assertFalse((new PasswordValidator())->validate($password, 'beheerder')->isValid());
    }
}
