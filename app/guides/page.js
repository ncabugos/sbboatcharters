import Link from 'next/link';
import serviceStyles from '../components/ServicePage.module.css';
import styles from './guides.module.css';
import { GUIDES, guidePath } from '@/lib/guides';
import { pageMetadata } from '@/lib/seo';
import { buildBreadcrumbSchema, jsonLdString } from '@/lib/structuredData';

export const metadata = pageMetadata({
  path: '/guides/',
  title: 'Santa Barbara Boating Guides',
  description:
    'Plain answers for planning a boat trip from Santa Barbara: private charter or party boat, and how to visit Santa Cruz Island by boat.',
  image: '/images/hero-channel-islands.jpg',
  imageAlt: 'The Santa Barbara Channel and the Channel Islands',
});

export default function GuidesIndex() {
  const schema = {
    '@context': 'https://schema.org',
    ...buildBreadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Guides', path: '/guides/' },
    ]),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(schema) }} />
      <section className={serviceStyles.hero} style={{ minHeight: 'clamp(240px, 30vh, 360px)' }}>
        <img src="/images/hero-channel-islands.jpg" alt="" aria-hidden="true" className={serviceStyles.heroBgImage} loading="eager" fetchPriority="high" />
        <div className={serviceStyles.heroImageOverlay} />
        <div className={`container ${serviceStyles.heroContent}`}>
          <h1 className={serviceStyles.heroTitle}>Guides</h1>
          <p className={serviceStyles.heroSubtitle}>Planning a boat trip from Santa Barbara.</p>
        </div>
      </section>

      <section className={`section ${styles.page}`}>
        <div className="container container--narrow">
          <ul className={styles.list}>
            {GUIDES.map((g) => (
              <li key={g.slug} className={styles.item}>
                <Link href={guidePath(g.slug)} className={styles.itemLink}>
                  <span className={styles.itemTitle}>{g.title}</span>
                  <span className={styles.itemSummary}>{g.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
