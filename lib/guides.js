// The guides at /guides/. One list feeds the index page, the sitemap and each
// guide's metadata and Article schema, so a title can't differ between them.
// published: the real first publish date (YYYY-MM-DD). Change `updated` when the
// text changes, never on a deploy.
export const GUIDES = [
  {
    slug: 'private-charter-vs-party-boat',
    title: 'Private 6-Pack Charter vs Party Boat in Santa Barbara',
    description:
      'How a private six passenger charter compares with a shared party boat in Santa Barbara: who is aboard, price per person, schedule, and which one fits your group.',
    summary: 'Who is aboard, what it costs per person, and which one fits your group.',
    image: '/images/belafonte/boating-in-santa-barbara.webp',
    imageAlt: 'The Belafonte, a private six passenger charter boat, off Santa Barbara',
    published: '2026-12-07',
    updated: '2026-12-07',
  },
  {
    slug: 'santa-cruz-island-by-boat',
    title: 'Santa Cruz Island by Boat from Santa Barbara',
    description:
      'Crossing time, Painted Cave, snorkeling, wildlife and what to bring for a private boat trip to Santa Cruz Island from Santa Barbara Harbor.',
    summary: 'Crossing time, Painted Cave, snorkeling, wildlife and what to bring.',
    image: '/images/hero-channel-islands.jpg',
    imageAlt: 'Santa Cruz Island seen from the water',
    published: '2026-12-07',
    updated: '2026-12-07',
  },
];

export function guidePath(slug) {
  return `/guides/${slug}/`;
}

export function getGuide(slug) {
  return GUIDES.find((g) => g.slug === slug);
}
