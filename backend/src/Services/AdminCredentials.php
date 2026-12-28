<?php

declare(strict_types=1);

namespace App\Services;

use App\Config\Config;
use App\Repositories\AdminPasswordRepository;
use App\Utils\JsonFileError;
use App\Utils\Logger;
use SensitiveParameter;

/**
 * Met welke gegevens de beheerder inlogt.
 *
 * De gebruikersnaam staat in `.env`. Het wachtwoord ook, tot de beheerder het
 * in het beheer wijzigt: vanaf dan geldt alleen dat nieuwe, en doet de hash in
 * `.env` niet meer mee. Wordt het bestand met het nieuwe wachtwoord op de
 * server verwijderd, dan geldt `.env` weer. Dat is de weg terug bij een
 * vergeten wachtwoord, en die vraagt dus toegang tot de server zelf.
 */
final class AdminCredentials
{
    public function __construct(
        private readonly Config $config,
        private readonly AdminPasswordRepository $passwords,
        private readonly Logger $logger,
    ) {
    }

    public function username(): string
    {
        return $this->config->get('ADMIN_USERNAME');
    }

    /**
     * De hash waar een wachtwoord tegen gecontroleerd wordt.
     *
     * Een lege tekst betekent dat inloggen niet kan. Dat gebeurt ook als het
     * wachtwoordbestand beschadigd is. Stilletjes terugvallen op `.env` zou
     * dan een oud wachtwoord weer geldig maken, terwijl de beheerder denkt dat
     * het vervangen is.
     */
    public function passwordHash(): string
    {
        try {
            return $this->passwords->hash() ?? $this->config->get('ADMIN_PASSWORD_HASH');
        } catch (JsonFileError $exception) {
            $this->logger->error('Het wachtwoordbestand is niet te lezen; inloggen kan niet.', $exception);

            return '';
        }
    }

    public function isConfigured(): bool
    {
        return $this->username() !== '' && $this->passwordHash() !== '';
    }

    /**
     * Herkent het huidige wachtwoord zonder er iets over prijs te geven.
     *
     * Elke sessie onthoudt deze waarde. Verandert het wachtwoord, dan verandert
     * die ook, en is elke sessie van daarvoor ongeldig.
     */
    public function fingerprint(): string
    {
        return hash('sha256', $this->passwordHash());
    }

    /** @throws JsonFileError als het opslaan mislukt */
    public function replacePassword(#[SensitiveParameter] string $password): void
    {
        $this->passwords->save(password_hash($password, PASSWORD_DEFAULT));
    }
}
