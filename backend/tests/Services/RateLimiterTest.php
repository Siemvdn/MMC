<?php

declare(strict_types=1);

namespace App\Tests\Services;

use App\Repositories\RateLimitRepository;
use App\Services\RateLimiter;
use PHPUnit\Framework\TestCase;

/**
 * De rate limiter is wat brute force tegenhoudt (CLAUDE.md §11). Telt hij
 * verkeerd, dan is er geen bovengrens meer aan het aantal gokpogingen.
 */
final class RateLimiterTest extends TestCase
{
    private const BUCKET = 'login';
    private const IP = '198.51.100.7';

    private string $directory;

    private RateLimiter $limiter;

    /** De tijd volgens de rate limiter; tests zetten hem zelf vooruit. */
    private int $now;

    protected function setUp(): void
    {
        $this->directory = sys_get_temp_dir() . '/app-limiet-' . bin2hex(random_bytes(6));

        if (!mkdir($this->directory, 0777, true) && !is_dir($this->directory)) {
            self::fail('De tijdelijke testmap kon niet aangemaakt worden.');
        }

        $this->now = time();
        $this->limiter = new RateLimiter(
            new RateLimitRepository($this->directory),
            'test-geheim',
            fn (): int => $this->now,
        );
    }

    protected function tearDown(): void
    {
        foreach (glob($this->directory . '/*') ?: [] as $path) {
            unlink($path);
        }

        rmdir($this->directory);
    }

    public function testStartsWithTheFullNumberOfAttempts(): void
    {
        self::assertSame(RateLimiter::MAX_ATTEMPTS, $this->limiter->remainingAttempts(self::BUCKET, self::IP));
        self::assertFalse($this->limiter->isBlocked(self::BUCKET, self::IP));
    }

    public function testCountsDownWithEveryFailure(): void
    {
        $this->limiter->registerAttempt(self::BUCKET, self::IP);

        self::assertSame(RateLimiter::MAX_ATTEMPTS - 1, $this->limiter->remainingAttempts(self::BUCKET, self::IP));
    }

    public function testBlocksAfterTheMaximum(): void
    {
        for ($i = 0; $i < RateLimiter::MAX_ATTEMPTS; $i++) {
            self::assertFalse($this->limiter->isBlocked(self::BUCKET, self::IP));
            $this->limiter->registerAttempt(self::BUCKET, self::IP);
        }

        self::assertTrue($this->limiter->isBlocked(self::BUCKET, self::IP));
        self::assertSame(0, $this->limiter->remainingAttempts(self::BUCKET, self::IP));
    }

    public function testAFailureFromOneAddressDoesNotBlockAnother(): void
    {
        for ($i = 0; $i < RateLimiter::MAX_ATTEMPTS; $i++) {
            $this->limiter->registerAttempt(self::BUCKET, self::IP);
        }

        self::assertTrue($this->limiter->isBlocked(self::BUCKET, self::IP));
        self::assertFalse($this->limiter->isBlocked(self::BUCKET, '203.0.113.9'));
    }

    public function testASuccessfulAttemptWipesTheHistory(): void
    {
        $this->limiter->registerAttempt(self::BUCKET, self::IP);
        $this->limiter->registerAttempt(self::BUCKET, self::IP);

        $this->limiter->clear(self::BUCKET, self::IP);

        self::assertSame(RateLimiter::MAX_ATTEMPTS, $this->limiter->remainingAttempts(self::BUCKET, self::IP));
    }

    public function testCountsAreKeptPerBucket(): void
    {
        for ($i = 0; $i < RateLimiter::MAX_ATTEMPTS; $i++) {
            $this->limiter->registerAttempt('login', self::IP);
        }

        self::assertTrue($this->limiter->isBlocked('login', self::IP));
        self::assertFalse($this->limiter->isBlocked('contact', self::IP));
    }

    /**
     * Een IP-adres is een persoonsgegeven. Er hoort geen lijst met adressen
     * van iedereen die zich vertypte op schijf te staan (§15).
     */
    public function testTheAddressIsNotStoredInReadableForm(): void
    {
        $this->limiter->registerAttempt(self::BUCKET, self::IP);

        $contents = file_get_contents($this->directory . '/login.json');

        self::assertIsString($contents);
        self::assertStringNotContainsString(self::IP, $contents);
    }

    /** Een oud record telt niet meer mee; anders zou een blokkade eeuwig duren. */
    public function testAnAttemptOutsideTheWindowNoLongerCounts(): void
    {
        $this->useAllAttempts();
        self::assertTrue($this->limiter->isBlocked(self::BUCKET, self::IP));

        $this->now += RateLimiter::WINDOW_SECONDS + 1;

        self::assertFalse($this->limiter->isBlocked(self::BUCKET, self::IP));
        self::assertTrue($this->limiter->registerAttempt(self::BUCKET, self::IP));
    }

    /**
     * De blokkade duurt vanaf de laatste poging een vol kwartier. Vanaf de
     * eerste gerekend kon hij al na een paar seconden voorbij zijn.
     */
    public function testTheBlockLastsTheFullWindowAfterTheLastAttempt(): void
    {
        $this->limiter->registerAttempt(self::BUCKET, self::IP);
        $this->now += RateLimiter::WINDOW_SECONDS - 10;

        for ($i = 1; $i < RateLimiter::MAX_ATTEMPTS; $i++) {
            self::assertTrue($this->limiter->registerAttempt(self::BUCKET, self::IP));
        }

        $this->now += RateLimiter::WINDOW_SECONDS - 10;

        self::assertFalse($this->limiter->registerAttempt(self::BUCKET, self::IP));
    }

    /** Hoe de pogingen ook verdeeld worden: nooit meer dan vijf binnen een minuut. */
    public function testNeverAllowsMoreThanFiveAttemptsWithinOneMinute(): void
    {
        $allowedAt = [];

        for ($second = 0; $second < 3600; $second += 5) {
            if ($this->limiter->registerAttempt(self::BUCKET, self::IP)) {
                $allowedAt[] = $this->now;
            }

            $this->now += 5;
        }

        foreach ($allowedAt as $start) {
            $withinMinute = array_filter(
                $allowedAt,
                static fn (int $moment): bool => $moment >= $start && $moment < $start + 60,
            );

            self::assertLessThanOrEqual(RateLimiter::MAX_ATTEMPTS, count($withinMinute));
        }
    }

    /** Doorgaan tijdens de blokkade verlengt hem niet, anders is hij eindeloos te rekken. */
    public function testARefusedAttemptDoesNotExtendTheBlock(): void
    {
        $this->useAllAttempts();
        $this->now += RateLimiter::WINDOW_SECONDS - 10;
        self::assertFalse($this->limiter->registerAttempt(self::BUCKET, self::IP));

        $this->now += 20;

        self::assertTrue($this->limiter->registerAttempt(self::BUCKET, self::IP));
    }

    /** Eén aansluiting heeft bij IPv6 miljarden adressen; wisselen mag niet helpen. */
    public function testAddressesInTheSameIpv6NetworkShareOneCounter(): void
    {
        for ($i = 0; $i < RateLimiter::MAX_ATTEMPTS; $i++) {
            $this->limiter->registerAttempt(self::BUCKET, sprintf('2001:db8:1:2::%x', $i + 1));
        }

        self::assertTrue($this->limiter->isBlocked(self::BUCKET, '2001:db8:1:2:aaaa:bbbb:cccc:dddd'));
        self::assertFalse($this->limiter->isBlocked(self::BUCKET, '2001:db8:1:3::1'));
    }

    /** Als IPv6 geschreven IPv4-adressen beginnen allemaal hetzelfde, maar zijn van verschillende mensen. */
    public function testIpv4AddressesWrittenAsIpv6AreKeptApart(): void
    {
        for ($i = 0; $i < RateLimiter::MAX_ATTEMPTS; $i++) {
            $this->limiter->registerAttempt(self::BUCKET, '::ffff:198.51.100.7');
        }

        self::assertTrue($this->limiter->isBlocked(self::BUCKET, '::ffff:198.51.100.7'));
        self::assertFalse($this->limiter->isBlocked(self::BUCKET, '::ffff:203.0.113.9'));
    }

    private function useAllAttempts(): void
    {
        for ($i = 0; $i < RateLimiter::MAX_ATTEMPTS; $i++) {
            $this->limiter->registerAttempt(self::BUCKET, self::IP);
        }
    }
}
