<?php

declare(strict_types=1);

namespace App\Tests\Validators;

use App\Validators\SectionValidator;
use PHPUnit\Framework\TestCase;

/**
 * De projecten van de leden. Alleen de titel is verplicht: maker, soort
 * project en beschrijving mogen leeg blijven, en dan valt die regel op de
 * site gewoon weg.
 */
final class ProjectsSectionTest extends TestCase
{
    private SectionValidator $validator;

    protected function setUp(): void
    {
        $this->validator = new SectionValidator();
    }

    public function testAcceptsACompleteProject(): void
    {
        $result = $this->validator->validate(self::section([self::project()]), 0);

        self::assertTrue($result->isValid(), $result->asText());
    }

    public function testAcceptsAProjectWithOnlyATitle(): void
    {
        $project = self::project([
            'maker' => '',
            'category' => '',
            'description' => '',
            'image' => null,
            'imageAlt' => '',
        ]);

        self::assertTrue($this->validator->validate(self::section([$project]), 0)->isValid());
    }

    public function testRejectsAProjectWithoutTitle(): void
    {
        $result = $this->validator->validate(self::section([self::project(['title' => ''])]), 0);

        self::assertFalse($result->isValid());
        self::assertStringContainsString('title', $result->asText());
    }

    public function testRejectsAMissingField(): void
    {
        $project = self::project();
        unset($project['category']);

        $result = $this->validator->validate(self::section([$project]), 0);

        self::assertFalse($result->isValid());
        self::assertStringContainsString('category', $result->asText());
    }

    public function testRejectsADescriptionThatIsTooLong(): void
    {
        $project = self::project(['description' => str_repeat('a', 601)]);

        $result = $this->validator->validate(self::section([$project]), 0);

        self::assertFalse($result->isValid());
        self::assertStringContainsString('description', $result->asText());
    }

    /** Een project heeft geen eigen webadres; dat veld hoort alleen bij een lid. */
    public function testRejectsAWebsiteOnAProject(): void
    {
        $project = self::project();
        $project['website'] = 'https://voorbeeld.nl';

        self::assertFalse($this->validator->validate(self::section([$project]), 0)->isValid());
    }

    public function testRejectsMoreThanThirtyProjects(): void
    {
        $projects = array_fill(0, 31, self::project());

        self::assertFalse($this->validator->validate(self::section($projects), 0)->isValid());
    }

    public function testRejectsProjectsThatAreNotAList(): void
    {
        $section = self::section([]);
        $section['projects'] = ['eerste' => self::project()];

        self::assertFalse($this->validator->validate($section, 0)->isValid());
    }

    /**
     * Het verhaal en de extra foto's kwamen later. Projecten die al op de
     * server stonden, hebben ze niet en moeten geldig blijven.
     */
    public function testAcceptsAProjectWithoutStoryAndPhotos(): void
    {
        $project = self::project();
        unset($project['story'], $project['photos']);

        self::assertTrue($this->validator->validate(self::section([$project]), 0)->isValid());
    }

    public function testAcceptsAProjectWithAnEmptyStoryAndNoPhotos(): void
    {
        $project = self::project(['story' => '', 'photos' => []]);

        self::assertTrue($this->validator->validate(self::section([$project]), 0)->isValid());
    }

    public function testRejectsAStoryThatIsTooLong(): void
    {
        $project = self::project(['story' => str_repeat('a', 2001)]);

        $result = $this->validator->validate(self::section([$project]), 0);

        self::assertFalse($result->isValid());
        self::assertStringContainsString('story', $result->asText());
    }

    public function testRejectsAnExtraPhotoWithoutDescription(): void
    {
        $project = self::project(['photos' => [['image' => '/uploads/detail.webp', 'imageAlt' => ' ']]]);

        $result = $this->validator->validate(self::section([$project]), 0);

        self::assertFalse($result->isValid());
        self::assertStringContainsString('alt-tekst', $result->asText());
    }

    /** Een extra foto moet een echte upload zijn; een leeg plekje laat je weg. */
    public function testRejectsAnExtraPhotoOutsideTheUploadFolder(): void
    {
        $project = self::project(['photos' => [['image' => '/../.env', 'imageAlt' => 'Iets']]]);

        self::assertFalse($this->validator->validate(self::section([$project]), 0)->isValid());
    }

    public function testRejectsMoreThanTenExtraPhotos(): void
    {
        $photo = ['image' => '/uploads/detail.webp', 'imageAlt' => 'Detail'];
        $project = self::project(['photos' => array_fill(0, 11, $photo)]);

        self::assertFalse($this->validator->validate(self::section([$project]), 0)->isValid());
    }

    /** Extra foto's horen bij een project, niet bij een lid. */
    public function testRejectsPhotosOnAMember(): void
    {
        $section = [
            'type' => 'members',
            'background' => 'light',
            'heading' => 'Leden',
            'intro' => '',
            'members' => [[
                'name' => 'Een lid',
                'specialty' => '',
                'website' => '',
                'image' => null,
                'imageAlt' => '',
                'photos' => [],
            ]],
        ];

        self::assertFalse($this->validator->validate($section, 0)->isValid());
    }

    /**
     * @param array<string, mixed> $overrides
     *
     * @return array<string, mixed>
     */
    private static function project(array $overrides = []): array
    {
        return [
            'title' => 'Eiken eettafel',
            'maker' => 'Een lid',
            'category' => 'Tafel',
            'description' => 'Een korte beschrijving.',
            'image' => '/uploads/tafel.webp',
            'imageAlt' => 'Eiken eettafel in een woonkamer',
            'story' => 'Hoe de tafel tot stand kwam.',
            'photos' => [['image' => '/uploads/tafel-detail.webp', 'imageAlt' => 'Detail van het blad']],
            ...$overrides,
        ];
    }

    /**
     * @param list<array<string, mixed>> $projects
     *
     * @return array<string, mixed>
     */
    private static function section(array $projects): array
    {
        return [
            'type' => 'projects',
            'background' => 'light',
            'heading' => 'Alle projecten',
            'intro' => '',
            'projects' => $projects,
        ];
    }
}
