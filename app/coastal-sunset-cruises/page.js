import Link from 'next/link';
import styles from './coastal-sunset-cruises.module.css';
import svc from '../components/ServicePage.module.css';
import { getTourWithOptions, fromPrice, hoursLabel, perPersonPrice, CALL_FOR_PRICING } from '@/lib/catalog';
import { formatUsd } from '@/lib/pricing';
import { pageMetadata } from '@/lib/seo';
import TripSchema from '../components/TripSchema';
import TripFaqs from '../components/TripFaqs';

const SLUG = 'coastal-sunset-cruise';

// Prices come from the same catalog rows checkout uses, regenerated hourly, so a
// price changed in the database shows here without a deploy.
export const revalidate = 3600;

// "Sunset cruise santa barbara" belongs to shared boats selling $52 to $70 seats,
// so the title leads with what they can't offer: a private boat.
// Shared by the page's metadata and its TouristTrip schema, so they can't drift.
const META = {
  path: '/coastal-sunset-cruises/',
  title: 'Private Sunset Cruise in Santa Barbara',
  description:
    'Private sunset and coastal cruises from Santa Barbara Harbor for up to 6 guests. Just your group at golden hour.',
  image: '/images/sunset-cruise.webp',
  imageAlt: 'Private sunset cruise on the Santa Barbara Channel',
};

export async function generateMetadata() {
  const result = await getTourWithOptions(SLUG);
  const p = fromPrice(result?.options);
  return pageMetadata({
    ...META,
    description: `${META.description}${p ? ` From ${p.fromUsd} for ${p.hours} hours, all fees included.` : ''}`,
  });
}

// Santa Barbara sunset at mid-month, computed for 34.40 N, 119.69 W and rounded to
// 5 minutes. Start is the hourly departure that has the sun setting during a 2 hour
// trip, capped at 6 PM: schedule rule 1 has every trip back by 8 PM.
const SUNSET_TIMES = [
  { month: 'January', sunset: '5:10 PM', start: '4 PM' },
  { month: 'February', sunset: '5:40 PM', start: '4 PM' },
  { month: 'March', sunset: '7:05 PM', start: '6 PM' },
  { month: 'April', sunset: '7:30 PM', start: '6 PM' },
  { month: 'May', sunset: '7:50 PM', start: '6 PM' },
  { month: 'June', sunset: '8:10 PM', start: '6 PM' },
  { month: 'July', sunset: '8:10 PM', start: '6 PM' },
  { month: 'August', sunset: '7:45 PM', start: '6 PM' },
  { month: 'September', sunset: '7:05 PM', start: '6 PM' },
  { month: 'October', sunset: '6:25 PM', start: '5 PM' },
  { month: 'November', sunset: '4:55 PM', start: '3 PM' },
  { month: 'December', sunset: '4:50 PM', start: '3 PM' },
];

const HIGHLIGHTS = [
  { image: '/images/generated/sunset-channel.png', title: 'Sunset Cruises', desc: 'Watch the sun drop toward the Pacific with a front row seat from the water.' },
  { image: '/images/generated/santa-cruz-coastline.png', title: 'Coastal Sightseeing', desc: 'The Santa Ynez Mountains meeting the sea, seen from a boat with just your group on it.' },
  { image: '/images/experiences-wildlife-encounters.png', title: 'Wildlife Encounters', desc: 'Dolphins, seals, pelicans and seasonal whale sightings are a regular part of the cruise.' },
  { image: '/images/experiences-celebrations.jpeg', title: 'Celebrations', desc: 'Birthdays, anniversaries and proposals. Bring your own cooler, or ask us about food ahead of time.' },
  { image: '/images/photography-thumbnail.webp', title: 'Photography', desc: 'Golden hour on the water gives you some of the best photos in Santa Barbara.' },
  { image: '/images/experiences-custom-routes.jpeg', title: 'Custom Routes', desc: 'From Carpinteria to Hollister Ranch, tell us where you want to go and we will chart the course.' },
];

const DETAIL_ICONS = {
  clock: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  dollar: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  users: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  pin: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  sun: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
};

function faqs({ options, maxParty, perPerson, from, tour }) {
  const prices = options
    .map((o) => `${formatUsd(o.display_cents)} for ${o.duration_min / 60} hours`)
    .join(', ');
  return [
    {
      q: 'What time does a sunset cruise leave?',
      a: 'It depends on the month, because sunset moves by more than three hours through the year. Start around 3 PM in November and December, 4 PM in January and February, and 5 or 6 PM the rest of the year. The table on this page lists each month.',
    },
    {
      q: 'How much is a private sunset cruise?',
      a: prices
        ? `${prices}. That is the price for the whole boat, up to ${maxParty} guests, with all fees included.${perPerson && from ? ` Split ${maxParty} ways, a ${from.hours} hour trip comes to ${perPerson} a person.` : ''}`
        : `Call (805) 722-2282 for current prices. The price is for the whole boat, up to ${maxParty} guests.`,
    },
    {
      q: 'Can I propose on the boat?',
      a: 'Yes. The boat is just your group, so it suits a proposal or an anniversary. Tell us the plan when you book, or call (805) 722-2282, and we will work out the route and timing with you.',
    },
    {
      q: 'Can we bring food and drinks?',
      a: 'Yes. Many guests bring a cooler with drinks and snacks. We can also provide food by special request, so let us know ahead of time.',
    },
    {
      q: 'What if it is foggy or the weather turns?',
      a: 'No one can promise a clear sunset, and marine layer can hide it on some evenings. In extreme wind or dangerous conditions the captain may cancel the trip, and you can reschedule or get a full refund.',
    },
    {
      q: 'What is the cancellation policy?',
      a: tour?.policy_text || 'Call (805) 722-2282 for the current cancellation policy.',
    },
    {
      q: 'Where do we meet?',
      a: 'At the Marina 3 gate in Santa Barbara Harbor, next to the paid harbor lot ($2.50 an hour). Please arrive 10 to 15 minutes early.',
    },
  ];
}

export default async function CoastalSunsetCruises() {
  const result = await getTourWithOptions(SLUG);
  const options = result?.options ?? [];
  const maxParty = result?.tour.max_party ?? 6;
  const from = fromPrice(options);
  const lengths = hoursLabel(options) ?? '2 or 3 hours';
  const perPerson = perPersonPrice(options, maxParty);

  return (
    <>
      <TripSchema slug={SLUG} {...META} />
      {/* HERO */}
      <section className={styles.hero}>
        <img src="/images/sunset-cruise.webp" alt="Sunset cruise on the Santa Barbara Channel" className={styles.heroBgImage} loading="eager" fetchPriority="high" />
        <div className={styles.heroOverlay} />
        <div className={`container ${styles.heroContent}`}>
          <h1 className={styles.heroTitle}>Private Sunset Cruise in Santa Barbara</h1>
          <p className={styles.heroSubtitle}>
            Just your group and Captain Garrick on the water at golden hour. {lengths}, up to {maxParty} guests, leaving from Santa Barbara Harbor.
          </p>
          <div className={styles.heroActions}>
            <Link href={`/book/${SLUG}/`} className="btn btn--primary btn--large">Book a Sunset Cruise</Link>
            <a href="tel:+18057222282" className="btn btn--secondary btn--large">Call (805) 722-2282</a>
          </div>
        </div>
        <div className={styles.heroScroll}><div className={styles.scrollLine} /></div>
      </section>

      {/* INFO + DETAILS CARD */}
      <section className={`section ${styles.info}`}>
        <div className={`container ${styles.infoGrid}`}>
          <div className={styles.infoContent}>
            <h2 className="section-title">Private Sunset and Coastal Cruises</h2>
            <div className={styles.divider} />
            <p className={styles.infoText}>
              Many sunset cruises in Santa Barbara are shared boats sold by the seat. Ours is private: <strong>just your group, up to {maxParty} guests</strong>, aboard the Belafonte with Captain Garrick. You pick the day and the start time, and we plan the route around that evening's light.
            </p>
            <p className={styles.infoText}>
              Depending on conditions, the cruise runs as far south as <strong>Carpinteria</strong> or as far north as <strong>Hollister Ranch</strong>. We know the waters, the wildlife patterns and the spots to anchor for golden hour. Prefer daylight? The same trip runs as a coastal cruise at any time of day.
            </p>
            <p className={styles.infoText}>
              It works for a romantic sunset for two, an anniversary, a proposal or a small celebration with friends.
              {perPerson && from && <> The price covers the whole boat: split {maxParty} ways, a {from.hours} hour trip comes to <strong>{perPerson} a person</strong>.</>}
            </p>
          </div>
          <div className={styles.detailsCard}>
            <h3 className={styles.detailsTitle}>Trip Details</h3>
            {[
              { icon: 'clock', label: 'Trip Length', value: lengths },
              { icon: 'dollar', label: 'Pricing', value: from?.label ?? CALL_FOR_PRICING },
              { icon: 'users', label: 'Capacity', value: `Up to ${maxParty} guests, private` },
              { icon: 'pin', label: 'Departure', value: 'Santa Barbara Harbor, Marina 3' },
              { icon: 'sun', label: 'Best Time', value: 'Start 1 to 2 hours before sunset' },
            ].map((d) => (
              <div key={d.label} className={styles.detailItem}>
                <span className={styles.detailIcon}>{DETAIL_ICONS[d.icon]}</span>
                <div><span className={styles.detailLabel}>{d.label}</span><span className={styles.detailValue}>{d.value}</span></div>
              </div>
            ))}
            <Link href={`/book/${SLUG}/`} className={`btn btn--primary ${styles.bookingCTA}`}>Book a Sunset Cruise</Link>
            <a href="tel:+18057222282" className={styles.phoneLink}>Or call (805) 722-2282</a>
          </div>
        </div>
      </section>

      {/* SUNSET TIMES */}
      <section className={`section ${svc.logistics}`}>
        <div className="container container--narrow">
          <div style={{ textAlign: 'center' }}>
            <h2 className="section-title">Sunset Times by Month</h2>
          </div>
          <div className={svc.seasonTableWrap}>
            <table className={svc.seasonTable}>
              <thead>
                <tr><th scope="col">Month</th><th scope="col">Sunset</th><th scope="col">Best start</th></tr>
              </thead>
              <tbody>
                {SUNSET_TIMES.map((s) => (
                  <tr key={s.month}>
                    <th scope="row">{s.month}</th>
                    <td className={svc.seasonWhen}>{s.sunset}</td>
                    <td>Start a 2 hour cruise at {s.start}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={svc.sourceNote}>
            Times are for the middle of each month, and sunset moves an hour when the clocks change in
            March and November. Trips return by 8 PM, so in June and July the sun is low for the whole
            cruise but sets just after you dock. Call (805) 722-2282 if you want to stay out for it.
          </p>
        </div>
      </section>

      {/* IMAGE-HEAVY EXPERIENCE GRID */}
      <section className={`section ${styles.highlights}`}>
        <div className="container">
          <div className={styles.highlightsHeader}>
            <h2 className="section-title">What to Expect</h2>
          </div>
          <div className={styles.highlightsGrid}>
            {HIGHLIGHTS.map((h, i) => (
              <div key={h.title} className={styles.highlightCard} style={{ animationDelay: `${i * 0.08}s` }}>
                <div className={styles.highlightImageWrap}>
                  <img src={h.image} alt={h.title} className={styles.highlightImage} />
                  <div className={styles.highlightImageOverlay} />
                </div>
                <div className={styles.highlightBody}>
                  <h3 className={styles.highlightTitle}>{h.title}</h3>
                  <p className={styles.highlightDesc}>{h.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <TripFaqs faqs={faqs({ options, maxParty, perPerson, from, tour: result?.tour })}>
        Want more time with the wildlife? See our <Link href="/whale-watching/">private whale watching trips</Link> or
        the <Link href="/channel-islands-tour/">Channel Islands tour</Link>.
      </TripFaqs>

      {/* CTA */}
      <section className={styles.serviceCTA}>
        <img src="/images/sunset-cruise.webp" alt="" className={styles.ctaBgImg} aria-hidden="true" />
        <div className="container">
          <h2 className={styles.ctaTitle}>Book a Private Sunset Cruise</h2>
          <p className={styles.ctaText}>Pick a day, a start time and {lengths}. Just your group on board.</p>
          <div className={styles.ctaActions}>
            <Link href={`/book/${SLUG}/`} className="btn btn--primary btn--large">Book a Sunset Cruise</Link>
            <a href="tel:+18057222282" className="btn btn--secondary btn--large">Call (805) 722-2282</a>
          </div>
        </div>
      </section>
    </>
  );
}
