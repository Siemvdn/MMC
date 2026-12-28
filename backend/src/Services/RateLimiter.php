<?php

declare(strict_types=1);

namespace App\Services;

use App\Repositories\RateLimitRepository;
use Closure;

/**
 * Bepaalt wanneer er te vaak geprobeerd is (CLAUDE.md §9, §11).
 *
 * Gebruikt voor het inlogformulier, het wijzigen van het wachtwoord en het
 * contactformulier. De telling zelf staat in RateLimitRepository; hier staat
 * het beleid.
 */
final class RateLimiter
{
    /** Vijf pogingen, met daarna een tijdelijke blokkade (CLAUDE.md §11). */
    public const MAX_ATTEMPTS = 5;

    /**
     * Zo lang na de laatste poging begint de telling opnieuw. Vijftien minuten
     * is lang genoeg om geautomatiseerd raden onaantrekkelijk te maken, en
     * kort genoeg dat iemand die zich vertypte niet zijn middag kwijt is.
     *
     * Er wordt gerekend vanaf de láátste poging, niet vanaf de eerste. Vanaf
     * de eerste zou iemand die vier keer probeert, wacht tot het tijdsbestek
     * bijna om is en dan doorgaat, er binnen één minuut acht of negen
     * doorheen krijgen.
     */
    public const WINDOW_SECONDS = 900;

    /** De eerste helft van een IPv6-adres: het netwerk, niet het apparaat. */
    private const IPV6_NETWORK_BYTES = 8;

    /** Hiermee begint een IPv4-adres dat als IPv6 geschreven is (::ffff:1.2.3.4). */
    private const IPV4_MAPPED_PREFIX = "\0\0\0\0\0\0\0\0\0\0\xff\xff";

    /**
     * @param Closure(): int|null $clock De tijd in seconden; alleen tests geven
     *        een eigen klok mee, zodat ze geen kwartier hoeven te wachten.
     */
    public function __construct(
        private readonly RateLimitRepository $repository,
        private readonly string $secret,
        private readonly ?Closure $clock = null,
    ) {
    }

    /**
     * Telt een poging mee, en zegt of die nog mag.
     *
     * Roep dit aan vóór de controle waar het om gaat, niet erna. Tellen en
     * beslissen gebeuren hier in één beweging. Zou de telling pas ná een
     * mislukte controle ophogen, dan zien veertig verzoeken die tegelijk
     * binnenkomen allemaal nog "nul pogingen" en worden er veertig
     * wachtwoorden geprobeerd in plaats van vijf.
     *
     * Een geweigerde poging telt niet mee: de blokkade duurt een kwartier en
     * wordt niet steeds opnieuw verlengd door ertegenaan te blijven duwen.
     */
    public function registerAttempt(string $bucket, string $identifier): bool
    {
        $allowed = false;

        $this->repository->update(
            $bucket,
            $this->keyFor($identifier),
            function (?array $record) use (&$allowed): ?array {
                $attempts = $this->countedAttempts($record);

                if ($attempts >= self::MAX_ATTEMPTS) {
                    return null;
                }

                $allowed = true;

                return ['attempts' => $attempts + 1, 'lastAttempt' => $this->now()];
            },
        );

        return $allowed;
    }

    /** Hoeveel pogingen er nog over zijn. Nul betekent geblokkeerd. */
    public function remainingAttempts(string $bucket, string $identifier): int
    {
        $record = $this->repository->find($bucket, $this->keyFor($identifier));

        return max(0, self::MAX_ATTEMPTS - $this->countedAttempts($record));
    }

    public function isBlocked(string $bucket, string $identifier): bool
    {
        return $this->remainingAttempts($bucket, $identifier) === 0;
    }

    /** Na een geslaagde poging telt het verleden niet meer mee. */
    public function clear(string $bucket, string $identifier): void
    {
        $this->repository->remove($bucket, $this->keyFor($identifier));
    }

    /** @param array{attempts: int, lastAttempt: int}|null $record */
    private function countedAttempts(?array $record): int
    {
        if ($record === null || $this->now() - $record['lastAttempt'] > self::WINDOW_SECONDS) {
            return 0;
        }

        return $record['attempts'];
    }

    private function now(): int
    {
        return $this->clock === null ? time() : ($this->clock)();
    }

    /**
     * Het IP-adres wordt niet zelf opgeslagen maar als HMAC.
     *
     * Een IP-adres is een persoonsgegeven, en een lijst met adressen van
     * iedereen die zich vertypte is meer dan we nodig hebben (§15,
     * dataminimalisatie). Tellen kan prima op een afgeleide. Een gewone hash
     * zou hier te weinig zijn — er zijn maar vier miljard IPv4-adressen, dus
     * die zijn zo teruggerekend. Met APP_SECRET als sleutel kan dat niet.
     */
    private function keyFor(string $identifier): string
    {
        return hash_hmac('sha256', self::networkOf($identifier), $this->secret);
    }

    /**
     * Bij IPv6 telt het netwerk en niet het losse adres.
     *
     * Eén gewone internetaansluiting krijgt daar miljarden adressen, waar het
     * apparaat vrij uit kiest. Zou elk adres zijn eigen teller hebben, dan
     * begint wie van adres wisselt steeds opnieuw bij nul.
     */
    private static function networkOf(string $identifier): string
    {
        if (filter_var($identifier, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6) === false) {
            return $identifier;
        }

        $address = (string) inet_pton($identifier);

        // Dit is eigenlijk een IPv4-adres. Alleen de eerste helft gebruiken
        // zou iedereen met zo'n adres op één hoop gooien.
        if (str_starts_with($address, self::IPV4_MAPPED_PREFIX)) {
            return $identifier;
        }

        return bin2hex(substr($address, 0, self::IPV6_NETWORK_BYTES));
    }
}
