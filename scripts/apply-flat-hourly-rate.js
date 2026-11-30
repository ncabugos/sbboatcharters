#!/usr/bin/env node
/**
 * Put every charter on the flat $300/hr base rate.
 *
 * Sport Fishing and Create Your Own Adventure carried a volume discount on
 * their long trips: 6h at $1,500 base ($250/hr) and 8h at $1,800 base
 * ($225/hr). Every other row in the catalog was already $300/hr. This removes
 * the discount so 6h is $1,800 base / $1,908 all-in and 8h is $2,400 base /
 * $2,544 all-in, the same as the Island Cruise and Spearfishing rows.
 *
 * Prices live in the database, not the code. db/seed.sql only affects a fresh
 * install (see docs/BOOKING-SETUP.md). This is the production half of the
 * seed.sql change made alongside it. Existing bookings keep the price they
 * were sold at: each booking row stores its own base_cents.
 *
 * Usage:
 *   node scripts/apply-flat-hourly-rate.js --dry-run   (runs it, then rolls back)
 *   node scripts/apply-flat-hourly-rate.js
 *
 * The connection string is resolved by scripts/catalog-db.js: the DATABASE_URL
 * env var, then .env.production.local, then .env.local, with NEON_DATABASE_URL
 * outranking the localhost DATABASE_URL.
 *
 * Safe to re-run: every statement sets explicit literals, so a second run
 * changes nothing.
 *
 * To revert: 360 min back to 150000 / 159000, 480 min back to 180000 / 190800.
 */
const { connect } = require('./catalog-db');

const DRY_RUN = process.argv.includes('--dry-run');
const SLUGS = ['sport-fishing', 'create-your-own-adventure'];
const RATE_CENTS_PER_HOUR = 30000;
// display = ceil(base * 1.06) to whole dollars, as in db/seed.sql.
const TARGETS = [
  { duration_min: 360, base_cents: 180000, display_cents: 190800 },
  { duration_min: 480, base_cents: 240000, display_cents: 254400 },
];

async function show(client, when) {
  const { rows } = await client.query(
    `SELECT t.slug, o.duration_min, o.base_cents, o.display_cents, o.active
       FROM pricing_options o JOIN tours t ON t.id = o.tour_id
      ORDER BY t.sort_order, o.sort_order`
  );
  console.log(`\n${when}:`);
  let offRate = 0;
  for (const r of rows) {
    const perHour = r.base_cents / (r.duration_min / 60);
    const ok = perHour === RATE_CENTS_PER_HOUR;
    if (!ok) offRate += 1;
    console.log(
      `  ${r.slug.padEnd(26)} ${String(r.duration_min / 60).padStart(2)}h  ` +
        `base $${r.base_cents / 100}  all-in $${r.display_cents / 100}  ` +
        `$${perHour / 100}/hr${ok ? '' : '  <-- not $300/hr'}${r.active ? '' : '  (inactive)'}`
    );
  }
  return offRate;
}

(async () => {
  const { pool, client } = await connect();
  if (DRY_RUN) console.log('DRY RUN: changes are rolled back at the end.');
  try {
    await client.query('BEGIN');
    await show(client, 'BEFORE');

    let touched = 0;
    for (const t of TARGETS) {
      const { rowCount } = await client.query(
        `UPDATE pricing_options o
            SET base_cents = $1, display_cents = $2
           FROM tours t
          WHERE t.id = o.tour_id AND t.slug = ANY($3) AND o.duration_min = $4`,
        [t.base_cents, t.display_cents, SLUGS, t.duration_min]
      );
      touched += rowCount;
    }
    if (touched !== 4) {
      throw new Error(`Expected to update 4 rows, updated ${touched}. Rolling back`);
    }

    const offRate = await show(client, 'AFTER');
    if (offRate !== 0) {
      throw new Error(`${offRate} option(s) are still not $300/hr. Rolling back`);
    }

    if (DRY_RUN) {
      await client.query('ROLLBACK');
      console.log('\nDry run passed. Nothing was changed.');
    } else {
      await client.query('COMMIT');
      console.log('\nCommitted. The booking page reads this live, no redeploy needed.');
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('\nFailed, nothing changed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
})();
