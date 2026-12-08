import { buildBusinessSchema, jsonLdString } from '@/lib/structuredData';
import Link from 'next/link';
import styles from './page.module.css';
import { getGoogleReviews } from '@/lib/googleReviews';
import { pageMetadata } from '@/lib/seo';
import { sql } from '@/lib/db';
import { formatUsd } from '@/lib/pricing';
import { seasonLabel } from '@/lib/season';

// The homepage owns its canonical. It used to live in the root layout, where every
// page without its own (the 404 included) inherited a canonical pointing here.
// "Boat rental" is in the title because rental searches were the largest group
// landing here (~430 impressions in 90 days at position 8 to 10, Search Console,
// Oct 2026) and the old title never said it.
export const metadata = pageMetadata({
  path: '/',
  title: { absolute: 'Santa Barbara Boat Charters | Private Boat Rental with Captain' },
  description:
    'Private boat charters and captained boat rentals in Santa Barbara for up to 6 guests. Island tours, whale watching, sunset cruises, fishing and lobster diving.',
  imageAlt: 'Santa Barbara Boat Charters on the Santa Barbara Channel',
});

// Card prices, the FAQ prices and the lobster season come from the same catalog
// rows checkout uses, regenerated hourly, so a change in Neon shows here without
// a deploy.
export const revalidate = 3600;

// Same dates the lobster page falls back to until the catalog row has them.
const FALLBACK_LOBSTER_SEASON = { start: '2026-10-02', end: '2027-03-17' };

// { [slug]: { fromCents, seasonStart, seasonEnd } } for every active tour, or {}
// when Neon is unreachable: the page then shows each card's static tag and drops
// the price lines rather than failing.
async function getCatalogSummary() {
  try {
    const rows = await sql`
      SELECT t.slug, t.season_start, t.season_end, min(p.display_cents) AS from_cents
      FROM tours t
      JOIN pricing_options p ON p.tour_id = t.id AND p.active
      WHERE t.active
      GROUP BY t.id`;
    return Object.fromEntries(rows.map((r) => [r.slug, {
      fromCents: Number(r.from_cents),
      seasonStart: r.season_start,
      seasonEnd: r.season_end,
    }]));
  } catch {
    return {};
  }
}

const IconIsland = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17h18"/><path d="M12 3C8 3 5 8 5 11h14c0-3-3-8-7-8z"/><path d="M8 17c0 2 1.5 3 4 3s4-1 4-3"/></svg>;
const IconSunset = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>;
const IconDive = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h4m16 0h-4M12 6v2m0 8v2"/></svg>;
const IconFish = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 3.15 5.5 6.5-.48 2.9-2.84 4.9-5 6.5"/><path d="M2 12c.5-4 4-7 8-7"/><circle cx="6" cy="18" r="2"/></svg>;
const IconMoon = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>;
const IconTail = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20v-7"/><path d="M12 13c-1-3-4-5-8-5 1 3 4 5 8 5z"/><path d="M12 13c1-3 4-5 8-5-1 3-4 5-8 5z"/><path d="M3 20c3 0 3-1.5 6-1.5s3 1.5 6 1.5 3-1.5 6-1.5"/></svg>;
const IconWave = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12c1.5-3 3.5-4.5 6-4s5 3 8 3 4.5-1.5 6-4"/><path d="M2 18c1.5-3 3.5-4.5 6-4s5 3 8 3 4.5-1.5 6-4"/></svg>;

// `slug` is the catalog tour whose cheapest option prices the card; `tag` is what
// the card shows when the catalog can't be read. `note` is appended to the price.
const SERVICES = [
  {
    title: 'Channel Islands Tour',
    description: 'Private excursions to Santa Cruz Island with snorkeling, sea caves, and wildlife. A 6-hour (3/4 day) or 8-hour (full day) adventure tailored to your desires.',
    href: '/channel-islands-tour',
    slug: 'full-day-island-cruise',
    icon: <IconIsland />,
    tag: '6 or 8 Hours',
    image: '/images/santa-cruz-island.webp',
  },
  {
    title: 'Coastal & Sunset Cruises',
    description: 'Panoramic views of the American Riviera coastline from Carpinteria to Hollister Ranch. Perfect for celebrations and special occasions.',
    href: '/coastal-sunset-cruises',
    slug: 'coastal-sunset-cruise',
    icon: <IconSunset />,
    tag: 'Private Cruise',
    image: '/images/sunset-cruise.webp',
  },
  {
    title: 'Whale Watching',
    description: 'Private whale watching on the Santa Barbara Channel, just your group on board. Gray whales in winter and spring, humpbacks and blue whales in summer.',
    href: '/whale-watching',
    slug: 'whale-watching',
    icon: <IconTail />,
    tag: 'Private Cruise',
    image: '/images/whale-watching-humpback.jpg',
  },
  {
    title: 'Spearfishing',
    description: 'Expert-guided spearfishing expeditions with 16+ years of island diving experience. Targeting Sea Bass, Yellowtail, and Tuna.',
    href: '/spearfishing',
    slug: 'spearfishing',
    icon: <IconDive />,
    tag: 'Expert Guided',
    image: '/images/spearfishing-gallery-1.jpeg',
  },
  {
    title: 'Lobster Diving',
    description: 'Guided California spiny lobster dives, by day or after dark. Eight private hours on the reefs and kelp of the Channel Islands, October through March.',
    href: '/lobster-diving',
    slug: 'lobster-diving',
    icon: <IconMoon />,
    tag: 'Day & Night · Oct to Mar',
    note: 'Oct to Mar',
    image: '/images/lobster-diving-gallery-1.jpeg',
  },
  {
    // The card is the link, so this wording is the anchor text Google reads for
    // /sport-fishing/. Fishing searches were landing on the homepage instead.
    title: 'Fishing Charters',
    description: 'Private Santa Barbara fishing charters in the Channel and around the Channel Islands. Premium tackle and electronics.',
    href: '/sport-fishing',
    slug: 'sport-fishing',
    icon: <IconFish />,
    tag: 'Private Charter',
    image: '/images/sportfishing-sbboatcharters.jpg',
  },
  {
    title: 'Foiling',
    description: 'Take your board skills to the next level with hydrofoil lessons on the beautiful Santa Barbara coast. An unforgettable thrill.',
    href: '/foiling',
    slug: 'foiling',
    icon: <IconWave />,
    tag: 'Adventure',
    image: '/images/foiling-sbboatcharters.jpeg',
  },
];

function serviceTag(service, catalog) {
  const fromCents = catalog[service.slug]?.fromCents;
  if (!fromCents) return service.tag;
  const price = `From ${formatUsd(fromCents)}`;
  return service.note ? `${price} · ${service.note}` : price;
}

// Fallback only — shown when the live Google fetch returns null (no API key
// locally, or Google is down). Deliberately rendered WITHOUT the Google badge:
// these are transcribed by hand, so the verified styling would be a claim we
// can't back. See lib/googleReviews.js.
const TESTIMONIALS = [
  {
    text: "Captain Garrick is incredibly knowledgeable, skilled and accommodating. He gave us a magical tour of the islands on a perfect day out on the channel. His experience on boats and as a spear fisherman showed in his amazing stories, local knowledge of the islands and its wildlife, and in his smooth demeanor. And such good pricing! Would highly recommend chartering him.",
    author: 'Louisa',
    service: 'Channel Islands Tour',
  },
  {
    text: "We had the BEST TIME on Garrick's boat! He is the best captain, making everyone feel comfortable and at ease. He seems to have a direct line of communication with the whales, dolphins and sharks, leading us directly to them. Most of all though, his warm personality and humor made it one of the best days of my summer.",
    author: 'Christian',
    service: 'Coastal Cruise',
  },
  {
    text: "I've taken many boat tours over the years and this is one I will never forget! The personalized experience of a small private boat versus a large tourist vessel is incomparable. Captain Garrick's knowledge of the Channel Islands is unmatched.",
    author: 'Recent Guest',
    service: 'Sunset Cruise',
  },
];

// Drawn in currentColor; the .icon-badge wrapper (globals.css) sets color and size.
const FEATURE_ICONS = {
  // Anchor
  experience: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5" r="3"/>
      <path d="M12 22V8"/>
      <path d="M5 12H2a10 10 0 0 0 20 0h-3"/>
    </svg>
  ),
  // Small group
  passengers: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  // Ship's wheel
  licensed: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8"/>
      <circle cx="12" cy="12" r="2.5"/>
      <path d="M12 2v7.5"/>
      <path d="M12 14.5V22"/>
      <path d="M2 12h7.5"/>
      <path d="M14.5 12H22"/>
      <path d="m5 5 5.23 5.23"/>
      <path d="m13.77 13.77 5.23 5.23"/>
      <path d="m19 5-5.23 5.23"/>
      <path d="M10.23 13.77 5 19"/>
    </svg>
  ),
  // Compass
  tailored: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10"/>
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>
    </svg>
  ),
};

const FEATURES = [
  {
    iconKey: 'experience',
    title: '20+ Years Experience',
    description: 'Over two decades of diving and exploring every mile of the California coast and all the Channel Islands.',
  },
  {
    iconKey: 'passengers',
    title: 'Private 6 Passengers',
    description: 'Intimate, personalized adventures — never a crowded tourist boat. Your group, your pace, your experience.',
  },
  {
    iconKey: 'licensed',
    title: 'USCG Licensed',
    description: 'Captain Garrick holds a USCG OUPV license, and Belafonte undergoes yearly Coast Guard examinations for your safety.',
  },
  {
    iconKey: 'tailored',
    title: 'Tailored Adventures',
    description: 'Every charter is customized to your desires. We craft unique experiences you won\'t find anywhere else.',
  },
];

const GALLERY_STRIP = [
  { src: '/images/instagram/SBCharters-IG-1.jpg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-2.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-3.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-4.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-5.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-6.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-7.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-1.jpg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-2.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-3.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-4.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-5.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-6.jpeg', alt: 'SB Boat Charters' },
  { src: '/images/instagram/SBCharters-IG-7.jpeg', alt: 'SB Boat Charters' },
];

const INSTAGRAM_GRID = [
  { src: '/images/instagram/SBCharters-IG-1.jpg', alt: 'Channel Islands Charter' },
  { src: '/images/instagram/SBCharters-IG-2.jpeg', alt: 'SB Boat Charter Adventure' },
  { src: '/images/instagram/SBCharters-IG-3.jpeg', alt: 'Santa Barbara Waters' },
  { src: '/images/instagram/SBCharters-IG-4.jpeg', alt: 'Ocean Exploration' },
];

// Google's four-colour "G". Used as attribution for the live review data, which
// their Maps Platform terms require alongside a link back to the listing.
const GoogleG = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2 5-4.4 6.6v5.5h7.1c4.1-3.8 6.6-9.4 6.6-16.1z"/>
    <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.6-3.9-12.3-9.1H4.3v5.7C7.9 41.1 15.4 46 24 46z"/>
    <path fill="#FBBC05" d="M11.7 28.1c-.4-1.3-.7-2.7-.7-4.1s.2-2.8.7-4.1v-5.7H4.3C2.8 17.1 2 20.4 2 24s.8 6.9 2.3 9.8l7.4-5.7z"/>
    <path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.4 2 7.9 6.9 4.3 14.2l7.4 5.7c1.7-5.2 6.6-9.1 12.3-9.1z"/>
  </svg>
);

const Stars = ({ rating = 5, className }) => (
  <span className={className} aria-label={`${rating} out of 5 stars`}>
    {'★★★★★'.slice(0, Math.round(rating))}
    <span aria-hidden="true" style={{ opacity: 0.25 }}>
      {'★★★★★'.slice(Math.round(rating))}
    </span>
  </span>
);

export default async function HomePage() {
  // null when the key is absent or Google errors — the section then renders the
  // curated fallback with no Google branding.
  const [google, catalog] = await Promise.all([getGoogleReviews(), getCatalogSummary()]);

  const prices = Object.values(catalog).map((t) => t.fromCents).filter(Boolean);
  const lowestFrom = prices.length ? formatUsd(Math.min(...prices)) : null;
  const customFrom = catalog['create-your-own-adventure']?.fromCents;
  const islandFrom = catalog['full-day-island-cruise']?.fromCents;
  const lobster = catalog['lobster-diving'];
  const lobsterSeason = seasonLabel(
    lobster?.seasonStart ?? FALLBACK_LOBSTER_SEASON.start,
    lobster?.seasonEnd ?? FALLBACK_LOBSTER_SEASON.end
  );

  // Questions written to match searches that already reach this page. The price
  // answer is dropped rather than guessed when the catalog can't be read.
  const faqs = [
    { q: 'Can I rent a boat without a captain?', a: 'No. Every trip runs with Captain Garrick, a USCG licensed captain, at the helm, so nobody in your group needs a boating license or experience. You still choose the plan, from a coastal cruise to a full day at the islands.' },
    lowestFrom && {
      q: 'How much does a private boat charter cost?',
      a: `Private trips for up to 6 guests start at ${lowestFrom}${islandFrom ? `, and Channel Islands trips start at ${formatUsd(islandFrom)}` : ''}. The price you see includes all booking fees.`,
    },
    { q: 'When is lobster season in Santa Barbara?', a: `Our lobster diving season runs ${lobsterSeason}. Trips go out by day or at night for up to 4 divers.` },
    { q: 'Where do we meet?', a: 'We meet at Santa Barbara Harbor, Marina 3 gate (in the pay parking lot). Parking is $2.50/hour in the adjacent harbor lot.' },
    { q: 'How long does it take to get to Santa Cruz Island?', a: 'In calm conditions, the Belafonte makes the crossing in approximately one hour thanks to her twin 200hp Yamaha outboards.' },
    { q: 'What happens if bad weather is forecasted?', a: 'Safety is our priority. If the captain cancels for extreme wind or dangerous conditions, you can reschedule or get a full refund.' },
  ].filter(Boolean);

  return (
    <>
      {/* The business again, with the live Google rating shown on this page.
          Same @id as the footer node, so the two merge into one entity. */}
      {google?.rating && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(buildBusinessSchema({ rating: google })) }}
        />
      )}
      {/* ===== HERO WITH VIDEO BACKGROUND ===== */}
      <section className={styles.hero}>
        <div className={styles.heroVideoWrap}>
          <video
            className={styles.heroVideo}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster="/images/hero-channel-islands.jpg"
          >
            <source src="/videos/sbboat-highlight-whales-web.mp4" type="video/mp4" />
          </video>
        </div>
        <div className={styles.heroOverlay}></div>
        <div className={styles.heroWaves}></div>
        <div className={`container ${styles.heroContent}`}>
          <span className={styles.heroLabel}>Discover the Language of the Ocean</span>
          <h1 className={styles.heroTitle}>
            Private Boat Charters<br />in Santa Barbara
          </h1>
          <p className={styles.heroSubtitle}>
            Private trips for up to 6 guests on the Santa Barbara Channel and
            Channel Islands, with over 20 years of local expertise. An easy day
            trip from Los Angeles.
          </p>
          <div className={styles.heroActions}>
            <Link href="/book/" className="btn btn--primary btn--large">
              Book Your Adventure
            </Link>
            <Link href="/channel-islands-tour" className="btn btn--secondary btn--large">
              Explore Charters
            </Link>
          </div>
          <div className={styles.heroStats}>
            <div className={styles.stat}>
              <span className={styles.statNumber}>20+</span>
              <span className={styles.statLabel}>Years on the Water</span>
            </div>
            <div className={styles.statDivider}></div>
            {/* The live Google rating when we have it: it is the proof a first-time
                visitor from search is looking for. Falls back to the old stat. */}
            {google?.rating ? (
              <div className={styles.stat}>
                <span className={styles.statNumber}>{google.rating.toFixed(1)}</span>
                <span className={styles.statLabel}>Google Rating ({google.totalCount})</span>
              </div>
            ) : (
              <div className={styles.stat}>
                <span className={styles.statNumber}>16+</span>
                <span className={styles.statLabel}>Years Diving the Islands</span>
              </div>
            )}
            <div className={styles.statDivider}></div>
            <div className={styles.stat}>
              <span className={styles.statNumber}>6</span>
              <span className={styles.statLabel}>Passengers Max</span>
            </div>
          </div>
        </div>
        <div className={styles.scrollIndicator}>
          <span>Scroll to Explore</span>
          <div className={styles.scrollLine}></div>
        </div>
      </section>

      {/* ===== PHOTO STRIP ===== */}
      <section className={styles.photoStrip}>
        <div className={styles.photoStripTrack}>
          {GALLERY_STRIP.map((img, i) => (
            <div key={i} className={styles.photoStripItem}>
              <img src={img.src} alt={img.alt} loading="lazy" decoding="async" />
            </div>
          ))}
        </div>
      </section>

      {/* ===== SERVICES ===== */}
      <section className={`section ${styles.services}`} id="charters">
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className="section-label">Our Charters</span>
            <h2 className="section-title">Santa Barbara Charters and Tours</h2>
            <p className="section-subtitle">
              From dawn excursions to the Channel Islands to golden-hour sunset cruises along the
              American Riviera, every charter is a personally curated adventure.
            </p>
          </div>
          <div className={styles.servicesGrid}>
            {SERVICES.map((service, i) => (
              <Link href={service.href} key={service.title} className={styles.serviceCard} style={{ animationDelay: `${i * 0.1}s` }}>
                <div className={styles.serviceImageWrap}>
                  <img src={service.image} alt={service.title} className={styles.serviceImage} loading="lazy" decoding="async" />
                  <div className={styles.serviceImageOverlay}></div>
                </div>
                <div className={styles.serviceTag}>{serviceTag(service, catalog)}</div>
                <div className={styles.serviceBody}>
                  <h3 className={styles.serviceTitle}>{service.title}</h3>
                  <p className={styles.serviceDesc}>{service.description}</p>
                  <span className={styles.serviceLink}>
                    Learn More
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ===== BOAT RENTAL ===== */}
      {/* Answers "boat rental santa barbara" searches, the largest group reaching
          this page. The site only runs captained trips, so it says so plainly. */}
      <section className={`section ${styles.rental}`} id="boat-rental">
        <div className="container container--narrow">
          <div className={styles.sectionHeader}>
            <span className="section-label">Boat Rental</span>
            <h2 className="section-title">Private Boat Rental with a Captain</h2>
            <p className="section-subtitle">
              Looking to rent a boat in Santa Barbara? Book the Belafonte for your group and
              Captain Garrick runs the boat, so nobody needs a boating license. You choose the
              plan: cruise the coast, fish, snorkel, or cross to the Channel Islands.
              {customFrom ? ` Up to 6 guests, from ${formatUsd(customFrom)} with all fees included.` : ' Up to 6 guests.'}
            </p>
          </div>
          <div className={styles.rentalActions}>
            <Link href="/book/create-your-own-adventure/" className="btn btn--primary">
              Plan a Custom Trip
            </Link>
            <Link href="/book/" className="btn btn--outline-dark">
              See All Trips
            </Link>
          </div>
          <p style={{ textAlign: 'center', marginTop: 'var(--space-lg)', fontSize: 'var(--fs-small)' }}>
            <Link href="/guides/private-charter-vs-party-boat/" style={{ color: 'var(--color-accent)', fontWeight: 600 }}>
              Private charter or party boat? How they compare
            </Link>
          </p>
        </div>
      </section>

      {/* ===== FULL-WIDTH IMAGE BREAK ===== */}
      <Link href="/whale-watching/" className={styles.imageBreak}>
        <img src="/images/jonathan-hsu-unsplash.jpg" alt="Humpback whale breaching near the Channel Islands" loading="lazy" decoding="async" />
        <div className={styles.imageBreakOverlay}>
          <span className={styles.imageBreakText}>Private Whale Watching in Santa Barbara</span>
        </div>
      </Link>

      {/* ===== WHY CHOOSE US ===== */}
      <section className={`section ${styles.features}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className="section-label">Why Choose Us</span>
            <h2 className="section-title">Why Book With Us</h2>
            <p className="section-subtitle">
              A private vessel with an expert captain who has spent two decades
              mastering the waters of the Santa Barbara Channel.
            </p>
          </div>
          <div className={styles.featuresGrid}>
            {FEATURES.map((feature) => (
              <div key={feature.title} className={styles.featureCard}>
                <span className="icon-badge">{FEATURE_ICONS[feature.iconKey]}</span>
                <h3 className={styles.featureTitle}>{feature.title}</h3>
                <p className={styles.featureDesc}>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== ABOUT TEASER ===== */}
      <section className={`section ${styles.aboutTeaser}`}>
        <div className={`container ${styles.aboutGrid}`}>
          <div className={styles.aboutImageWrap}>
            <div className={styles.aboutImage}>
              <img
                src="/images/captain-garrick/captain-garrick.webp"
                alt="Captain Garrick — your expert guide on the Santa Barbara waters"
                className={styles.aboutPhoto}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className={styles.aboutBadge}>
              <span className={styles.badgeNumber}>20+</span>
              <span className={styles.badgeLabel}>Years<br/>Experience</span>
            </div>
          </div>
          <div className={styles.aboutContent}>
            <span className="section-label">Meet Your Captain</span>
            <h2 className="section-title">Captain Garrick</h2>
            <div className={styles.aboutDivider}></div>
            <p className={styles.aboutText}>
              My niche is showing people the language of the ocean: to give you a lens of ocean
              exploration I have curated from decades of personal adventures in and on the water.
            </p>
            <p className={styles.aboutText}>
              Having dove and explored all the Channel Islands, I've compiled quite a few gems off our
              coast to share with my clients. From the massive sea caves of Santa Cruz Island to the
              remote shores of San Miguel, every trip is an opportunity to see something extraordinary.
            </p>
            <div className={styles.aboutActions}>
              <Link href="/about" className="btn btn--outline-dark">
                Read My Story
              </Link>
              <Link href="/the-belafonte" className="btn btn--teal">
                Explore the Belafonte
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== INSTAGRAM GRID ===== */}
      <section className={styles.wildlifeStrip}>
        <div className={styles.wildlifeGrid}>
          {INSTAGRAM_GRID.map((img, i) => (
            <div key={i} className={styles.wildlifeItem}>
              <img src={img.src} alt={img.alt} loading="lazy" decoding="async" />
              <a
                href="https://www.instagram.com/sbboatcharters/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.igOverlay}
                aria-label="View on Instagram"
              >
                <svg className={styles.igIcon} viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
                </svg>
                <span className={styles.igLabel}>View on Instagram</span>
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      <section className={`section ${styles.testimonials}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className="section-label section-label--light">Guest Experiences</span>
            <h2 className="section-title section-title--light">Guest Reviews</h2>
          </div>
          {google && (
            <div className={styles.googleSummary}>
              <GoogleG size={26} />
              <div className={styles.googleSummaryFigures}>
                <span className={styles.googleRatingValue}>{google.rating?.toFixed(1)}</span>
                <Stars rating={google.rating} className={styles.googleSummaryStars} />
              </div>
              <span className={styles.googleSummaryCount}>
                Rated by {google.totalCount} guests on Google
              </span>
              <a
                href={google.mapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.googleSummaryLink}
              >
                Read all reviews
              </a>
            </div>
          )}

          <div className={styles.testimonialGrid}>
            {google
              ? google.reviews.map((r) => (
                  <figure key={r.id} className={styles.testimonialCard}>
                    <div className={styles.testimonialCardTop}>
                      <Stars rating={r.rating} className={styles.testimonialStars} />
                      {/* Doubles as the overflow affordance: longer reviews are
                          clamped at 9 lines, so the mark is the way through to the
                          full text — and it satisfies the link-back that Google's
                          terms require for displayed review content. */}
                      <a
                        href={r.reviewUri ?? google.mapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.cardGoogleLink}
                        aria-label={`Read ${r.authorName}'s full review on Google`}
                      >
                        <GoogleG />
                      </a>
                    </div>
                    <blockquote className={styles.testimonialText}>
                      &ldquo;{r.text}&rdquo;
                    </blockquote>
                    <figcaption className={styles.testimonialAuthor}>
                      {r.authorPhoto ? (
                        // Plain <img>: next/image would need remotePatterns for
                        // googleusercontent, and images are unoptimized project-wide
                        // anyway (see next.config.mjs), so it would buy nothing.
                        <img
                          src={r.authorPhoto}
                          alt=""
                          width={44}
                          height={44}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className={styles.authorPhoto}
                        />
                      ) : (
                        <div className={styles.authorAvatar}>{r.authorName[0]}</div>
                      )}
                      <div>
                        <a
                          href={r.authorUri ?? r.reviewUri ?? google.mapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.authorName}
                        >
                          {r.authorName}
                        </a>
                        <span className={styles.authorService}>
                          {r.relativeTime} · Google review
                        </span>
                      </div>
                    </figcaption>
                  </figure>
                ))
              : TESTIMONIALS.map((t, i) => (
                  <figure key={i} className={styles.testimonialCard}>
                    <div className={styles.testimonialCardTop}>
                      <Stars rating={5} className={styles.testimonialStars} />
                    </div>
                    <blockquote className={styles.testimonialText}>
                      &ldquo;{t.text}&rdquo;
                    </blockquote>
                    <figcaption className={styles.testimonialAuthor}>
                      <div className={styles.authorAvatar}>{t.author[0]}</div>
                      <div>
                        <span className={styles.authorName}>{t.author}</span>
                        <span className={styles.authorService}>{t.service}</span>
                      </div>
                    </figcaption>
                  </figure>
                ))}
          </div>
        </div>
      </section>

      {/* ===== BELAFONTE TEASER ===== */}
      <section className={`section ${styles.vessel}`}>
        <div className={`container ${styles.vesselGrid}`}>
          <div className={styles.vesselContent}>
            <span className="section-label">Our Vessel</span>
            <h2 className="section-title">The Belafonte</h2>
            <p className={styles.vesselSubtitle}>
              Stabicraft 2500 Ultracab XL · Twin Yamaha 200hp
            </p>
            <p className={styles.vesselText}>
              Built on the South Island of New Zealand and designed for some of the roughest seas
              on earth. 100% aluminum construction with 9,000 lbs of positive buoyancy — she'll get you
              across the Santa Barbara Channel in under an hour.
            </p>
            <div className={styles.vesselSpecs}>
              <div className={styles.spec}>
                <span className={styles.specValue}>400</span>
                <span className={styles.specLabel}>Horsepower</span>
              </div>
              <div className={styles.spec}>
                <span className={styles.specValue}>25'</span>
                <span className={styles.specLabel}>Length</span>
              </div>
              <div className={styles.spec}>
                <span className={styles.specValue}>6</span>
                <span className={styles.specLabel}>Passengers</span>
              </div>
            </div>
            <Link href="/the-belafonte" className="btn btn--outline-dark">
              Learn About the Belafonte
            </Link>
          </div>
          <div className={styles.vesselImageWrap}>
            <div className={styles.vesselImage}>
              <img
                src="/images/belafonte/belafonte.webp"
                alt="The Belafonte — Stabicraft 2500 Ultracab XL"
                className={styles.vesselPhoto}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className={styles.vesselImageSecondary}>
              <img
                src="/images/belafonte/boating-in-santa-barbara.webp"
                alt="Boating in Santa Barbara"
                className={styles.vesselPhoto}
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ===== FAQ PREVIEW ===== */}
      <section className={`section ${styles.faqPreview}`}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className="section-label">FAQ</span>
            <h2 className="section-title">Common Questions</h2>
          </div>
          <div className={styles.faqGrid}>
            {faqs.map((faq, i) => (
              <div key={i} className={styles.faqCard}>
                <h3 className={styles.faqQuestion}>{faq.q}</h3>
                <p className={styles.faqAnswer}>{faq.a}</p>
              </div>
            ))}
          </div>
          <div className={styles.faqCTA}>
            <Link href="/faq" className="btn btn--outline-dark">
              View All FAQs
            </Link>
          </div>
        </div>
      </section>

      {/* ===== FINAL CTA WITH IMAGE BACKGROUND ===== */}
      <section className={styles.finalCTA}>
        <img
          src="/images/sunset-cruise.webp"
          alt="Sunset over Santa Barbara Channel"
          className={styles.ctaBackgroundImage}
          loading="lazy"
          decoding="async"
        />
        <div className={styles.ctaOverlay}></div>
        <div className={`container ${styles.ctaContent}`}>
          <span className="section-label section-label--light">Ready for an Adventure?</span>
          <h2 className={styles.ctaTitle}>Book Your Charter</h2>
          <p className={styles.ctaText}>
            Whether it's exploring sea caves, chasing a sunset along the coast, or landing the
            catch of a lifetime — let's make it happen.
          </p>
          <div className={styles.ctaActions}>
            <Link href="/book/" className="btn btn--primary btn--large">
              Book Your Adventure
            </Link>
            <a href="tel:+18057222282" className="btn btn--secondary btn--large">
              Call (805) 722-2282
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
