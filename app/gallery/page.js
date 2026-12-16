import GalleryClient from './gallery-client';

// Feedtiles (https://feedtiles.com) serves our Instagram feed as JSON, with
// permanent copies of the images and videos. `videoUrl` is present only when a
// playable file is held. A video without one has a poster image in `mediaUrl`,
// so `mediaUrl` is never used as a video; the lightbox shows Instagram's embed
// player for those posts instead.
const FEED_URL = 'https://feedtiles.com/f/TTBXo237mqwxu6S7i2LH';

// ISR: rebuild the page in the background at most once an hour, so new posts
// appear without a redeploy.
export const revalidate = 3600;

const imageFrom = (sizes, size, fallback) =>
  sizes?.[size]?.mediaUrl ||
  sizes?.large?.mediaUrl ||
  sizes?.medium?.mediaUrl ||
  sizes?.small?.mediaUrl ||
  fallback ||
  '';

const shortcodeFrom = (permalink) =>
  permalink?.match(/\/(?:p|reel|tv)\/([^/?#]+)/)?.[1] || '';

async function getInstagramFeed() {
  try {
    const res = await fetch(FEED_URL);
    if (!res.ok) {
      throw new Error(`Feedtiles feed responded ${res.status}`);
    }
    const data = await res.json();
    const posts = (data.posts || []).map((p) => {
      return {
        id: p.id,
        timestamp: p.timestamp,
        permalink: p.permalink,
        shortcode: shortcodeFrom(p.permalink),
        mediaType: p.mediaType,
        isReel: Boolean(p.isReel),
        // Grid tile and lightbox image (or video poster).
        thumbnailUrl: imageFrom(p.sizes, 'medium', p.thumbnailUrl),
        imageUrl: imageFrom(p.sizes, 'large', p.thumbnailUrl),
        videoUrl: p.videoUrl || '',
        children: (p.children || []).map((c) => ({
          id: c.id,
          mediaType: c.mediaType,
          imageUrl: imageFrom(c.sizes, 'large', c.thumbnailUrl || c.mediaUrl),
          videoUrl: c.videoUrl || '',
        })),
        prunedCaption: p.prunedCaption || p.caption || '',
      };
    });
    return {
      profilePictureUrl: data.profilePictureUrl || '',
      followersCount: data.followersCount || 0,
      posts,
    };
  } catch (err) {
    console.error('[gallery] Failed to fetch Feedtiles feed:', err);
    // During a background regeneration, throwing makes Next keep serving the
    // last good page instead of caching an empty feed for an hour. At build
    // time there is no previous page, so render without Instagram posts.
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw err;
    return { profilePictureUrl: '', followersCount: 0, posts: [] };
  }
}

export default async function GalleryPage() {
  const instagramData = await getInstagramFeed();
  return <GalleryClient instagramData={instagramData} />;
}
