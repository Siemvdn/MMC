<?php

declare(strict_types=1);

namespace App\Services;

use App\Http\CsrfToken;
use App\Http\Session;
use App\Utils\Logger;
use SensitiveParameter;

/**
 * Inloggen, uitloggen en de vraag of iemand ingelogd is (CLAUDE.md §11).
 *
 * Er is één beheerder (§1), dus er is geen gebruikerstabel; waar zijn gegevens
 * wel vandaan komen, weet AdminCredentials. Alleen de hash van het wachtwoord
 * wordt bewaard; het wachtwoord zelf komt nergens voor.
 */
final class AuthService
{
    public const RATE_LIMIT_BUCKET = 'login';

    private const SESSION_KEY = '_ingelogd_als';

    /** Met welk wachtwoord er ingelogd is, zie AdminCredentials::fingerprint(). */
    private const FINGERPRINT_KEY = '_wachtwoordkenmerk';

    public function __construct(
        private readonly AdminCredentials $credentials,
        private readonly Session $session,
        private readonly CsrfToken $csrfToken,
        private readonly RateLimiter $rateLimiter,
        private readonly Logger $logger,
    ) {
    }

    public function attempt(
        string $username,
        #[SensitiveParameter]
        string $password,
        string $clientIp,
    ): LoginResult {
        if (!$this->credentials->isConfigured()) {
            $this->logger->error(
                'Inloggen is niet mogelijk: de gebruikersnaam of de wachtwoordhash ontbreekt.',
            );

            return LoginResult::notConfigured();
        }

        // Meetellen vóór de controle, en pas na een geslaagde login wissen.
        // Zie RateLimiter::registerAttempt() voor het waarom.
        if (!$this->rateLimiter->registerAttempt(self::RATE_LIMIT_BUCKET, $clientIp)) {
            return LoginResult::blocked();
        }

        /*
         * Beide controles draaien altijd, ook als de gebruikersnaam al niet
         * klopt. Zou het wachtwoord dan overgeslagen worden, dan is het
         * antwoord meetbaar sneller — en verraadt de duur van het verzoek dat
         * de gebruikersnaam fout was.
         */
        $usernameMatches = hash_equals($this->credentials->username(), $username);
        $passwordMatches = password_verify($password, $this->credentials->passwordHash());

        if (!$usernameMatches || !$passwordMatches) {
            // Wel loggen, want herhaalde mislukte pogingen zijn het signaal
            // dat iemand aan het proberen is. Zonder de ingevoerde gegevens:
            // die horen niet in een logbestand.
            $this->logger->error('Mislukte inlogpoging.');

            return LoginResult::failed(
                $this->rateLimiter->remainingAttempts(self::RATE_LIMIT_BUCKET, $clientIp),
            );
        }

        $this->beginSession();
        $this->rateLimiter->clear(self::RATE_LIMIT_BUCKET, $clientIp);

        return LoginResult::success();
    }

    /**
     * Begint een ingelogde sessie, of vernieuwt de huidige na een gewijzigd
     * wachtwoord.
     *
     * Het sessie-ID wordt daarbij vervangen (§11). Zou dat hetzelfde blijven,
     * dan kan iemand die de beheerder vooraf een bekend ID heeft aangepraat,
     * na diens login op dezelfde sessie meeliften.
     */
    public function beginSession(): void
    {
        $this->session->regenerate();
        $this->csrfToken->rotate();
        $this->session->set(self::SESSION_KEY, $this->credentials->username());
        $this->session->set(self::FINGERPRINT_KEY, $this->credentials->fingerprint());
    }

    public function logout(): void
    {
        $this->csrfToken->forget();
        $this->session->remove(self::SESSION_KEY);
        $this->session->remove(self::FINGERPRINT_KEY);

        // Niet alleen de sleutel weghalen maar de hele sessie ongeldig maken,
        // server-side (§11).
        $this->session->destroy();
    }

    public function isLoggedIn(): bool
    {
        return $this->username() !== null;
    }

    /**
     * Wie er ingelogd is, of `null`.
     *
     * Een sessie van vóór een gewijzigd wachtwoord telt niet meer. Wie zijn
     * wachtwoord wijzigt omdat iemand anders het kent, moet die ander daarmee
     * ook echt buitensluiten, en niet pas als diens sessie vanzelf verloopt.
     */
    public function username(): ?string
    {
        $username = $this->session->get(self::SESSION_KEY);
        $fingerprint = $this->session->get(self::FINGERPRINT_KEY);

        if (!is_string($username) || $username === '' || !is_string($fingerprint)) {
            return null;
        }

        return hash_equals($this->credentials->fingerprint(), $fingerprint) ? $username : null;
    }
}
