<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Utils\AtomicJsonFile;
use App\Utils\JsonFileError;

/**
 * Het wachtwoord dat de beheerder zelf heeft ingesteld, als hash (CLAUDE.md §11).
 *
 * Bewust een eigen bestand en niet `.env`. Daar staan ook andere geheimen in,
 * en een webverzoek hoort dat bestand niet te kunnen herschrijven: gaat dat
 * mis, dan ligt de hele site eruit in plaats van alleen de login.
 */
final class AdminPasswordRepository
{
    /** Alleen leesbaar voor de gebruiker waaronder PHP draait, ook op een gedeelde server. */
    private const FILE_PERMISSIONS = 0600;

    private const HASH_KEY = 'passwordHash';

    private readonly AtomicJsonFile $file;

    public function __construct(string $path)
    {
        // Geen backup: een oude wachtwoordhash bewaren heeft geen nut en is
        // alleen iets extra's om te lekken.
        $this->file = new AtomicJsonFile(
            $path,
            keepBackup: false,
            permissions: self::FILE_PERMISSIONS,
        );
    }

    /**
     * @return string|null `null` als er nog nooit een wachtwoord in het beheer
     *         is ingesteld.
     *
     * @throws JsonFileError als het bestand er wel is maar niet te gebruiken
     */
    public function hash(): ?string
    {
        if (!$this->file->exists()) {
            return null;
        }

        $hash = $this->file->read()[self::HASH_KEY] ?? null;

        if (!is_string($hash) || $hash === '') {
            throw new JsonFileError('Het wachtwoordbestand bevat geen hash.');
        }

        return $hash;
    }

    /** @throws JsonFileError als het schrijven mislukt; het oude wachtwoord blijft dan gelden */
    public function save(string $hash): void
    {
        $this->file->write([self::HASH_KEY => $hash]);
    }
}
