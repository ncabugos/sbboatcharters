import Link from 'next/link';
import styles from '../components/ServicePage.module.css';
import { pageMetadata } from '@/lib/seo';
import TripSchema from '../components/TripSchema';
import TripDetails from '../components/TripDetails';
import RelatedCharters from '../components/RelatedCharters';


// Prices come from the same catalog rows checkout uses, regenerated hourly, so a
// price changed in the database shows here without a deploy.
export const revalidate = 3600;

// Shared by the page's metadata and its TouristTrip schema, so they can't drift.
const META = {
  path: '/channel-islands-tour/',
  // GSC Sep to Dec 2026: 425 impressions at position 8.4 and no clicks under the
  // old title. Leads with the island people search for and the trip length.
  title: 'Private Santa Cruz Island Boat Charter, 6 or 8 Hours',
  description:
    'Cross the Santa Barbara Channel in about an hour aboard the twin 200 hp Belafonte. Private 6 or 8 hour trips to Santa Cruz Island for up to 6 guests: snorkeling, sea caves, all fees included.',
  image: '/images/hero-channel-islands.jpg',
  imageAlt: 'Channel Islands from the water',
};

export const metadata = pageMetadata(META);

const HIGHLIGHTS = [
  { image: '/images/santa-cruz-island.webp', title: 'Santa Cruz Island', desc: 'California\'s largest Channel Island with 77 miles of rugged coastline, towering sea cliffs, and pristine beaches.' },
  { image: '/images/marine-wildlife.jpeg', title: 'Marine Wildlife', desc: 'Dolphins, seals, sea lions, and seasonal whale sightings in one of the most biodiverse marine environments.' },
  { image: '/images/instagram/SBCharters-IG-2.jpeg', title: 'Giant Sea Caves', desc: 'Explore Painted Cave, one of the world\'s largest sea caves at 1,227 feet long, and dozens more.' },
  { image: '/images/snorkle-diving.webp', title: 'Snorkeling & Diving', desc: 'Crystal-clear waters and lush kelp forests teeming with garibaldi, lobster, and vibrant marine life.' },
  { image: '/images/belafonte/channel-island-charters.webp', title: 'Private Beaches', desc: 'Anchor in secluded coves accessible only by boat. Swim, sunbathe, and explore without the crowds.' },
  { image: '/images/whale-watching-orcas.jpg', title: 'Whale Watching', desc: 'Gray whales from December to May, humpbacks and blue whales through the summer. We know the migration routes.', href: '/whale-watching/' },
];

export default async function ChannelIslandsTour() {
  return (
    <>
      <TripSchema slug="full-day-island-cruise" {...META} />
      <section className={styles.hero}>
        <img
          src="/images/hero-channel-islands.jpg"
          alt="Channel Islands aerial view"
          className={styles.heroBgImage}
          loading="eager"
          fetchPriority="high"
        />
        <div className={styles.heroImageOverlay}></div>
        <div className={`container ${styles.heroContent}`}>
          <span className={styles.heroLabel}>Private Island Charter · 6 or 8 Hours</span>
          <h1 className={styles.heroTitle}>Channel Islands Private Boat Tour</h1>
          <p className={styles.heroSubtitle}>
            A six-hour (3/4 day) or eight-hour (full day) private excursion to Santa Cruz Island and the Channel Islands.
            Explore sea caves, snorkel in kelp forests, and discover California's Galápagos.
          </p>
        </div>
      </section>

      <section className={`section ${styles.info}`}>
        <div className={`container ${styles.infoGrid}`}>
          <div className={styles.infoContent}>
            <span className="section-label">The Experience</span>
            <h2 className="section-title">Your Private Island Adventure</h2>
            <div className={styles.divider}></div>
            <p className={styles.infoText}>
              Our private island charter runs six hours (3/4 day) or eight hours (full day), tailored entirely to your desires.
              With over one hundred miles of coastline, we frequently head to <strong>Santa Cruz Island</strong> —
              the largest island in California and the crown jewel of the Channel Islands archipelago.
            </p>
            <p className={styles.infoText}>
              Offering steep cliffs, massive sea caves, secluded coves, and sandy beaches, the
              diversity is unmatched. Captain Garrick has spent over 20 years diving and exploring
              all the Channel Islands, compiling an intimate knowledge of every hidden gem along the coast.
            </p>
            <p className={styles.infoText}>
              Whether you want to explore the world-famous <strong>Painted Cave</strong>, search for
              whales and dolphins, swim through lush kelp forests, or simply anchor in a private cove
              for drinks and food, this island charter has you covered.
            </p>
            <p className={styles.infoText}>
              Planning the day? Read our <Link href="/guides/santa-cruz-island-by-boat/">guide to Santa Cruz Island by boat</Link>:
              crossing time, Painted Cave, snorkeling and what to bring.
            </p>
          </div>
          <div className={styles.detailsCard}>
            <TripDetails
              slug="full-day-island-cruise"
              length="6 hours (3/4 day) or 8 hours (full day)"
              extra={[
                { label: 'Crossing', value: 'About 1 hour to Santa Cruz Island' },
                { label: 'Activities', value: 'Snorkeling, diving, fishing, surfing, whale watching, beach exploration' },
              ]}
            />
            <Link href="/book/full-day-island-cruise/" className={`btn btn--primary ${styles.bookingCTA}`}>
              Book Channel Islands Tour
            </Link>
            <a href="tel:+18057222282" className={styles.phoneLink}>
              Or call (805) 722-2282
            </a>
          </div>
        </div>
      </section>

      <section className={`section ${styles.highlights}`}>
        <div className="container">
          <div style={{ textAlign: 'center' }}>
            <span className="section-label">What Awaits You</span>
            <h2 className="section-title">The Channel Islands Experience</h2>
          </div>
          <div className={styles.highlightsGrid}>
            {HIGHLIGHTS.map((h) => (
              <div key={h.title} className={styles.highlightCard}>
                <div className={styles.highlightImageWrap}>
                  <img src={h.image} alt={h.title} />
                  <div className={styles.highlightImageOverlay} />
                </div>
                <div className={styles.highlightBody}>
                  <h3 className={styles.highlightTitle}>{h.href ? <Link href={h.href}>{h.title}</Link> : h.title}</h3>
                  <p className={styles.highlightDesc}>{h.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={`section ${styles.logistics}`}>
        <div className="container">
          <div style={{ textAlign: 'center' }}>
            <span className="section-label">Be Prepared</span>
            <h2 className="section-title">What to Know Before You Go</h2>
          </div>
          <div className={styles.logisticsGrid}>
            <div className={styles.logisticsCard}>
              <h3 className={styles.logisticsCardTitle}>What to Bring</h3>
              <ul className={styles.logisticsList}>
                {['Sunscreen (reef-safe preferred)', 'Hat and sunglasses', 'Layers for wind on the water', 'Swimsuit and towel', 'Camera or waterproof phone case', 'Snacks and drinks (or request catering)', 'Motion sickness medication if needed'].map(item => (
                  <li key={item} className={styles.logisticsItem}>
                    <span className={styles.logisticsCheck}>✓</span> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.logisticsCard}>
              <h3 className={styles.logisticsCardTitle}>Good to Know</h3>
              <ul className={styles.logisticsList}>
                {['Meet at Marina 3 gate, Santa Barbara Harbor', 'Parking available at $2.50/hr in the harbor lot', 'Porto toilet available on board', 'Food & drinks can be provided by special request', 'Every trip is customized to your preferences', 'All safety equipment provided by USCG standards', 'Tips appreciated (10–20% is standard)'].map(item => (
                  <li key={item} className={styles.logisticsItem}>
                    <span className={styles.logisticsCheck}>✓</span> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <RelatedCharters current="channel-islands-tour" />

      <section className={styles.serviceCTA}>
        <img src="/images/sunset-cruise.webp" alt="" className={styles.ctaBgImg} aria-hidden="true" />
        <div className="container">
          <h2 className={styles.ctaTitle}>Ready to Explore the Channel Islands?</h2>
          <p className={styles.ctaText}>
            Book your private island excursion and discover why Captain Garrick's guests
            call this "one of the best days of my life."
          </p>
          <div className={styles.ctaActions}>
            <Link href="/book/full-day-island-cruise/" className="btn btn--primary btn--large">
              Book Your Island Tour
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
