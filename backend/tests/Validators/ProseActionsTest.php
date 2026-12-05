<?php

declare(strict_types=1);

namespace App\Tests\Validators;

use App\Validators\SectionValidator;
use PHPUnit\Framework\TestCase;

/**
 * Knoppen onder een tekstblok, bijvoorbeeld "Bekijk alle leden" op de
 * homepage. Het veld kwam er later bij en mag dus ontbreken.
 */
final class ProseActionsTest extends TestCase
{
    private SectionValidator $validator;

    protected function setUp(): void
    {
        $this->validator = new SectionValidator();
    }

    public function testAcceptsAButtonToAnotherPage(): void
    {
        $result = $this->validator->validate(self::prose([
            'actions' => [['label' => 'Bekijk alle leden', 'target' => 'over-ons']],
        ]), 0);

        self::assertTrue($result->isValid(), $result->asText());
    }

    public function testAcceptsATextBlockFromBeforeButtonsExisted(): void
    {
        self::assertTrue($this->validator->validate(self::prose(), 0)->isValid());
    }

    public function testRejectsAnUnknownDestination(): void
    {
        $result = $this->validator->validate(self::prose([
            'actions' => [['label' => 'Ergens heen', 'target' => 'https://voorbeeld.nl']],
        ]), 0);

        self::assertFalse($result->isValid());
    }

    public function testRejectsMoreThanTwoButtons(): void
    {
        $button = ['label' => 'Knop', 'target' => 'contact'];

        self::assertFalse($this->validator->validate(self::prose(['actions' => [$button, $button, $button]]), 0)->isValid());
    }

    /**
     * @param array<string, mixed> $overrides
     *
     * @return array<string, mixed>
     */
    private static function prose(array $overrides = []): array
    {
        return [
            'type' => 'prose',
            'background' => 'light',
            'heading' => 'Maak kennis met onze leden',
            'text' => 'Een korte tekst.',
            'image' => null,
            'imageAlt' => '',
            'imagePosition' => 'right',
            ...$overrides,
        ];
    }
}
