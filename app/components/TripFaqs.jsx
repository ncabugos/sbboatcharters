import { jsonLdString } from '@/lib/structuredData';
import styles from './ServicePage.module.css';

// Visible answers, in plain HTML, are what search and AI answers quote. The
// FAQPage schema repeats them word for word. children: a note under the list.
export default function TripFaqs({ faqs, children }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <section className={`section ${styles.info}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(schema) }} />
      <div className="container container--narrow">
        <div style={{ textAlign: 'center' }}>
          <h2 className="section-title">Common Questions</h2>
        </div>
        <div className={styles.faqList}>
          {faqs.map((f) => (
            <details key={f.q} className={styles.faqItem}>
              <summary className={styles.faqQuestion}>{f.q}</summary>
              <p className={styles.faqAnswer}>{f.a}</p>
            </details>
          ))}
        </div>
        {children && <p className={styles.sourceNote}>{children}</p>}
      </div>
    </section>
  );
}
