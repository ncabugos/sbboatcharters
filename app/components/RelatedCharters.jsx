import Link from 'next/link';
import styles from './ServicePage.module.css';

// Trips a guest weighing one page is most likely to weigh next. Each card links
// the trip page and its booking page, so both get links from every sibling.
const TRIPS = {
  'coastal-sunset-cruises': { name: 'Private Sunset Cruise', book: 'coastal-sunset-cruise', line: 'Two or three hours along the coast at golden hour.' },
  'whale-watching': { name: 'Private Whale Watching', book: 'whale-watching', line: 'Gray whales December to May, humpbacks and blues in summer.' },
  'channel-islands-tour': { name: 'Santa Cruz Island Tour', book: 'full-day-island-cruise', line: 'Six or eight hours: sea caves, snorkeling, beaches.' },
  'sport-fishing': { name: 'Sport Fishing', book: 'sport-fishing', line: 'Bass, yellowtail and halibut, tackle included.' },
  'spearfishing': { name: 'Spearfishing', book: 'spearfishing', line: 'Eight hour island trips for freedivers.' },
  'lobster-diving': { name: 'Lobster Diving', book: 'lobster-diving', line: 'Day or night dives at the islands in season.' },
  'foiling': { name: 'Foiling', book: 'foiling', line: 'Private hydrofoil sessions on the coast, all levels.' },
};

const RELATED = {
  'coastal-sunset-cruises': ['whale-watching', 'channel-islands-tour', 'foiling'],
  'whale-watching': ['coastal-sunset-cruises', 'channel-islands-tour', 'sport-fishing'],
  'channel-islands-tour': ['whale-watching', 'spearfishing', 'coastal-sunset-cruises'],
  'sport-fishing': ['spearfishing', 'channel-islands-tour', 'lobster-diving'],
  'spearfishing': ['lobster-diving', 'sport-fishing', 'channel-islands-tour'],
  'lobster-diving': ['spearfishing', 'channel-islands-tour', 'sport-fishing'],
  'foiling': ['coastal-sunset-cruises', 'channel-islands-tour', 'whale-watching'],
  // The /guides/ pages.
  'guide-party-boat': ['coastal-sunset-cruises', 'sport-fishing', 'whale-watching'],
  'guide-santa-cruz': ['channel-islands-tour', 'whale-watching', 'spearfishing'],
};

// The guide that answers the question a reader of this trip page is most likely
// weighing. Gives each guide links from the trip pages, not only the footer.
const GUIDE = {
  'coastal-sunset-cruises': ['private-charter-vs-party-boat', 'Private charter or party boat? How they compare'],
  'sport-fishing': ['private-charter-vs-party-boat', 'Private fishing charter or party boat? How they compare'],
  'whale-watching': ['private-charter-vs-party-boat', 'Private charter or shared boat? How they compare'],
  'channel-islands-tour': ['santa-cruz-island-by-boat', 'Guide: Santa Cruz Island by boat from Santa Barbara'],
  'spearfishing': ['santa-cruz-island-by-boat', 'Guide: Santa Cruz Island by boat from Santa Barbara'],
};

// current: this page's path without slashes ('whale-watching'), or a guide key.
export default function RelatedCharters({ current }) {
  const slugs = RELATED[current] ?? [];
  const guide = GUIDE[current];
  return (
    <section className={`section ${styles.related}`}>
      <div className="container">
        <h2 className="section-title" style={{ textAlign: 'center' }}>Related Private Charters</h2>
        <div className={styles.relatedGrid}>
          {slugs.map((s) => (
            <div key={s} className={styles.relatedCard}>
              <h3 className={styles.relatedTitle}><Link href={`/${s}/`}>{TRIPS[s].name}</Link></h3>
              <p className={styles.relatedText}>{TRIPS[s].line}</p>
              <Link href={`/book/${TRIPS[s].book}/`} className={styles.relatedBook}>Check dates</Link>
            </div>
          ))}
        </div>
        {guide && (
          <p className={styles.relatedGuide}>
            <Link href={`/guides/${guide[0]}/`}>{guide[1]}</Link>
          </p>
        )}
      </div>
    </section>
  );
}
