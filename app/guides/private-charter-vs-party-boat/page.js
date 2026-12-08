import Link from 'next/link';
import styles from '../guides.module.css';
import GuideArticle, { guideMetadata } from '../GuideArticle';
import { getGuide } from '@/lib/guides';
import { getTourWithOptions, fromPrice, perPersonPrice } from '@/lib/catalog';

// Prices come from the catalog rows checkout uses, so the per person math here
// follows any price change within the hour.
export const revalidate = 3600;

const guide = getGuide('private-charter-vs-party-boat');

export const metadata = guideMetadata(guide);

export default async function PrivateCharterVsPartyBoat() {
  const result = await getTourWithOptions('coastal-sunset-cruise');
  const options = result?.options ?? [];
  const from = fromPrice(options);
  const forSix = perPersonPrice(options, 6);
  const forFour = perPersonPrice(options, 4);

  const priceCell = from
    ? `One price for the whole boat, from ${from.fromUsd} for ${from.hours} hours with all fees included`
    : 'One price for the whole boat, all fees included';

  return (
    <GuideArticle
      guide={guide}
      related="guide-party-boat"
      lead="A party boat sells seats on a set schedule to anyone with a ticket. A private 6-pack charter is one price for the whole boat, and only your group of up to six is aboard. Pick a party boat for the lowest price per seat. Pick a private charter when you want to choose the day, the start time and the plan."
    >
      <h2>What 6-pack means</h2>
      <p>
        A 6-pack charter is a boat run by a captain with a US Coast Guard OUPV license, often called a
        six-pack license. It allows up to six paying passengers. Captain Garrick holds this license, and
        his boat, the <Link href="/the-belafonte/">Belafonte</Link>, is examined by the Coast Guard every year.
      </p>

      <h2>Side by side</h2>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col"></th>
              <th scope="col">Private 6-pack charter</th>
              <th scope="col">Party boat</th>
            </tr>
          </thead>
          <tbody>
            <tr><th scope="row">Who is aboard</th><td>Your group only, up to 6</td><td>Anyone with a ticket, often dozens of people</td></tr>
            <tr><th scope="row">How you pay</th><td>{priceCell}</td><td>A ticket per person</td></tr>
            <tr><th scope="row">Schedule</th><td>You pick the day and start time</td><td>Set departure times</td></tr>
            <tr><th scope="row">The plan</th><td>Your group decides: fishing, whales, the coast or the islands</td><td>The same route for everyone</td></tr>
            <tr><th scope="row">Captain and crew</th><td>Working only for your group</td><td>Shared across every passenger</td></tr>
            <tr><th scope="row">Boating license</th><td>Not needed, the captain runs the boat</td><td>Not needed</td></tr>
          </tbody>
        </table>
      </div>

      <h2>What it costs per person</h2>
      {from ? (
        <p>
          A private charter is priced for the boat, so the cost per person drops as your group grows.
          A {from.hours} hour trip on the Belafonte starts at {from.fromUsd} with all fees included.
          Split six ways that is {forSix} a person. Split four ways it is {forFour}.
          A party boat ticket usually costs less per seat, but you share the boat and the day with strangers.
        </p>
      ) : (
        <p>
          A private charter is priced for the boat, so the cost per person drops as your group grows.
          A party boat ticket usually costs less per seat, but you share the boat and the day with strangers.
        </p>
      )}

      <h2>When a party boat fits</h2>
      <ul>
        <li>You are one or two people and want the lowest price</li>
        <li>A set departure time works for you</li>
        <li>You do not mind sharing the rail and the route</li>
      </ul>

      <h2>When a private charter fits</h2>
      <ul>
        <li>You have three to six people to split the cost</li>
        <li>Your group has kids, first timers or mixed interests</li>
        <li>You are marking a birthday, anniversary or visit</li>
        <li>You have a goal a shared boat can&apos;t plan around, like a sunset, a dive or a day at the islands</li>
      </ul>

      <h2>Private charters from Santa Barbara Harbor</h2>
      <p>
        Every trip leaves from Marina 3 in Santa Barbara Harbor with Captain Garrick at the helm, so it
        works like a <Link href="/#boat-rental">private boat rental with a captain</Link>. Popular choices are a <Link href="/coastal-sunset-cruises/">private sunset cruise</Link>,
        {' '}<Link href="/sport-fishing/">private fishing charter</Link> and
        {' '}<Link href="/whale-watching/">private whale watching</Link>. You can also
        {' '}<Link href="/book/create-your-own-adventure/">plan your own trip</Link>, or
        {' '}<Link href="/book/">see every charter and price</Link>.
        Questions: call or text <a href="tel:+18057222282">(805) 722-2282</a>.
      </p>
    </GuideArticle>
  );
}
