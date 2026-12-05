<?php

declare(strict_types=1);

namespace App\Tests\Validators;

use App\Validators\SiteContentValidator;
use PHPUnit\Framework\TestCase;

/**
 * Het logo in site.json: naast de bedrijfsnaam in de kop en de footer van
 * elke pagina, door de klant zelf te uploaden.
 */
final class SiteLogoTest extends TestCase
{
    private SiteContentValidator $validator;

    protected function setUp(): void
    {
        $this->validator = new SiteContentValidator();
    }

    public function testAcceptsAnUploadedLogo(): void
    {
        $result = $this->validator->validate(self::site(['logo' => '/uploads/logo-mmc.png']));

        self::assertTrue($result->isValid(), $result->asText());
    }

    /** Geen logo betekent: het standaardbeeldmerk. */
    public function testAcceptsNoLogo(): void
    {
        self::assertTrue($this->validator->validate(self::site(['logo' => null]))->isValid());
    }

    /**
     * Het veld kwam er later bij. site.json op de server, zonder dit veld,
     * moet geldig blijven.
     */
    public function testAcceptsASiteFileFromBeforeTheLogoExisted(): void
    {
        self::assertTrue($this->validator->validate(self::site())->isValid());
    }

    public function testRejectsALogoOutsideTheUploadFolder(): void
    {
        foreach (['/uploads/../.env', 'https://ander-domein.nl/logo.png', '/src/logo.png'] as $logo) {
            $result = $this->validator->validate(self::site(['logo' => $logo]));

            self::assertFalse($result->isValid(), $logo);
            self::assertStringContainsString('logo', $result->asText());
        }
    }

    public function testAcceptsAContactFormAddressOrNone(): void
    {
        foreach (['', 'collectief@example.com'] as $address) {
            self::assertTrue($this->validator->validate(self::site(['contactFormEmail' => $address]))->isValid());
        }
    }

    public function testRejectsAnInvalidContactFormAddress(): void
    {
        self::assertFalse($this->validator->validate(self::site(['contactFormEmail' => 'geen adres']))->isValid());
    }

    /** Ruimte voor een nummer met de naam van de contactpersoon erbij. */
    public function testAcceptsAPhoneNumberWithAContactName(): void
    {
        $phone = '06-12345678 (vraag naar Jan de Vries, ma t/m vr)';
        $site = self::site();
        $site['contact']['phone'] = $phone;

        self::assertTrue($this->validator->validate($site)->isValid());

        $site['contact']['phone'] = str_repeat('1', 61);
        self::assertFalse($this->validator->validate($site)->isValid());
    }

    /**
     * @param array<string, mixed> $overrides
     *
     * @return array<string, mixed>
     */
    private static function site(array $overrides = []): array
    {
        return [
            'businessName' => 'Meubelmakers Collectief Zeist',
            'contact' => ['phone' => '', 'email' => '', 'area' => ''],
            'sameAs' => [],
            ...$overrides,
        ];
    }
}
