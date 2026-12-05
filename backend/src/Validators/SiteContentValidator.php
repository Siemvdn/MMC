<?php

declare(strict_types=1);

namespace App\Validators;

/**
 * Controleert site.json: de gegevens die op élke pagina terugkomen.
 *
 * Dit bestand heeft geen secties. Het draagt de bedrijfsnaam, het logo, de
 * NAP-gegevens en de sameAs-links, en voedt daarmee de kop, de footer en het
 * LocalBusiness-schema (CLAUDE.md §12).
 */
final class SiteContentValidator
{
    private const ALLOWED_KEYS = ['businessName', 'logo', 'contact', 'sameAs', 'contactFormEmail'];

    private const CONTACT_FIELDS = ['phone', 'email', 'area'];

    /**
     * Bovengrenzen. Deze velden staan in de footer van élke pagina; iets langs
     * hoort er niet in thuis.
     *
     * @var array<string, int>
     */
    private const MAX_LENGTHS = [
        'businessName' => 80,
        // Ruim genoeg voor een nummer met de naam van de contactpersoon erbij.
        'phone' => 60,
        'email' => 120,
        'area' => 120,
    ];

    /** Meer dan dit aantal sameAs-links wijst op een vergissing. */
    private const MAX_SAME_AS = 10;

    public function __construct(private readonly FieldValidator $fields = new FieldValidator())
    {
    }

    public function validate(mixed $content): ValidationResult
    {
        $result = new ValidationResult();

        if (!is_array($content)) {
            $result->add('De inhoud moet een object zijn.');

            return $result;
        }

        $this->checkForUnknownKeys($content, $result);

        $businessName = $content['businessName'] ?? null;

        if (!is_string($businessName)) {
            $result->add('Het veld businessName ontbreekt of is geen tekst.');
        } else {
            $this->checkLength($businessName, 'businessName', $result);
        }

        $this->checkLogo($content, $result);
        $this->checkContactFormEmail($content['contactFormEmail'] ?? '', $result);
        $this->checkContact($content['contact'] ?? null, $result);
        $this->checkSameAs($content['sameAs'] ?? null, $result);

        return $result;
    }

    /**
     * Waar berichten uit het contactformulier heen gaan. Mag leeg zijn of
     * ontbreken: dan geldt MAIL_TO uit .env. Staat nooit op de site zelf
     * (ContentService haalt het weg), zodat spambots het niet kunnen oogsten.
     */
    private function checkContactFormEmail(mixed $address, ValidationResult $result): void
    {
        if (!is_string($address)) {
            $result->add('Het veld contactFormEmail moet tekst zijn.');

            return;
        }

        if ($address !== '' && filter_var($address, FILTER_VALIDATE_EMAIL) === false) {
            $result->add('Het e-mailadres voor het contactformulier is niet geldig.');
        }
    }

    /**
     * Het logo naast de bedrijfsnaam in de kop en de footer: een pad in de
     * uploadmap, of `null` voor het standaardbeeldmerk.
     *
     * Mag ook helemaal ontbreken. Het veld kwam er later bij, en site.json op
     * de server moet zonder nieuwe upload geldig blijven (CLAUDE.md §18, §20).
     * Er is geen alt-tekst: de bedrijfsnaam staat er altijd als tekst naast,
     * dus het logo is decoratief (§14).
     *
     * @param array<array-key, mixed> $content
     */
    private function checkLogo(array $content, ValidationResult $result): void
    {
        if (!array_key_exists('logo', $content)) {
            return;
        }

        $result->absorb($this->fields->check(
            $content['logo'],
            FieldValidator::TYPE_NULLABLE_STRING,
            'logo',
            'site',
        ));
    }

    /** @param array<array-key, mixed> $content */
    private function checkForUnknownKeys(array $content, ValidationResult $result): void
    {
        foreach (array_keys($content) as $key) {
            if (!is_string($key)) {
                $result->add('Sleutels op het hoogste niveau moeten tekst zijn.');

                continue;
            }

            if (str_starts_with($key, '_') || in_array($key, self::ALLOWED_KEYS, true)) {
                continue;
            }

            $result->add(sprintf('Onbekende sleutel %s op het hoogste niveau.', $key));
        }
    }

    /**
     * De velden zijn verplicht aanwezig maar mogen leeg zijn: de klant heeft
     * ze nog niet aangeleverd. Wat er niet mag gebeuren is dat het veld zelf
     * verdwijnt — dan zou de footer stilzwijgend niets tonen in plaats van
     * zichtbaar leeg te zijn.
     */
    private function checkContact(mixed $contact, ValidationResult $result): void
    {
        if (!is_array($contact)) {
            $result->add('Het contact-blok ontbreekt of is geen object.');

            return;
        }

        foreach (self::CONTACT_FIELDS as $field) {
            if (!array_key_exists($field, $contact)) {
                $result->add(sprintf('contact: veld %s ontbreekt.', $field));

                continue;
            }

            $value = $contact[$field];

            if (!is_string($value)) {
                $result->add(sprintf('contact: veld %s moet tekst zijn.', $field));

                continue;
            }

            $this->checkLength($value, $field, $result, 'contact: ');
        }
    }

    private function checkSameAs(mixed $sameAs, ValidationResult $result): void
    {
        if (!is_array($sameAs) || !array_is_list($sameAs)) {
            $result->add('Het veld sameAs ontbreekt of is geen lijst.');

            return;
        }

        if (count($sameAs) > self::MAX_SAME_AS) {
            $result->add(sprintf(
                'Te veel sameAs-links (%d, maximaal %d).',
                count($sameAs),
                self::MAX_SAME_AS,
            ));

            return;
        }

        foreach ($sameAs as $index => $link) {
            if (!is_string($link)) {
                $result->add(sprintf('sameAs, item %d: moet tekst zijn.', $index));
            }
        }
    }

    private function checkLength(
        string $value,
        string $field,
        ValidationResult $result,
        string $prefix = '',
    ): void {
        $maximum = self::MAX_LENGTHS[$field] ?? 120;

        if (mb_strlen($value) > $maximum) {
            $result->add(sprintf(
                '%sveld %s is te lang (%d tekens, maximaal %d).',
                $prefix,
                $field,
                mb_strlen($value),
                $maximum,
            ));
        }
    }
}
