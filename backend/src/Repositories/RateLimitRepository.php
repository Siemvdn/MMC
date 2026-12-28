<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Utils\AtomicJsonFile;
use App\Utils\JsonFileError;

/**
 * Houdt pogingen bij, per soort actie.
 *
 * Er is geen database (§3), dus dit gaat in JSON-bestanden. Bijwerken gebeurt
 * onder één slot, zodat twee gelijktijdige pogingen elkaars telling niet
 * overschrijven.
 *
 * Deze laag telt alleen; wát een teveel is, bepaalt RateLimiter.
 */
final class RateLimitRepository
{
    /**
     * Records ouder dan dit worden bij elke schrijfactie opgeruimd. Zonder dat
     * groeit het bestand eindeloos door met adressen die nooit meer terugkomen
     * — en dat zijn persoonsgegevens die we niet langer hoeven te bewaren dan
     * nodig (§15, bewaartermijn).
     */
    private const MAX_AGE_SECONDS = 86400;

    public function __construct(private readonly string $directory)
    {
    }

    /**
     * @return array{attempts: int, lastAttempt: int}|null
     */
    public function find(string $bucket, string $key): ?array
    {
        return self::recordFrom($this->readAll($bucket)[$key] ?? null);
    }

    /**
     * Past één record aan, zonder dat een ander verzoek er tussendoor kan.
     *
     * @param callable(array{attempts: int, lastAttempt: int}|null): (array{attempts: int, lastAttempt: int}|null) $change
     *        Krijgt het huidige record en geeft het nieuwe terug, of `null`
     *        om niets te wijzigen.
     */
    public function update(string $bucket, string $key, callable $change): void
    {
        $this->fileFor($bucket)->update(
            function (array $records) use ($key, $change): ?array {
                $changed = $change(self::recordFrom($records[$key] ?? null));

                if ($changed === null) {
                    return null;
                }

                return [$key => $changed] + $this->prune($records);
            },
        );
    }

    public function remove(string $bucket, string $key): void
    {
        $this->fileFor($bucket)->update(
            function (array $records) use ($key): ?array {
                if (!array_key_exists($key, $records)) {
                    return null;
                }

                unset($records[$key]);

                return $this->prune($records);
            },
        );
    }

    /**
     * @return array{attempts: int, lastAttempt: int}|null
     */
    private static function recordFrom(mixed $record): ?array
    {
        if (!is_array($record)) {
            return null;
        }

        $attempts = $record['attempts'] ?? null;
        $lastAttempt = $record['lastAttempt'] ?? null;

        if (!is_int($attempts) || !is_int($lastAttempt)) {
            return null;
        }

        return ['attempts' => $attempts, 'lastAttempt' => $lastAttempt];
    }

    /**
     * Een onleesbaar bestand levert een lege telling op in plaats van een
     * fout.
     *
     * Dat is hier de juiste kant om op te falen: raakt het bestand beschadigd,
     * dan mag dat niemand buitensluiten die niets misdaan heeft. Het gevolg is
     * hooguit dat een aanvaller even opnieuw mag beginnen te tellen, en dat
     * weegt niet op tegen een beheerder die er niet meer in komt.
     *
     * @return array<string, mixed>
     */
    private function readAll(string $bucket): array
    {
        $file = $this->fileFor($bucket);

        if (!$file->exists()) {
            return [];
        }

        try {
            return $file->read();
        } catch (JsonFileError) {
            return [];
        }
    }

    /**
     * @param array<string, mixed> $records
     *
     * @return array<string, mixed>
     */
    private function prune(array $records): array
    {
        $cutoff = time() - self::MAX_AGE_SECONDS;

        return array_filter(
            $records,
            static function (mixed $record) use ($cutoff): bool {
                if (!is_array($record)) {
                    return false;
                }

                $lastAttempt = $record['lastAttempt'] ?? null;

                return is_int($lastAttempt) && $lastAttempt > $cutoff;
            },
        );
    }

    private function fileFor(string $bucket): AtomicJsonFile
    {
        // Geen backup: dit zijn vluchtige gegevens, en een .bak zou alleen
        // langer bewaren wat we juist willen opruimen.
        return new AtomicJsonFile(
            $this->directory . '/' . $this->safeBucketName($bucket) . '.json',
            keepBackup: false,
        );
    }

    /**
     * De naam komt uit de code en nooit uit een verzoek, maar dit maakt dat
     * hard in plaats van iets om op te vertrouwen.
     */
    private function safeBucketName(string $bucket): string
    {
        $safe = preg_replace('#[^a-z0-9-]#', '', strtolower($bucket));

        return $safe === null || $safe === '' ? 'onbekend' : $safe;
    }
}
