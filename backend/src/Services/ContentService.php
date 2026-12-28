<?php

declare(strict_types=1);

namespace App\Services;

use App\Repositories\ContentFile;
use App\Repositories\ContentNotFound;
use App\Repositories\ContentRepository;
use App\Repositories\ContentUnavailable;

/**
 * Maakt paginacontent klaar voor de frontend.
 *
 * Deze laag weet niets van HTTP en niets van hoe content is opgeslagen. Ze
 * beantwoordt één vraag: wat heeft een pagina nodig om getoond te worden?
 */
final class ContentService
{
    /**
     * Sectietypes waarvan een lege lijst betekent: nog niet aangeleverd. Per
     * type het veld dat de lijst bevat.
     */
    private const LIST_FIELDS = [
        'list' => 'items',
        'members' => 'members',
        'projects' => 'projects',
    ];

    public function __construct(
        private readonly ContentRepository $repository,
        private readonly ImageDimensions $dimensions,
    ) {
    }

    /**
     * Levert de content van één pagina, inclusief de sitebrede gegevens.
     *
     * Die laatste zitten er bewust bij in plaats van achter een eigen
     * endpoint: elke pagina heeft ze nodig voor de footer, en één verzoek in
     * plaats van twee scheelt een netwerkronde vóór de eerste weergave
     * (CLAUDE.md §12, LCP). De endpointlijst uit §9 blijft daarmee precies
     * zoals hij daar staat.
     *
     * @return array<string, mixed>
     *
     * @throws ContentNotFound als het bestand ontbreekt
     * @throws ContentUnavailable als het bestand onleesbaar is
     */
    public function pageContent(ContentFile $page): array
    {
        $content = $this->withoutNotes($this->repository->read($page));

        $content['sections'] = array_map(
            $this->withPhotoSizes(...),
            $this->withoutUnfilledSections($content['sections'] ?? null),
        );
        $site = $this->withoutNotes($this->repository->read(ContentFile::Site));

        // Het ontvangstadres van het contactformulier is van de server, niet
        // van de bezoeker: op de site zou het spambots juist helpen.
        unset($site[ContactRecipient::FIELD]);

        $content['site'] = $site;

        return $content;
    }

    /**
     * Zet bij elk project de afmetingen van de hoofdfoto.
     *
     * Alleen in dit antwoord, nooit in het contentbestand. Een project zonder
     * leesbare foto krijgt het veld niet.
     */
    private function withPhotoSizes(mixed $section): mixed
    {
        if (!is_array($section) || !is_array($section['projects'] ?? null)) {
            return $section;
        }

        foreach ($section['projects'] as $index => $project) {
            $size = is_array($project) ? $this->dimensions->of($project['image'] ?? null) : null;

            if ($size !== null) {
                $section['projects'][$index]['imageSize'] = $size;
            }
        }

        return $section;
    }

    /**
     * Haalt elke sleutel weg die met een underscore begint, op elk niveau.
     *
     * Dat is niet alleen opruimen. In die aantekeningen staan interne
     * afwegingen, waaronder nog onbevestigde feiten over de klant die
     * CLAUDE.md §2 niet gepubliceerd wil hebben. Ze zouden zichtbaar zijn
     * voor iedereen die het netwerkverkeer bekijkt
     * (CLAUDE.md §9, minimale data-exposure).
     *
     * @param array<array-key, mixed> $data
     *
     * @return array<array-key, mixed>
     */
    private function withoutNotes(array $data): array
    {
        $clean = [];

        foreach ($data as $key => $value) {
            if (is_string($key) && str_starts_with($key, '_')) {
                continue;
            }

            $clean[$key] = is_array($value) ? $this->withoutNotes($value) : $value;
        }

        return $clean;
    }

    /**
     * Laat secties weg die nog geen inhoud hebben.
     *
     * Dat geldt voor een `list` zonder items, en voor `members` en
     * `projects` zonder leden of projecten — lijsten die nog wachten op
     * inhoud van de klant. Zo'n sectie zou anders als kop zonder inhoud op
     * de pagina staan.
     *
     * Bewust smal gehouden: alleen deze gedocumenteerde gevallen. Wie hier
     * een algemene "gooi lege dingen weg"-regel van maakt, krijgt secties die
     * onverwacht verdwijnen zodra de klant een veld leegmaakt.
     *
     * @return list<mixed>
     */
    private function withoutUnfilledSections(mixed $sections): array
    {
        if (!is_array($sections)) {
            return [];
        }

        $filled = array_filter(
            $sections,
            static function (mixed $section): bool {
                $type = is_array($section) ? ($section['type'] ?? null) : null;

                if (!is_string($type) || !array_key_exists($type, self::LIST_FIELDS)) {
                    return true;
                }

                return ($section[self::LIST_FIELDS[$type]] ?? []) !== [];
            },
        );

        // Opnieuw doornummeren, anders wordt het in JSON een object in plaats
        // van een array zodra er een sectie tussenuit valt.
        return array_values($filled);
    }
}
