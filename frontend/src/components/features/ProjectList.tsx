import { CardImage } from '../ui/CardImage';
import { Container } from '../ui/Container';
import { Heading } from '../ui/Heading';
import { TextBlock } from '../ui/TextBlock';
import { useState } from 'react';

import { useShuffled } from '../../hooks/useShuffled';
import type { Project, ProjectsSection } from '../../types/content';
import { cardTitleTag, type CardTitleTag } from './cardTitle';
import { ProjectCard } from './ProjectCard';
import { ProjectDialog } from './ProjectDialog';
import { ProjectOpenButton } from './ProjectOpenButton';
import { sectionClass, type SectionComponentProps } from './sectionShared';
import styles from './Collections.module.css';

/**
 * De projecten: het eerste groot als uitgelicht project, de rest als kaarten
 * eronder.
 *
 * De volgorde is bij elk bezoek anders, dus ook welk project uitgelicht
 * wordt: zo heeft elk project evenveel kans om als eerste gezien te worden.
 *
 * Een project met extra foto's of een verhaal opent bij een klik een venster.
 */
export function ProjectList({
  section,
  level,
  marker,
  banded,
}: SectionComponentProps<ProjectsSection>) {
  const titleTag = cardTitleTag(level);
  const [featured, ...others] = useShuffled(section.projects);
  const [openProject, setOpenProject] = useState<Project | null>(null);

  return (
    <section className={sectionClass(banded)} data-section-index={marker}>
      <Container>
        <div className={styles.header}>
          <Heading level={level} className={styles.heading}>
            {section.heading}
          </Heading>
          <TextBlock text={section.intro} className={styles.intro} />
        </div>

        {featured !== undefined && (
          <FeaturedProject project={featured} titleTag={titleTag} onOpen={setOpenProject} />
        )}

        {others.length > 0 && (
          <ul className={`${styles.grid} ${styles.gridProjects}`}>
            {others.map((project, index) => (
              <ProjectCard
                key={`${project.title}-${String(index)}`}
                project={project}
                titleTag={titleTag}
                onOpen={setOpenProject}
              />
            ))}
          </ul>
        )}
      </Container>

      <ProjectDialog
        project={openProject}
        onClose={() => {
          setOpenProject(null);
        }}
      />
    </section>
  );
}

function FeaturedProject({
  project,
  titleTag: Title,
  onOpen,
}: {
  project: Project;
  titleTag: CardTitleTag;
  onOpen: (project: Project) => void;
}) {
  return (
    <article className={`${styles.featured} ${styles.cardClickable}`}>
      <CardImage
        src={project.image}
        alt={project.imageAlt}
        shape="wide"
        className={styles.featuredImage}
      />

      <div className={styles.featuredBody}>
        <span className={styles.featuredLabel}>Uitgelicht</span>
        {project.category !== '' && <span className={styles.chip}>{project.category}</span>}
        <Title className={styles.featuredTitle}>{project.title}</Title>
        {project.maker !== '' && <p className={styles.featuredMaker}>door {project.maker}</p>}
        <TextBlock text={project.description} className={styles.cardText} />
        <ProjectOpenButton project={project} onOpen={onOpen} />
      </div>
    </article>
  );
}
