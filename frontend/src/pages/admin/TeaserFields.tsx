import { Choice } from '../../components/ui/Choice';
import { Field } from '../../components/ui/Field';
import type { TeaserSource } from '../../types/content';
import type { CollectionFieldsProps } from './SectionIntroFields';

/** Waar een vooruitblik zijn items vandaan haalt, in gewone taal. */
const SOURCE_LABELS: Record<string, string> = {
  members: 'De leden — vier van de Over ons-pagina, bij elk bezoek andere',
  projects: 'De projecten — drie van de Projecten-pagina, bij elk bezoek andere',
};

/**
 * De velden van een vooruitblik. De leden en projecten zelf staan in
 * MembersFields en ProjectsFields.
 */
export function TeaserFields({
  section,
  fieldId,
  limits,
  choices,
  onChange,
}: CollectionFieldsProps<'teaser'>) {
  return (
    <>
      <p>
        Dit blok haalt de leden of projecten zelf op van hun eigen pagina. Wijzigen doet u dáár;
        hier staan alleen de kop en de tekst van de link.
      </p>
      <Field
        id={`${fieldId}-heading`}
        label="Kop"
        maxLength={limits.heading}
        value={section.heading}
        onChange={(heading) => {
          onChange({ ...section, heading });
        }}
      />
      <Choice
        id={`${fieldId}-bron`}
        label="Toont"
        value={section.source}
        options={choices.source ?? []}
        labels={SOURCE_LABELS}
        onChange={(source) => {
          onChange({ ...section, source: source as TeaserSource });
        }}
      />
      <Field
        id={`${fieldId}-link`}
        label="Tekst op de link naar de hele pagina"
        maxLength={limits.linkLabel}
        value={section.linkLabel}
        onChange={(linkLabel) => {
          onChange({ ...section, linkLabel });
        }}
      />
    </>
  );
}
