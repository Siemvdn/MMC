import { Container } from '../ui/Container';
import { Heading } from '../ui/Heading';
import { TextBlock } from '../ui/TextBlock';
import { useShuffled } from '../../hooks/useShuffled';
import type { MembersSection } from '../../types/content';
import { cardTitleTag } from './cardTitle';
import { MemberCard } from './MemberCard';
import { sectionClass, type SectionComponentProps } from './sectionShared';
import styles from './Collections.module.css';

/**
 * Alle leden van het collectief, bij elk bezoek in een andere volgorde: zo
 * heeft iedereen evenveel kans om als eerste gezien te worden.
 */
export function MemberList({
  section,
  level,
  marker,
  banded,
}: SectionComponentProps<MembersSection>) {
  const titleTag = cardTitleTag(level);
  const members = useShuffled(section.members);

  return (
    <section className={sectionClass(banded)} data-section-index={marker}>
      <Container>
        <div className={styles.header}>
          <Heading level={level} className={styles.heading}>
            {section.heading}
          </Heading>
          <TextBlock text={section.intro} className={styles.intro} />
        </div>

        <ul className={`${styles.grid} ${styles.gridMembersDetailed}`}>
          {members.map((member, index) => (
            // Naam plus plek: twee leden met dezelfde naam blijven zo uniek.
            <MemberCard
              key={`${member.name}-${String(index)}`}
              member={member}
              titleTag={titleTag}
              detailed
            />
          ))}
        </ul>
      </Container>
    </section>
  );
}
