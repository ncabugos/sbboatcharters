import Link from 'next/link';
import styles from '../components/ServicePage.module.css';
import { getTourWithOptions, fromPrice, perPersonPrice, CALL_FOR_PRICING } from '@/lib/catalog';
import { seasonLabel, compactSeasonLabel, longDate } from '@/lib/season';
import { FALLBACK_SEASON } from '@/lib/lobsterSeason';
import { pageMetadata } from '@/lib/seo';
import TripSchema from '../components/TripSchema';
import TripFaqs from '../components/TripFaqs';
import ReportNotes from '../components/ReportNotes';
import LatestReport from '../components/LatestReport';

const SLUG = 'lobster-diving';

// Price and season come from the same catalog rows checkout uses, regenerated
// hourly, so a change in the database shows here without a deploy.
export const revalidate = 3600;

const META = {
  path: '/lobster-diving/',
  title: 'Santa Barbara Lobster Diving Charters',
  image: '/images/lobster-diving-hero.jpg',
  imageAlt: 'California spiny lobster in a kelp forest',
};

// People searching "lobster season santa barbara" want the dates, so the search
// title and description lead with them. Read from the catalog so they roll over.
async function loadTrip() {
  const result = await getTourWithOptions(SLUG);
  const start = result?.tour.season_start ?? FALLBACK_SEASON.start;
  const end = result?.tour.season_end ?? FALLBACK_SEASON.end;
  const options = result?.options ?? [];
  const maxParty = result?.tour.max_party ?? 4;
  const perDiver = perPersonPrice(options, maxParty);
  const season = seasonLabel(start, end);
  return {
    tour: result?.tour,
    end,
    options,
    maxParty,
    perDiver,
    season,
    compactSeason: compactSeasonLabel(start, end),
    // Shared by the page's metadata and its TouristTrip schema, so they can't drift.
    description: `Lobster season runs ${season}. Private 8 hour day or night dive charters from Santa Barbara Harbor for up to ${maxParty} divers${perDiver ? `, ${perDiver} a diver` : ''}.`,
  };
}

export async function generateMetadata() {
  const { compactSeason, description } = await loadTrip();
  return pageMetadata({ ...META, title: `Santa Barbara Lobster Season: ${compactSeason}`, description });
}

const Icon = ({ children }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const IconCalendar = () => <Icon><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></Icon>;
const IconClock = () => <Icon><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></Icon>;
const IconPeople = () => <Icon><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></Icon>;
const IconPin = () => <Icon><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></Icon>;
const IconDollar = () => <Icon><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></Icon>;

const TRIPS = [
  {
    title: 'Day Trips',
    icon: <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
    desc: 'Depart in the morning and work the kelp edges, ledges and boulder fields in full visibility. Lobster tuck into crevices by day, so this is a hunt for sharp eyes and patient divers. Spot the antennae, read the hole, and commit to the grab. Great for divers who want daylight, calmer conditions and time to cover ground across the islands.',
  },
  {
    title: 'Night Trips',
    icon: <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
    desc: 'Depart in the late afternoon, set up on the spot as the sun goes down, and dive the dark. After nightfall lobster leave their holes and walk the open bottom, which is when the biggest bugs are out and the hauls get serious. Dive lights required. The most productive way to fill a bag, for divers comfortable in the water at night.',
  },
];

const BRING = [
  'Valid California sport fishing license',
  'Spiny lobster report card (required by CDFW)',
  'Lobster gauge (3¼" minimum carapace)',
  'Wetsuit, mask, fins, snorkel and weight belt',
  'Gloves and a catch bag',
  'Dive light plus a backup for night trips',
  'Warm layers and a towel for the ride home',
];

const KNOW = [
  'Meet at Marina 3 gate, Santa Barbara Harbor',
  'Lobster season only, see the dates above',
  'Night trips depart late afternoon and return after midnight',
  'Lobster are taken by hand and measured immediately; shorts go straight back',
  'Daily limit is 7 lobster per person',
  'Best suited to experienced freedivers',
  'Tips appreciated (10 to 20% is standard)',
];

function faqs({ season, from, perDiver, maxParty, tour }) {
  return [
    {
      q: 'When is lobster season in Santa Barbara?',
      a: `Lobster season runs ${season}. California sets it by rule: it opens at 6 PM on the Friday before the first Wednesday in October and closes on the first Wednesday after March 15.`,
    },
    {
      q: 'How much is a lobster diving charter?',
      a: from
        ? `From ${from.fromUsd} for the whole boat, up to ${maxParty} divers, with all fees included. Split ${maxParty} ways, that comes to ${perDiver} a diver.`
        : `Call (805) 722-2282 for current prices. The price is for the whole boat, up to ${maxParty} divers.`,
    },
    {
      q: 'Do I need a license to dive for lobster?',
      a: 'Yes. Every diver needs a valid California sport fishing license and a spiny lobster report card. You also need a gauge: the minimum size is 3¼ inches of carapace, and the limit is 7 lobster per person per day.',
    },
    {
      q: 'Should I book a day trip or a night trip?',
      a: 'Night is usually more productive, because lobster leave their holes after dark and walk the open bottom. Day trips suit divers who want daylight and more time to cover ground. Both run 8 hours.',
    },
    {
      q: 'Do I need to be an experienced diver?',
      a: 'These trips are best suited to experienced freedivers. Lobster are taken by hand, and a night trip means diving in the dark with a light. Call (805) 722-2282 if you are not sure the trip fits your group.',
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

export default async function LobsterDiving() {
  const { tour, end, options, maxParty, perDiver, season, description } = await loadTrip();
  const from = fromPrice(options);
  const pricing = from?.label ?? CALL_FOR_PRICING;

  return (
    <>
      <TripSchema slug={SLUG} {...META} description={description} />
      <section className={styles.hero}>
        <img src="/images/lobster-diving-hero.jpg" alt="California spiny lobster on a reef in a kelp forest" className={styles.heroBgImage} loading="eager" fetchPriority="high" />
        <div className={styles.heroOverlay} style={{ background: 'linear-gradient(165deg, rgba(10,22,40,0.82) 0%, rgba(10,46,53,0.62) 40%, rgba(13,80,85,0.5) 100%)' }} />
        <div className={`container ${styles.heroContent}`}>
          <h1 className={styles.heroTitle}>Santa Barbara Lobster Diving Charters</h1>
          <p className={styles.heroSubtitle}>
            Lobster season runs {season}. Spend eight hours on the water with Captain Garrick, day or
            night, with up to {maxParty} divers on a private boat.
          </p>
        </div>
      </section>

      <section className={`section ${styles.info}`}>
        <div className={`container ${styles.infoGrid}`}>
          <div className={styles.infoContent}>
            <h2 className="section-title">Santa Barbara Lobster Season Dates</h2>
            <div className={styles.divider}></div>
            <p className={styles.infoText}>
              California spiny lobster season runs <strong>{season}</strong>. For those few months
              the reefs and kelp forests of the Santa Barbara Channel and the Channel Islands hold
              some of the best lobster diving on the West Coast, and Captain Garrick has spent
              <strong> 16+ seasons</strong> learning exactly where the big ones hide.
            </p>
            <p className={styles.infoText}>
              Spiny lobster are taken by hand, with no spears and no hooks. It's a freediver's game.
              Read the ledge, spot the antennae, and commit to the grab before the bug backs into
              its hole. We put you on productive structure along the coast and across the Channel
              Islands, and the captain's local knowledge does the rest.
            </p>
            <p className={styles.infoText}>
              Choose a <strong>day trip</strong> to work the kelp and reef ledges in daylight, or a
              <strong> night trip</strong> for when lobster leave their crevices and walk the open
              bottom. Both run eight hours and both are private: no seats sold to strangers, just
              your group leaving from Santa Barbara Harbor.
              {perDiver && from && <> The boat is {from.fromUsd} with all fees included, which comes to <strong>{perDiver} a diver</strong> with {maxParty} divers.</>}
            </p>
          </div>
          <div className={styles.detailsCard}>
            <h3 className={styles.detailsTitle}>Trip Details</h3>
            {[
              { svg: <IconCalendar />, label: 'Season', value: season },
              { svg: <IconClock />, label: 'Trip Length', value: '8 hours, day or night' },
              { svg: <IconPeople />, label: 'Capacity', value: `Up to ${maxParty} divers, private` },
              { svg: <IconPin />, label: 'Departure', value: 'Santa Barbara Harbor, Marina 3' },
              { svg: <IconDollar />, label: 'Pricing', value: pricing },
            ].map((d) => (
              <div key={d.label} className={styles.detailItem}>
                <span className={styles.detailIcon}>{d.svg}</span>
                <div>
                  <span className={styles.detailLabel}>{d.label}</span>
                  <span className={styles.detailValue}>{d.value}</span>
                </div>
              </div>
            ))}
            <Link href="/book/lobster-diving/" className={`btn btn--primary ${styles.bookingCTA}`}>
              Book Lobster Diving
            </Link>
            <a href="tel:+18057222282" className={styles.phoneLink}>Or call (805) 722-2282</a>
            <LatestReport />
          </div>
        </div>
      </section>

      <section className={`section ${styles.highlights}`}>
        <div className="container">
          <div style={{ textAlign: 'center' }}>
            <h2 className="section-title">Day or Night</h2>
          </div>
          <div className={`${styles.highlightsGrid} ${styles.highlightsTwo}`}>
            {TRIPS.map((t) => (
              <div key={t.title} className={styles.highlightCard}>
                <div className={styles.highlightIcon}>{t.icon}</div>
                <h3 className={styles.highlightTitle}>{t.title}</h3>
                <p className={styles.highlightDesc}>{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ReportNotes field="diving" />

      <section className={`section ${styles.logistics}`}>
        <div className="container">
          <div style={{ textAlign: 'center' }}>
            <h2 className="section-title">What to Know Before You Go</h2>
          </div>
          <div className={styles.logisticsGrid}>
            <div className={styles.logisticsCard}>
              <h3 className={styles.logisticsCardTitle}>What to Bring</h3>
              <ul className={styles.logisticsList}>
                {BRING.map((item) => (
                  <li key={item} className={styles.logisticsItem}>
                    <span className={styles.logisticsCheck}>✓</span> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.logisticsCard}>
              <h3 className={styles.logisticsCardTitle}>Good to Know</h3>
              <ul className={styles.logisticsList}>
                {KNOW.map((item) => (
                  <li key={item} className={styles.logisticsItem}>
                    <span className={styles.logisticsCheck}>✓</span> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p style={{ textAlign: 'center', marginTop: 'var(--space-xl)', fontSize: 'var(--fs-small)', color: 'var(--color-text-secondary)' }}>
            Regulations change, so check the current{' '}
            <a href="https://wildlife.ca.gov/Conservation/Marine/Invertebrates/Lobster" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-accent)' }}>
              CDFW spiny lobster rules
            </a>{' '}
            before your trip.
          </p>
        </div>
      </section>

      <section className={styles.vesselGallery}>
        <div className={styles.vesselGalleryGrid}>
          {[
            { n: 1, alt: 'Captain Garrick holding a large California spiny lobster on the boat' },
            { n: 2, alt: 'Three guests on the dock with their lobster haul after a day trip' },
            { n: 3, alt: 'Spiny lobster and a full catch bag on deck after a night dive' },
          ].map((g) => (
            <div key={g.n} className={styles.vesselGalleryItem} style={{ aspectRatio: '4/5' }}>
              <img src={`/images/lobster-diving-gallery-${g.n}.jpeg`} alt={g.alt} loading="lazy" />
            </div>
          ))}
        </div>
      </section>

      <TripFaqs faqs={faqs({ season, from, perDiver, maxParty, tour })}>
        Going for spears instead? See our <Link href="/spearfishing/">spearfishing charters</Link>.
        Bringing guests who don't dive? Try a <Link href="/whale-watching/">private whale watching trip</Link> or
        a <Link href="/coastal-sunset-cruises/">private sunset cruise</Link>.
      </TripFaqs>

      <section className={styles.serviceCTA}>
        <img src="/images/lobster-diving-hero.jpg" alt="" className={styles.ctaBgImg} aria-hidden="true" />
        <div className="container">
          <h2 className={styles.ctaTitle}>Book a Lobster Diving Charter</h2>
          <p className={styles.ctaText}>
            Day or night, we'll put you on the ledges where the bugs are. The season runs through{' '}
            {longDate(end)}.
          </p>
          <div className={styles.ctaActions}>
            <Link href="/book/lobster-diving/" className="btn btn--primary btn--large">
              Book Lobster Diving
            </Link>
            <a href="tel:+18057222282" className="btn btn--secondary btn--large">Call (805) 722-2282</a>
          </div>
        </div>
      </section>
    </>
  );
}
