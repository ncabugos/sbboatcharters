import Link from 'next/link';
import serviceStyles from '../components/ServicePage.module.css';
import styles from './guides.module.css';
import { guidePath } from '@/lib/guides';
import { pageMetadata } from '@/lib/seo';
import { buildBreadcrumbSchema, buildGuideSchema, jsonLdString } from '@/lib/structuredData';
import RelatedCharters from '../components/RelatedCharters';

export function guideMetadata(guide) {
  return pageMetadata({
    path: guidePath(guide.slug),
    title: guide.title,
    description: guide.description,
    image: guide.image,
    imageAlt: guide.imageAlt,
  });
}

function longDate(ymd) {
  return new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}

// One guide page: short image band, the article, then related charters.
// lead: the answer in two or three sentences, shown first so a reader (or an
// AI answer) gets it without reading the rest. related: a RelatedCharters key.
export default function GuideArticle({ guide, lead, related, children }) {
  const path = guidePath(guide.slug);
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      buildGuideSchema({ guide, path }),
      buildBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Guides', path: '/guides/' },
        { name: guide.title, path },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(schema) }} />
      <section className={serviceStyles.hero} style={{ minHeight: 'clamp(240px, 30vh, 360px)' }}>
        <img src={guide.image} alt="" aria-hidden="true" className={serviceStyles.heroBgImage} loading="eager" fetchPriority="high" />
        <div className={serviceStyles.heroImageOverlay} />
        <div className={`container ${serviceStyles.heroContent}`}>
          <p className={serviceStyles.heroSubtitle}>
            <Link href="/guides/" className={styles.crumb}>Santa Barbara Boating Guides</Link>
          </p>
        </div>
      </section>

      <section className={`section ${styles.page}`}>
        <article className="container container--narrow">
          <h1 className={styles.title}>{guide.title}</h1>
          <p className={styles.meta}>
            Santa Barbara Boat Charters · Updated <time dateTime={guide.updated}>{longDate(guide.updated)}</time>
          </p>
          <p className={styles.lead}>{lead}</p>
          <div className={styles.body}>{children}</div>
        </article>
      </section>

      {related && <RelatedCharters current={related} />}
    </>
  );
}
