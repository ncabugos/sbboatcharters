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
  path: '/foiling/',
  title: 'Foiling Charters in Santa Barbara',
  description:
    'Foiling lessons and charters in Santa Barbara. Learn to hydrofoil above the water on the protected Santa Barbara coast. Private sessions for all skill levels.',
  image: '/images/foiling-sbboatcharters.jpeg',
  imageAlt: 'Foiling in Santa Barbara',
};

export const metadata = pageMetadata(META);

export default async function Foiling() {
  return (
    <>
      <TripSchema slug="foiling" {...META} />
      <section className={styles.hero}>
        <img src="/images/instagram/SBCharters-IG-3.jpeg" alt="Foiling on the water" className={styles.heroBgImage} loading="eager" fetchPriority="high" />
        <div className={styles.heroOverlay} style={{ background: 'linear-gradient(165deg, rgba(10,22,40,0.78) 0%, rgba(13,79,82,0.6) 100%)' }} />
        <div className={`container ${styles.heroContent}`}>
          <span className={styles.heroLabel}>Adventure Sport · All Levels</span>
          <h1 className={styles.heroTitle}>Foiling Adventures</h1>
          <p className={styles.heroSubtitle}>
            Take your board skills to the next level. Experience the thrill of flying
            above the water on the beautiful Santa Barbara coast.
          </p>
        </div>
      </section>

      <section className={`section ${styles.info}`}>
        <div className={`container ${styles.infoGrid}`}>
          <div className={styles.infoContent}>
            <span className="section-label">The Thrill</span>
            <h2 className="section-title">Learn to Fly Above the Water</h2>
            <div className={styles.divider}></div>
            <p className={styles.infoText}>
              Foiling is one of the most exhilarating water sports in the world. Using a hydrofoil
              mounted beneath your board, you literally lift out of the water and glide above
              the surface — a sensation unlike anything else.
            </p>
            <p className={styles.infoText}>
              Santa Barbara's calm, protected waters make it an ideal location to learn foiling.
              Whether you're transitioning from surfing, kiteboarding, or starting fresh,
              our lessons are tailored to your experience level.
            </p>
            <p className={styles.infoText}>
              This sport will take your board skills to the next level. The feeling of rising
              above the chop and gliding silently across the surface is something our guests
              never forget.
            </p>
          </div>
          <div className={styles.detailsCard}>
            <TripDetails
              slug="foiling"
              extra={[{ label: 'Experience', value: 'All levels welcome' }]}
            />
            <Link href="/book/foiling/" className={`btn btn--primary ${styles.bookingCTA}`}>Book Foiling</Link>
            <a href="tel:+18057222282" className={styles.phoneLink}>Or call (805) 722-2282</a>
          </div>
        </div>
      </section>

      <section className={styles.vesselGallery}>
        <div className={styles.vesselGalleryGrid}>
          {[
            { src: '/images/foiling-sbboatcharters.jpeg', alt: 'Foiling in Santa Barbara' },
            { src: '/images/foiling-santa-barbara.webp', alt: 'Foiling above the water in Santa Barbara' },
            { src: '/images/foiling.webp', alt: 'Foiling charter Santa Barbara' },
          ].map((img) => (
            <div key={img.src} className={styles.vesselGalleryItem} style={{ aspectRatio: '3/4' }}>
              <img src={img.src} alt={img.alt} />
            </div>
          ))}
        </div>
      </section>

      <RelatedCharters current="foiling" />

      <section className={styles.serviceCTA}>
        <img src="/images/sunset-cruise.webp" alt="" className={styles.ctaBgImg} aria-hidden="true" />
        <div className="container">
          <h2 className={styles.ctaTitle}>Ready to Fly?</h2>
          <p className={styles.ctaText}>Contact us to arrange your foiling lesson and experience the future of water sports in Santa Barbara.</p>
          <div className={styles.ctaActions}>
            <Link href="/book/foiling/" className="btn btn--primary btn--large">Book Foiling</Link>
            <a href="tel:+18057222282" className="btn btn--secondary btn--large">Call (805) 722-2282</a>
          </div>
        </div>
      </section>
    </>
  );
}
