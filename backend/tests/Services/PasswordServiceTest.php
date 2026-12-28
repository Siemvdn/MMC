<?php

declare(strict_types=1);

namespace App\Tests\Services;

use App\Config\Config;
use App\Http\CsrfToken;
use App\Http\Session;
use App\Repositories\AdminPasswordRepository;
use App\Repositories\RateLimitRepository;
use App\Services\AdminCredentials;
use App\Services\AuthService;
use App\Services\LoginStatus;
use App\Services\PasswordChangeStatus;
use App\Services\PasswordService;
use App\Services\RateLimiter;
use App\Utils\Logger;
use App\Validators\PasswordValidator;
use PHPUnit\Framework\TestCase;

/**
 * Het wachtwoord wijzigen. Gaat dit fout, dan komt er iemand binnen die er
 * niet hoort, of komt de beheerder er zelf niet meer in (CLAUDE.md §11).
 */
final class PasswordServiceTest extends TestCase
{
    private const USERNAME = 'beheerder';
    private const OLD = 'het-oude-testwachtwoord';
    private const NEW = 'een-heel-nieuw-testwachtwoord';
    private const IP = '198.51.100.7';

    private string $directory;

    private CsrfToken $csrfToken;

    private AuthService $auth;

    private PasswordService $passwords;

    protected function setUp(): void
    {
        $this->directory = sys_get_temp_dir() . '/app-wachtwoord-' . bin2hex(random_bytes(6));

        if (!mkdir($this->directory, 0777, true) && !is_dir($this->directory)) {
            self::fail('De tijdelijke testmap kon niet aangemaakt worden.');
        }

        $_SESSION = [];

        file_put_contents($this->directory . '/.env', sprintf(
            "ADMIN_USERNAME=%s\nADMIN_PASSWORD_HASH=%s\n",
            self::USERNAME,
            password_hash(self::OLD, PASSWORD_BCRYPT, ['cost' => 4]),
        ));

        $session = new Session($this->directory);
        $logger = new Logger($this->directory . '/test.log');
        $rateLimiter = new RateLimiter(new RateLimitRepository($this->directory), 'test-geheim');
        $credentials = new AdminCredentials(
            Config::fromEnvFile($this->directory . '/.env'),
            new AdminPasswordRepository($this->passwordFile()),
            $logger,
        );

        $this->csrfToken = new CsrfToken($session);
        $this->auth = new AuthService($credentials, $session, $this->csrfToken, $rateLimiter, $logger);
        $this->passwords = new PasswordService(
            $credentials,
            $this->auth,
            new PasswordValidator(),
            $rateLimiter,
            $logger,
        );
    }

    protected function tearDown(): void
    {
        foreach ([...(glob($this->directory . '/*') ?: []), $this->directory . '/.env'] as $path) {
            unlink($path);
        }

        rmdir($this->directory);
        $_SESSION = [];
    }

    public function testTheNewPasswordWorksAndTheOldOneNoLongerDoes(): void
    {
        $result = $this->passwords->change(self::OLD, self::NEW, self::IP);

        self::assertSame(PasswordChangeStatus::Success, $result->status);
        self::assertSame(LoginStatus::Failed, $this->login(self::OLD));
        self::assertSame(LoginStatus::Success, $this->login(self::NEW));
    }

    public function testRefusesWithoutTheRightCurrentPassword(): void
    {
        $result = $this->passwords->change('niet-het-wachtwoord', self::NEW, self::IP);

        self::assertSame(PasswordChangeStatus::WrongCurrent, $result->status);
        self::assertFileDoesNotExist($this->passwordFile());
        self::assertSame(LoginStatus::Success, $this->login(self::OLD));
    }

    /** Anders is een gekaapte sessie een manier om het wachtwoord alsnog te raden. */
    public function testGuessingTheCurrentPasswordIsLimited(): void
    {
        for ($i = 0; $i < RateLimiter::MAX_ATTEMPTS; $i++) {
            $this->passwords->change('fout-wachtwoord', self::NEW, self::IP);
        }

        $result = $this->passwords->change(self::OLD, self::NEW, self::IP);

        self::assertSame(PasswordChangeStatus::Blocked, $result->status);
        self::assertSame(LoginStatus::Success, $this->login(self::OLD));
    }

    /** Een te kort nieuw wachtwoord is geen gok naar het huidige. */
    public function testAnInvalidNewPasswordDoesNotCostAnAttempt(): void
    {
        for ($i = 0; $i < RateLimiter::MAX_ATTEMPTS + 1; $i++) {
            $result = $this->passwords->change(self::OLD, 'te-kort', self::IP);
            self::assertSame(PasswordChangeStatus::Invalid, $result->status);
        }

        self::assertSame(
            PasswordChangeStatus::Success,
            $this->passwords->change(self::OLD, self::NEW, self::IP)->status,
        );
    }

    public function testRefusesTheSamePasswordAgain(): void
    {
        $result = $this->passwords->change(self::OLD, self::OLD, self::IP);

        self::assertSame(PasswordChangeStatus::Invalid, $result->status);
        self::assertFileDoesNotExist($this->passwordFile());
    }

    /**
     * Wie zijn wachtwoord wijzigt omdat iemand anders het kent, sluit die
     * ander daarmee ook meteen buiten.
     */
    public function testEndsEverySessionThatUsedTheOldPassword(): void
    {
        $this->login(self::OLD);
        $elsewhere = $_SESSION;

        $this->passwords->change(self::OLD, self::NEW, self::IP);
        self::assertTrue($this->auth->isLoggedIn(), 'Wie het wijzigt, blijft zelf ingelogd.');

        $_SESSION = $elsewhere;
        self::assertFalse($this->auth->isLoggedIn());
    }

    public function testIssuesANewCsrfToken(): void
    {
        $this->login(self::OLD);
        $before = $this->csrfToken->issue();

        $this->passwords->change(self::OLD, self::NEW, self::IP);

        self::assertFalse($this->csrfToken->matches($before));
    }

    public function testNeverStoresOrLogsAPasswordInReadableForm(): void
    {
        $this->passwords->change('fout-wachtwoord', self::NEW, self::IP);
        $this->passwords->change(self::OLD, self::NEW, self::IP);

        foreach (glob($this->directory . '/*') ?: [] as $path) {
            $contents = (string) file_get_contents($path);

            foreach ([self::OLD, self::NEW, 'fout-wachtwoord'] as $password) {
                self::assertStringNotContainsString($password, $contents, basename($path));
            }
        }
    }

    /**
     * Terugvallen op .env zou een wachtwoord dat de beheerder juist had
     * vervangen, stilletjes weer geldig maken.
     */
    public function testADamagedPasswordFileDoesNotBringTheOldPasswordBack(): void
    {
        $this->passwords->change(self::OLD, self::NEW, self::IP);
        file_put_contents($this->passwordFile(), '{ kapot');

        self::assertSame(LoginStatus::NotConfigured, $this->login(self::OLD));
        self::assertFalse($this->auth->isLoggedIn());
    }

    /** De weg terug bij een vergeten wachtwoord: het bestand op de server verwijderen. */
    public function testRemovingThePasswordFileRestoresThePasswordFromEnv(): void
    {
        $this->passwords->change(self::OLD, self::NEW, self::IP);
        unlink($this->passwordFile());

        self::assertSame(LoginStatus::Success, $this->login(self::OLD));
    }

    private function login(string $password): LoginStatus
    {
        return $this->auth->attempt(self::USERNAME, $password, self::IP)->status;
    }

    private function passwordFile(): string
    {
        return $this->directory . '/password.json';
    }
}
