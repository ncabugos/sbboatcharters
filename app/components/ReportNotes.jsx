import Link from 'next/link';
import { getPublishedReports, longDate, paragraphs, reportPath } from '@/lib/reports';
import styles from './ServicePage.module.css';

// One section of the newest Channel Reports, dated, so a trip page stays current
// each Monday without an edit. Renders nothing until a report fills that section.
// field: a report section key from lib/reportFormat.js ('wildlife', 'diving').
export default async function ReportNotes({ field, limit = 4 }) {
  const reports = (await getPublishedReports(12))
    .filter((r) => r[field]?.trim())
    .slice(0, limit);
  if (!reports.length) return null;

  return (
    <section className={`section ${styles.info}`}>
      <div className="container container--narrow">
        <div style={{ textAlign: 'center' }}>
          <h2 className="section-title">From the Channel Report</h2>
        </div>
        <div className={styles.reportNotes}>
          {reports.map((r) => (
            <article key={r.report_date} className={styles.reportNote}>
              <h3 className={styles.reportNoteDate}>
                <Link href={reportPath(r)}>{longDate(r.report_date)}</Link>
              </h3>
              {paragraphs(r[field]).map((p) => <p key={p}>{p}</p>)}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
