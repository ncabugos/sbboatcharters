import Link from 'next/link';
import styles from '../guides.module.css';
import GuideArticle, { guideMetadata } from '../GuideArticle';
import TripDetails from '../../components/TripDetails';
import { getGuide } from '@/lib/guides';

// TripDetails reads live prices from the catalog.
export const revalidate = 3600;

const guide = getGuide('santa-cruz-island-by-boat');

export const metadata = guideMetadata(guide);

// Facts here are limited to published sources and what the trip pages already
// state. Painted Cave: nps.gov/places/000/painted-cave.htm. About 20 miles off
// Santa Barbara: UC Santa Barbara Natural Reserve System (nrs.ucsb.edu).
export default function SantaCruzIslandByBoat() {
  return (
    <GuideArticle
      guide={guide}
      related="guide-santa-cruz"
      lead="Santa Cruz Island is the largest of California's Channel Islands, about 20 miles off Santa Barbara in Channel Islands National Park. On a private boat from Santa Barbara Harbor the crossing takes about an hour in calm conditions, which leaves most of a 6 or 8 hour trip for sea caves, snorkeling and wildlife."
    >
      <h2>Getting there</h2>
      <p>
        Private trips leave from the Marina 3 gate in Santa Barbara Harbor. Parking is in the harbor lot
        next to the gate, $2.50 an hour. On the <Link href="/the-belafonte/">Belafonte</Link>, a 25 ft
        aluminum boat with twin 200 hp outboards, the crossing takes about an hour when the channel is calm.
      </p>
      <p>
        The channel can get rough. The captain checks the forecast before every trip, and if wind or swell
        makes it unsafe he will cancel. You can then reschedule or get a full refund.
      </p>

      <h2>6 or 8 hours</h2>
      <p>
        With about an hour each way, a 6 hour trip gives you roughly 4 hours at the island and an 8 hour
        trip roughly 6. Choose 8 hours if you want to snorkel and explore the coastline on the same day.
      </p>

      <h2>Painted Cave</h2>
      <p>
        Painted Cave, on the north side near the island&apos;s west end, is one of the largest sea caves in
        the world. The National Park Service puts it at 1,227 feet long, with an entrance almost 100 feet wide
        and a ceiling 160 feet above the water. Its colors come from the rock, lichens and algae on its walls. Whether you can visit on a given day
        depends on the swell and your time at the island, so mention it when you book.
      </p>

      <h2>Snorkeling and diving</h2>
      <p>
        The island&apos;s coves hold kelp forests with garibaldi, California&apos;s bright orange state
        marine fish. The water is cool most of the year, so bring a wetsuit if you have one and ask about
        gear when you book. Some waters around the island are marine protected areas where fishing and
        taking anything is not allowed. The captain knows the boundaries.
      </p>

      <h2>Wildlife</h2>
      <p>
        Dolphins, sea lions, harbor seals and seabirds are common on the crossing and along the island.
        Whales pass through the channel in every season: gray whales from December to May, humpbacks and
        blue whales in summer. See <Link href="/whale-watching/">private whale watching</Link> for the
        season by season detail.
      </p>

      <h2>What to bring</h2>
      <ul>
        <li>Layers and a windbreaker, it is cooler on the water</li>
        <li>Sunscreen, a hat and sunglasses</li>
        <li>Swimsuit, towel and a wetsuit if you have one</li>
        <li>Food and drinks for the day, or ask about catering</li>
        <li>Motion sickness medicine, taken before the trip</li>
      </ul>

      <div className={styles.details}>
        <TripDetails
          slug="full-day-island-cruise"
          length="6 hours (3/4 day) or 8 hours (full day)"
          extra={[{ label: 'Crossing', value: 'About 1 hour to Santa Cruz Island' }]}
        />
        <div className={styles.actions}>
          <Link href="/book/full-day-island-cruise/" className="btn btn--primary">Check Dates</Link>
          <Link href="/channel-islands-tour/" className="btn btn--outline-dark">Tour Details</Link>
        </div>
      </div>
    </GuideArticle>
  );
}
