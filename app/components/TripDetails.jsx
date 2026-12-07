import Link from 'next/link';
import { getTourWithOptions, fromPrice, hoursLabel, perPersonPrice, CALL_FOR_PRICING } from '@/lib/catalog';
import styles from './ServicePage.module.css';

// The same facts, in the same order, on every trip page, as a plain <dl> that
// search engines and AI answers can lift whole. Price, length and guests come
// from the catalog rows checkout uses, so they cannot drift from /book/.
//
// slug: catalog slug. extra: [{ label, value }] facts only this trip has
// (season, species), shown after guests. length: override for the hours line.
// guests: noun for the party ('guests', 'divers').
export default async function TripDetails({ slug, extra = [], length, guests = 'guests' }) {
  const result = await getTourWithOptions(slug);
  const options = result?.options ?? [];
  const maxParty = result?.tour.max_party ?? 6;
  const from = fromPrice(options);
  const each = perPersonPrice(options, maxParty);

  const rows = [
    {
      label: 'Price',
      value: from
        ? `From ${from.fromUsd} for the whole boat (${from.hours} hours), ${each} a person with ${maxParty}. All fees included.`
        : CALL_FOR_PRICING,
    },
    { label: 'Trip length', value: length ?? hoursLabel(options) },
    { label: 'Group size', value: `Up to ${maxParty} ${guests}, private charter` },
    ...extra,
    { label: 'Boat', value: <><Link href="/the-belafonte/">The Belafonte</Link>, 25 ft aluminum, twin 200 hp</> },
    { label: 'Departure', value: 'Santa Barbara Harbor, Marina 3' },
    { label: 'Captain', value: <><Link href="/about/">Captain Garrick Hyder</Link>, USCG licensed, 20+ years on the channel</> },
  ].filter((r) => r.value);

  return (
    <>
      <h3 className={styles.detailsTitle}>Trip Details</h3>
      <dl className={styles.detailList}>
        {rows.map((r) => (
          <div key={r.label} className={styles.detailRow}>
            <dt className={styles.detailLabel}>{r.label}</dt>
            <dd className={styles.detailValue}>{r.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
