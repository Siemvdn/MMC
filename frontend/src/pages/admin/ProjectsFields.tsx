import { Field } from '../../components/ui/Field';
import type { Project } from '../../types/content';
import { EntryListEditor } from './EntryListEditor';
import { ImageField } from './ImageField';
import { ImageListEditor } from './ImageListEditor';
import { SectionIntroFields, type CollectionFieldsProps } from './SectionIntroFields';

/** Gelijk aan EntryListValidator in de backend. */
const MAX_PROJECTS = 30;

/** Extra foto's naast de hoofdfoto; gelijk aan FieldValidator::MAX_IMAGES in de backend. */
const MAX_EXTRA_PHOTOS = 10;

function blankProject(): Project {
  return {
    title: '',
    maker: '',
    category: '',
    description: '',
    image: null,
    imageAlt: '',
    story: '',
    photos: [],
  };
}

/**
 * De projecten op de Projecten-pagina.
 *
 * Staan los van SectionEditor omdat elk project zelf een klein formulier is;
 * in dat bestand zouden ze het overzicht van de andere sectietypes
 * wegdrukken.
 */
export function ProjectsFields({
  section,
  fieldId,
  csrfToken,
  limits,
  onChange,
}: CollectionFieldsProps<'projects'>) {
  return (
    <>
      <SectionIntroFields
        heading={section.heading}
        intro={section.intro}
        fieldId={fieldId}
        limits={limits}
        onChange={(heading, intro) => {
          onChange({ ...section, heading, intro });
        }}
      />

      <EntryListEditor
        entries={section.projects}
        noun="Project"
        max={MAX_PROJECTS}
        blank={blankProject}
        describe={(project) => project.title}
        fieldId={`${fieldId}-project`}
        onChange={(projects) => {
          onChange({ ...section, projects });
        }}
        renderFields={(project, update, index) => (
          <ProjectEntryFields
            project={project}
            id={`${fieldId}-project-${String(index)}`}
            csrfToken={csrfToken}
            limits={limits}
            onChange={update}
          />
        )}
      />
    </>
  );
}

interface ProjectEntryFieldsProps {
  project: Project;
  id: string;
  csrfToken: string;
  limits: Record<string, number>;
  onChange: (project: Project) => void;
}

/**
 * De velden van één project. Het verhaal en de extra foto's kunnen ontbreken
 * in content van vóór die velden; dan beginnen ze hier leeg.
 */
function ProjectEntryFields({ project, id, csrfToken, limits, onChange }: ProjectEntryFieldsProps) {
  return (
    <>
      <p>De foto mag staand of liggend zijn. Hij komt er helemaal op, er wordt niets afgesneden.</p>
      <ImageField
        image={project.image}
        imageAlt={project.imageAlt}
        csrfToken={csrfToken}
        onChange={(image, imageAlt) => {
          onChange({ ...project, image, imageAlt });
        }}
      />
      <Field
        id={`${id}-titel`}
        label="Titel"
        maxLength={limits.title}
        value={project.title}
        onChange={(title) => {
          onChange({ ...project, title });
        }}
        error={project.title.trim() === '' ? 'Geef het project een titel.' : undefined}
      />
      <Field
        id={`${id}-maker`}
        label="Gemaakt door (mag leeg blijven)"
        maxLength={limits.maker}
        value={project.maker}
        onChange={(maker) => {
          onChange({ ...project, maker });
        }}
      />
      <Field
        id={`${id}-soort`}
        label="Soort project, bijvoorbeeld 'Tafel' (mag leeg blijven)"
        maxLength={limits.category}
        value={project.category}
        onChange={(category) => {
          onChange({ ...project, category });
        }}
      />
      <Field
        id={`${id}-beschrijving`}
        label="Korte samenvatting, op de kaart (mag leeg blijven)"
        maxLength={limits.description}
        value={project.description}
        onChange={(description) => {
          onChange({ ...project, description });
        }}
        multiline
      />

      <p>
        Wat hieronder staat, ziet een bezoeker pas als hij op het project klikt. Laat u beide leeg,
        dan is het project niet aan te klikken.
      </p>
      <Field
        id={`${id}-verhaal`}
        label="Uitgebreide tekst over het project (mag leeg blijven)"
        maxLength={limits.story}
        value={project.story ?? ''}
        onChange={(story) => {
          onChange({ ...project, story });
        }}
        multiline
      />
      <p>Extra foto's. De hoofdfoto bovenaan staat altijd als eerste.</p>
      <ImageListEditor
        images={project.photos ?? []}
        fieldId={`${id}-fotos`}
        csrfToken={csrfToken}
        max={MAX_EXTRA_PHOTOS}
        onChange={(photos) => {
          onChange({ ...project, photos });
        }}
      />
    </>
  );
}
