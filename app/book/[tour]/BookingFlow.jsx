'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements, PaymentElement, ExpressCheckoutElement, useStripe, useElements,
} from '@stripe/react-stripe-js';
import { taxFromBase } from '@/lib/pricing';
import { gaEvent, usd } from '@/lib/analytics';
import { seasonLabel } from '@/lib/season';
import styles from './bookingFlow.module.css';

const DOW = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function formatUsd(cents) {
  const d = cents / 100;
  return d % 1 === 0
    ? `$${d.toLocaleString('en-US')}`
    : `$${d.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function monthLabel(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-US', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

function addMonths(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function currentMonthPt() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit',
  }).format(new Date());
  return parts.replace('/', '-').slice(0, 7);
}

// A seasonal tour opens on its first bookable month instead of an empty one.
function initialMonth(season) {
  const current = currentMonthPt();
  const opens = season?.start?.slice(0, 7);
  return opens && opens > current ? opens : current;
}

function to12h(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

function prettyDate(dateStr) {
  return new Date(`${dateStr}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
}

function telHref(phone) {
  return phone.replace(/[^0-9+]/g, '');
}

// The whole-boat price split across a full boat, rounded up to whole dollars so
// the per-person figure never undersells the real total.
function perPersonCents(cents, guests) {
  return Math.ceil(cents / guests / 100) * 100;
}

// Picks the charter length with open times on a day, closest in hours to the one
// the guest already had, so a date with only shorter trips left is never a dead end.
function closestOpenOption(options, dayInfo, current) {
  const open = options.filter((o) => dayInfo?.options?.[o.id]?.length);
  if (!open.length || open.some((o) => o.id === current?.id)) return null;
  const target = current?.durationMin ?? 0;
  return open.reduce((best, o) =>
    Math.abs(o.durationMin - target) < Math.abs(best.durationMin - target) ? o : best);
}

// Stripe's own decline text ("Your card was declined.") says what went wrong but
// not what to do next. Field-level validation errors keep Stripe's wording, since
// they point at the field to fix.
const DECLINE_ADVICE = {
  insufficient_funds: 'The card was declined for insufficient funds. Try another card, or Apple Pay or Google Pay.',
  expired_card: 'This card has expired. Try another card.',
  incorrect_cvc: 'The security code does not match. Check the 3 or 4 digits on the card and try again.',
  invalid_cvc: 'The security code does not match. Check the 3 or 4 digits on the card and try again.',
  incorrect_number: 'The card number is not right. Check it and try again.',
  incorrect_zip: 'The ZIP code does not match the card. Check it and try again.',
  processing_error: 'The payment could not be processed. Wait a moment and try again.',
  payment_intent_authentication_failure: 'Your bank could not verify this payment. Try again and complete the check from your bank, or use another card.',
  authentication_required: 'Your bank needs to verify this payment. Try again and complete the check from your bank.',
};

function paymentErrorMessage(error, phone) {
  if (error.type === 'validation_error') return error.message;
  const advice = DECLINE_ADVICE[error.decline_code] || DECLINE_ADVICE[error.code]
    || 'Your bank declined this card. Try another card, or Apple Pay or Google Pay.';
  return `${advice} Your time stays held until the timer runs out. Still stuck? Call ${phone} and we will book it with you.`;
}

let stripePromise = null;
function getStripePromise() {
  if (!stripePromise && process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
    stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, {
      stripeAccount: process.env.NEXT_PUBLIC_STRIPE_CONNECTED_ACCOUNT_ID || undefined,
    });
  }
  return stripePromise;
}

const APPEARANCE = {
  variables: {
    colorPrimary: '#E8481E',
    colorText: '#141618',
    borderRadius: '0px',
    fontFamily: 'Montserrat, Helvetica, Arial, sans-serif',
    fontSizeBase: '15px',
  },
};

const FONTS = [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600&display=swap' }];

export default function BookingFlow({ tour, options, stripeReady, initial = {} }) {
  const router = useRouter();
  const startedAt = useRef(Date.now());
  // The most recent hold this guest created. Kept outside `checkout`, which is
  // cleared on every edit, so a re-submit always replaces the old hold instead
  // of stacking a new one next to it (the server caps live holds per guest).
  const lastHold = useRef(null);

  const [month, setMonth] = useState(() => initial.date?.slice(0, 7) || initialMonth(tour.season));
  const [availability, setAvailability] = useState({}); // monthStr -> days map
  const [loadingMonth, setLoadingMonth] = useState(true);
  const [date, setDate] = useState(initial.date ?? null);
  const [optionId, setOptionId] = useState(initial.optionId ?? options[0]?.id ?? null);
  const [time, setTime] = useState(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [party, setParty] = useState(initial.party ?? 2);
  const [contact, setContact] = useState({ name: '', email: '', phone: '', notes: '' });
  const [showNotes, setShowNotes] = useState(false);
  // Set when Continue is tapped with the contact fields incomplete; only then
  // are the missing fields marked, so nobody is scolded before they try.
  const [triedContinue, setTriedContinue] = useState(false);
  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const [showGift, setShowGift] = useState(false);
  const [giftInput, setGiftInput] = useState('');
  const [gift, setGift] = useState(null); // { code, balanceCents }
  const [giftError, setGiftError] = useState('');
  const [checkout, setCheckout] = useState(null); // { clientSecret, bookingId, token, amountCents }
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const days = availability[month];
  const option = options.find((o) => o.id === optionId) || options[0];

  // One shape reused by every funnel event, so GA4 can tie view_item →
  // begin_checkout → purchase back to the same tour.
  const gaItem = useMemo(() => ({
    item_id: tour.slug,
    item_name: tour.name,
    item_category: 'charter',
    item_variant: option?.label,
    price: option ? usd(option.displayCents) : undefined,
    quantity: 1,
  }), [tour.slug, tour.name, option]);

  // Fires once per tour, not once per render. `options` arrives as a fresh array on
  // each render of the client transition, so it can't be used as a dependency.
  const viewedTour = useRef(null);
  useEffect(() => {
    if (viewedTour.current === tour.slug) return;
    viewedTour.current = tour.slug;
    gaEvent('view_item', {
      currency: 'USD',
      value: usd(options[0]?.displayCents || 0),
      items: [{ item_id: tour.slug, item_name: tour.name, item_category: 'charter' }],
    });
  }, [tour.slug, tour.name, options]);

  const fetchMonth = useCallback(async (m) => {
    setLoadingMonth(true);
    try {
      const res = await fetch(`/api/availability?tour=${encodeURIComponent(tour.slug)}&month=${m}`);
      const data = await res.json();
      setAvailability((prev) => ({ ...prev, [m]: data.days || {} }));
    } catch {
      setError('Could not load availability. Please refresh.');
    } finally {
      setLoadingMonth(false);
    }
  }, [tour.slug]);

  useEffect(() => {
    if (!availability[month]) fetchMonth(month);
    else setLoadingMonth(false);
  }, [month, availability, fetchMonth]);

  // Times for the chosen day + option.
  const dayInfo = date && days ? days[date] : null;
  const times = dayInfo && option ? dayInfo.options?.[option.id] || [] : [];
  const callToBookOnly = dayInfo && dayInfo.callToBook && times.length === 0;

  // A shared trip link (?time=) reopens on the same start time, once, and only
  // if that time is still open.
  const appliedInitialTime = useRef(false);
  useEffect(() => {
    if (appliedInitialTime.current || !initial.time || !days) return;
    appliedInitialTime.current = true;
    if (date === initial.date && times.includes(initial.time)) setTime(initial.time);
  }, [days, date, times, initial.date, initial.time]);

  const cheapest = options.reduce((a, o) => (!a || o.displayCents < a.displayCents ? o : a), null);

  // Advertised all-in price (base + 6% fee). Tax is currently disabled, so
  // taxCents is 0 and the tax/subtotal rows drop out of the summary.
  const subtotalCents = option ? option.displayCents : 0;
  const taxCents = option ? taxFromBase(option.baseCents) : 0;
  const feeCents = option ? option.displayCents - option.baseCents : 0;
  const totalCents = subtotalCents + taxCents;
  const giftApplied = gift ? Math.min(gift.balanceCents, totalCents) : 0;
  const dueCents = totalCents - giftApplied;

  const nameValid = contact.name.trim().length >= 2;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim());
  const contactValid = nameValid && emailValid;
  // The Continue button shows as soon as a slot is picked. Hiding it until the
  // contact fields were valid left the details step looking like a dead end:
  // 4 in 5 guests who picked a time never started checkout.
  const slotChosen = date && option && time;

  function continueToPayment() {
    if (!contactValid) {
      setTriedContinue(true);
      (nameValid ? emailRef : nameRef).current?.focus();
      return;
    }
    startCheckout();
  }

  // Invalidate any created hold when the selection changes.
  const invalidateCheckout = () => setCheckout(null);

  async function applyGiftCard() {
    setGiftError('');
    try {
      const res = await fetch('/api/gift-cards/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: giftInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Validation failed');
      if (!data.valid) {
        setGiftError('That code is invalid or has no remaining balance.');
        return;
      }
      setGift({ code: giftInput, balanceCents: data.balanceCents });
      invalidateCheckout();
    } catch (err) {
      setGiftError(err.message || 'Could not validate the code.');
    }
  }

  async function startCheckout() {
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tour: tour.slug,
          pricingOptionId: option.id,
          date,
          time,
          partySize: party,
          name: contact.name,
          email: contact.email,
          phone: contact.phone,
          notes: contact.notes,
          giftCardCode: gift?.code || undefined,
          replaceBookingId: lastHold.current?.bookingId,
          replaceToken: lastHold.current?.token,
          elapsedMs: Date.now() - startedAt.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          // Slot got taken — refresh availability so the picker is honest.
          setTime(null);
          setAvailability((prev) => ({ ...prev, [month]: undefined }));
          fetchMonth(month);
        }
        throw new Error(data.error || 'Could not start checkout');
      }
      if (data.confirmed) {
        gaEvent('begin_checkout', {
          currency: 'USD',
          value: 0,
          coupon: 'gift_card',
          items: [{ ...gaItem, quantity: party }],
        });
        router.push(`/book/confirmation/${data.token}?from=checkout`);
        return;
      }
      lastHold.current = { bookingId: data.bookingId, token: data.token };
      setCheckout(data);
      gaEvent('begin_checkout', {
        currency: 'USD',
        value: usd(data.amountCents ?? dueCents),
        coupon: gift ? 'gift_card' : undefined,
        items: [{ ...gaItem, quantity: party }],
      });
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  // Private charters are a group decision. The link reopens this exact trip (tour,
  // date, length, time, party) so whoever books does not start over.
  async function shareTrip() {
    const params = new URLSearchParams({
      date, option: String(option.id), time, party: String(party),
      utm_source: 'trip_link', utm_medium: 'referral',
    });
    const url = `${window.location.origin}/book/${tour.slug}/?${params}`;
    const split = party > 1 ? party : tour.maxParty;
    const each = formatUsd(perPersonCents(option.displayCents, split));
    const text = `${tour.name}, ${prettyDate(date)} at ${to12h(time)} (${option.label.toLowerCase()}). ${formatUsd(option.displayCents)} for the whole boat, ${each} each for ${split} of us. All fees included.`;
    let method = 'clipboard';
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        method = 'share_sheet';
        await navigator.share({ title: tour.name, text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setLinkCopied(true);
        setTimeout(() => setLinkCopied(false), 2500);
      }
      gaEvent('share_trip', { item_id: tour.slug, method, trip_date: date });
    } catch {
      // Share sheet dismissed, or clipboard blocked: nothing to report.
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.panel}>
        {/* Step 1 — date */}
        <section>
          <h2 className={styles.stepTitle}><span className={styles.stepNumber}>1</span> Choose a date</h2>
          {cheapest && (
            <p className={styles.priceNote}>
              From <strong>{formatUsd(cheapest.displayCents)}</strong> for the whole boat ({cheapest.label.toLowerCase()}),
              {' '}{formatUsd(perPersonCents(cheapest.displayCents, tour.maxParty))} a person with {tour.maxParty} guests. All fees included.
            </p>
          )}
          {tour.season && (
            <p className={styles.seasonNote}>
              Season: {seasonLabel(tour.season.start, tour.season.end)}. Dates outside the season can&apos;t be booked.
            </p>
          )}
          <Calendar
            month={month}
            days={days}
            loading={loadingMonth}
            selected={date}
            optionId={option?.id}
            onMonth={(m) => setMonth(m)}
            onSelect={(d) => {
              setDate(d); setTime(null); invalidateCheckout();
              const switchTo = closestOpenOption(options, days?.[d], option);
              if (switchTo) setOptionId(switchTo.id);
              gaEvent('select_date', { item_id: tour.slug, trip_date: d });
            }}
          />
        </section>

        {/* Step 2 — duration */}
        {date && options.length > 1 && (
          <section>
            <h2 className={styles.stepTitle}><span className={styles.stepNumber}>2</span> Choose your charter</h2>
            <div className={styles.chipRow}>
              {options.map((o) => {
                const openToday = !dayInfo || dayInfo.callToBook || dayInfo.options?.[o.id]?.length > 0;
                return (
                <button
                  key={o.id}
                  type="button"
                  disabled={!openToday}
                  className={`${styles.chip} ${o.id === option?.id ? styles.chipSelected : ''}`}
                  onClick={() => {
                    setOptionId(o.id); setTime(null); invalidateCheckout();
                    gaEvent('select_item', {
                      item_list_name: 'charter_length',
                      items: [{ item_id: tour.slug, item_name: tour.name, item_variant: o.label, price: usd(o.displayCents) }],
                    });
                  }}
                >
                  {o.label}
                  <span className={styles.chipPrice}>{openToday ? formatUsd(o.displayCents) : 'Full this day'}</span>
                </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Step 3 — time */}
        {date && option && (
          <section>
            <h2 className={styles.stepTitle}>
              <span className={styles.stepNumber}>{options.length > 1 ? 3 : 2}</span> Choose a start time: {prettyDate(date)}
            </h2>
            {callToBookOnly || (dayInfo && times.length === 0) ? (
              <div className={styles.callToBook}>
                {dayInfo?.callToBook
                  ? tour.minNoticeHours >= 8760
                    ? <>Custom adventures are planned together. Call <a href={`tel:${telHref(tour.callToBookPhone)}`}>{tour.callToBookPhone}</a> and we&apos;ll build your perfect day on the water.</>
                    : <>This date is inside our short-notice window. Call <a href={`tel:${telHref(tour.callToBookPhone)}`}>{tour.callToBookPhone}</a> to book it.</>
                  : <>No start times fit this charter length on this date. Try another date or a shorter charter.</>}
              </div>
            ) : (
              <div className={styles.chipRow}>
                {times.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`${styles.chip} ${t === time ? styles.chipSelected : ''}`}
                    onClick={() => {
                      setTime(t); invalidateCheckout();
                      gaEvent('select_time', { item_id: tour.slug, trip_date: date, trip_time: t });
                    }}
                  >
                    {to12h(t)}
                  </button>
                ))}
              </div>
            )}
            <p className={styles.fallbackNote}>
              Don&apos;t see a time that works? Call Captain Garrick at{' '}
              <a href={`tel:${telHref(tour.callToBookPhone)}`}>{tour.callToBookPhone}</a> or{' '}
              <a href={`sms:${telHref(tour.callToBookPhone)}`}>send a text</a>.
            </p>
            {time && (
              <button type="button" className={styles.giftLink} onClick={shareTrip}>
                {linkCopied ? 'Link copied' : 'Copy trip link for your group'}
              </button>
            )}
          </section>
        )}

        {/* Step 4 — party + contact */}
        {date && option && time && (
          <section>
            <h2 className={styles.stepTitle}>
              <span className={styles.stepNumber}>{options.length > 1 ? 4 : 3}</span> Your details
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.9rem' }}>Guests (max {tour.maxParty})</span>
              <div className={styles.stepper}>
                <button type="button" onClick={() => { setParty((p) => Math.max(1, p - 1)); invalidateCheckout(); }} disabled={party <= 1} aria-label="Fewer guests">−</button>
                <span>{party}</span>
                <button type="button" onClick={() => { setParty((p) => Math.min(tour.maxParty, p + 1)); invalidateCheckout(); }} disabled={party >= tour.maxParty} aria-label="More guests">+</button>
              </div>
            </div>
            <div className={styles.fieldGrid}>
              {/* honeypot */}
              <input type="text" name="company" tabIndex={-1} autoComplete="off" value="" onChange={() => {}} style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true" />
              <input
                ref={nameRef}
                className={`${styles.input} ${styles.full} ${triedContinue && !nameValid ? styles.inputInvalid : ''}`}
                placeholder="Full name *" autoComplete="name" aria-invalid={triedContinue && !nameValid}
                value={contact.name} onChange={(e) => { setContact({ ...contact, name: e.target.value }); invalidateCheckout(); }}
              />
              <input
                ref={emailRef}
                className={`${styles.input} ${triedContinue && !emailValid ? styles.inputInvalid : ''}`}
                type="email" placeholder="Email *" autoComplete="email" aria-invalid={triedContinue && !emailValid}
                value={contact.email} onChange={(e) => { setContact({ ...contact, email: e.target.value }); invalidateCheckout(); }}
              />
              <input
                className={styles.input} type="tel" placeholder="Phone" autoComplete="tel"
                value={contact.phone} onChange={(e) => { setContact({ ...contact, phone: e.target.value }); invalidateCheckout(); }}
              />
              {showNotes && (
                <textarea
                  className={`${styles.input} ${styles.full} ${styles.notes}`} rows={3} autoFocus
                  placeholder="Anything we should know? (celebrations, mobility, fishing goals...)"
                  value={contact.notes} onChange={(e) => { setContact({ ...contact, notes: e.target.value }); invalidateCheckout(); }}
                />
              )}
            </div>
            {triedContinue && !contactValid && (
              <p className={styles.fieldError} role="alert">
                {!nameValid && !emailValid
                  ? 'Add your name and email to continue.'
                  : !nameValid
                    ? 'Add your full name to continue.'
                    : contact.email.trim()
                      ? 'Check your email address. Your confirmation goes there.'
                      : 'Add your email to continue.'}
              </p>
            )}

            <div className={styles.linkRow}>
              {!showNotes && (
                <button type="button" className={styles.giftLink} onClick={() => setShowNotes(true)}>
                  Add a note
                </button>
              )}
              {!showGift && !gift && (
                <button type="button" className={styles.giftLink} onClick={() => setShowGift(true)}>
                  Have a gift card?
                </button>
              )}
            </div>
            <div className={styles.giftArea}>
              {showGift && !gift && (
                <div>
                  <div className={styles.giftRow}>
                    <input
                      className={styles.input} placeholder="SBBC-XXXX-XXXX"
                      value={giftInput} onChange={(e) => setGiftInput(e.target.value)}
                      style={{ maxWidth: '15rem', textTransform: 'uppercase' }}
                    />
                    <button type="button" className="btn btn--outline-dark" onClick={applyGiftCard} disabled={!giftInput.trim()}>
                      Apply
                    </button>
                  </div>
                  {giftError && <p style={{ color: '#96281b', fontSize: '0.85rem', marginTop: '0.5rem' }}>{giftError}</p>}
                </div>
              )}
              {gift && (
                <div className={styles.giftApplied}>
                  <span>Gift card applied: −{formatUsd(giftApplied)}</span>
                  <button type="button" className={styles.giftLink} onClick={() => { setGift(null); setGiftInput(''); invalidateCheckout(); }}>
                    Remove
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Step 5 — payment */}
        {slotChosen && (
          <section>
            <h2 className={styles.stepTitle}>
              <span className={styles.stepNumber}>{options.length > 1 ? 5 : 4}</span> Payment
            </h2>
            {error && <div className={styles.error} style={{ marginBottom: '1rem' }}>{error}</div>}

            {!stripeReady && dueCents > 0 ? (
              <div className={styles.callToBook}>
                Online payment is being set up. Call{' '}
                <a href={`tel:${telHref(tour.callToBookPhone)}`}>{tour.callToBookPhone}</a> to book this trip.
              </div>
            ) : !checkout ? (
              <button
                type="button"
                className={`btn btn--primary btn--large ${styles.fullButton}`}
                onClick={continueToPayment}
                disabled={submitting}
              >
                {submitting
                  ? 'One moment…'
                  : dueCents === 0
                    ? 'Confirm booking (covered by gift card)'
                    : `Continue to payment: ${formatUsd(dueCents)}`}
              </button>
            ) : (
              <Elements
                stripe={getStripePromise()}
                options={{ clientSecret: checkout.clientSecret, appearance: APPEARANCE, fonts: FONTS }}
              >
                <PaymentStep
                  checkout={checkout}
                  onError={setError}
                  onExpired={() => {
                    // Back to the Continue button; the next hold replaces this one.
                    invalidateCheckout();
                    setError('Your hold on this time ended. Continue to payment again to hold it.');
                  }}
                  gaItem={gaItem}
                  party={party}
                  phone={tour.callToBookPhone}
                />
              </Elements>
            )}
          </section>
        )}
      </div>

      {/* Summary sidebar */}
      <aside className={styles.summary}>
        {tour.imageUrl && <img src={tour.imageUrl} alt="" className={styles.summaryImage} />}
        <h3 className={styles.summaryTitle}>{tour.name}</h3>
        <div className={styles.summaryRow}><span>Date</span><strong>{date ? prettyDate(date) : '—'}</strong></div>
        <div className={styles.summaryRow}><span>Time</span><strong>{time ? to12h(time) : '—'}</strong></div>
        <div className={styles.summaryRow}><span>Guests</span><strong>{party}</strong></div>
        <div className={styles.summaryRow}><span>Meeting point</span><strong style={{ maxWidth: '14rem' }}>{tour.meetingPoint}</strong></div>
        {/* The 6% fee stays inside the advertised price (CA SB 478) — this only
            itemizes what that price is made of. Base + fee = the same total. */}
        {option && (
          <>
            <div className={styles.summaryRow}>
              <span>{option.label}</span><strong>{formatUsd(option.baseCents)}</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>Booking fee</span><strong>{formatUsd(feeCents)}</strong>
            </div>
          </>
        )}
        {/* Subtotal only earns its place when something is added or deducted
            below it; otherwise it just repeats the total. */}
        {option && (taxCents > 0 || gift) && (
          <div className={styles.summaryRow}><span>Subtotal</span><strong>{formatUsd(subtotalCents)}</strong></div>
        )}
        {taxCents > 0 && (
          <div className={styles.summaryRow}><span>Taxes</span><strong>{formatUsd(taxCents)}</strong></div>
        )}
        {gift && (
          <div className={styles.summaryRow}><span>Gift card</span><strong>−{formatUsd(giftApplied)}</strong></div>
        )}
        <div className={styles.summaryTotal}>
          <span>Total</span>
          <strong>{option ? formatUsd(dueCents) : '—'}</strong>
        </div>
        {option && party > 1 && dueCents > 0 && (
          <div className={styles.summaryPerPerson}>
            {formatUsd(perPersonCents(dueCents, party))} a person for {party} guests
          </div>
        )}
        <div className={styles.summaryFee}>
          {option
            ? 'The total above is the full amount due. Nothing further is added at checkout.'
            : 'Prices include all booking fees.'}
        </div>
        {tour.policyText && <p className={styles.policy}>{tour.policyText}</p>}
      </aside>
    </div>
  );
}

// Seconds left on the hold, ticking once a second. Trusts the server's expiry
// but never shows more than the advertised hold length, so a skewed browser
// clock cannot promise time the server will not honor.
function useHoldCountdown(checkout) {
  const [deadline] = useState(() => {
    const full = checkout.holdMinutes * 60000;
    const fromServer = checkout.expiresAt ? new Date(checkout.expiresAt).getTime() - Date.now() : full;
    return Date.now() + Math.max(0, Math.min(fromServer, full));
  });
  const [secondsLeft, setSecondsLeft] = useState(() => Math.ceil((deadline - Date.now()) / 1000));
  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(id);
  }, [deadline]);
  return secondsLeft;
}

function PaymentStep({ checkout, onError, onExpired, gaItem, party, phone }) {
  const stripe = useStripe();
  const elements = useElements();
  const [paying, setPaying] = useState(false);
  const secondsLeft = useHoldCountdown(checkout);
  const lowTime = secondsLeft <= 120;

  useEffect(() => {
    // Let a payment already in flight finish; Stripe's webhook re-confirms an
    // expired hold if the slot is still free.
    if (secondsLeft === 0 && !paying) onExpired();
  }, [secondsLeft, paying, onExpired]);

  const returnUrl = useMemo(
    // `from=checkout` tells PurchaseTracker this visit is the end of a checkout,
    // not a revisit from the confirmation email. Stripe appends its own params.
    () => `${window.location.origin}/book/confirmation/${checkout.token}?from=checkout`,
    [checkout.token]
  );

  // expressEvent is set when Apple Pay, Google Pay or Link started the payment.
  async function confirm(expressEvent) {
    if (!stripe || !elements) return;
    setPaying(true);
    onError('');
    gaEvent('add_payment_info', {
      currency: 'USD',
      value: usd(checkout.amountCents),
      items: gaItem ? [{ ...gaItem, quantity: party }] : undefined,
    });
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
    });
    // Only reached on immediate failure (declined card etc.) — success redirects.
    if (error) {
      // Worth measuring: a spike here means cards are being declined, not that
      // people changed their minds.
      gaEvent('payment_failed', {
        currency: 'USD',
        value: usd(checkout.amountCents),
        error_code: error.decline_code || error.code || error.type,
      });
      onError(paymentErrorMessage(error, phone));
      // Without this the wallet sheet keeps spinning until it times out.
      expressEvent?.paymentFailed({ reason: 'fail' });
    }
    setPaying(false);
  }

  return (
    <div className={styles.payBox}>
      <p className={`${styles.holdTimer} ${lowTime ? styles.holdTimerLow : ''}`} role="timer" aria-live="polite">
        This time slot expires in{' '}
        <strong>{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</strong>
      </p>
      <ExpressCheckoutElement onConfirm={confirm} options={{ buttonHeight: 48 }} />
      <PaymentElement options={{ layout: 'tabs' }} />
      <button
        type="button"
        className={`btn btn--primary btn--large ${styles.fullButton}`}
        onClick={() => confirm()}
        disabled={!stripe || paying}
      >
        {paying ? <><span className={styles.spinner} />Processing…</> : `Pay ${formatUsd(checkout.amountCents)}`}
      </button>
      <p className={styles.holdNote}>
        Payments are processed securely by Stripe.
      </p>
    </div>
  );
}

function Calendar({ month, days, loading, selected, optionId, onMonth, onSelect }) {
  const [y, m] = month.split('-').map(Number);
  const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const numDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const isCurrentMonth = month === currentMonthPt();

  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= numDays; d++) cells.push(d);

  return (
    <div>
      <div className={styles.calHeader}>
        <button type="button" className={styles.calNav} onClick={() => onMonth(addMonths(month, -1))} disabled={isCurrentMonth} aria-label="Previous month">‹</button>
        <span className={styles.calMonth}>{monthLabel(month)}</span>
        <button type="button" className={styles.calNav} onClick={() => onMonth(addMonths(month, 1))} aria-label="Next month">›</button>
      </div>
      <div className={styles.calGrid}>
        {DOW.map((d) => <div key={d} className={styles.calDow}>{d}</div>)}
        {cells.map((d, i) => {
          if (d === null) return <div key={`x${i}`} />;
          const dateStr = `${month}-${String(d).padStart(2, '0')}`;
          const info = days?.[dateStr];
          const hasSlots = info && Object.values(info.options || {}).some((arr) => arr.length > 0);
          const callOnly = info && !hasSlots && info.callToBook;
          const cls = [
            styles.calDay,
            hasSlots ? styles.calDayAvailable : '',
            callOnly ? styles.calDayCall : '',
            dateStr === selected ? styles.calDaySelected : '',
          ].join(' ');
          return (
            <button
              key={dateStr}
              type="button"
              className={cls}
              disabled={!info}
              onClick={() => onSelect(dateStr)}
              aria-label={dateStr}
            >
              {d}
            </button>
          );
        })}
      </div>
      <div className={styles.calLegend} aria-hidden="true">
        <span><i className={styles.swatchOpen} /> Open</span>
        <span><i className={styles.swatchCall} /> Call to book</span>
        <span><i /> Unavailable</span>
      </div>
      {loading && <p className={styles.calNote}>Checking availability…</p>}
      {!loading && days && Object.keys(days).length === 0 && (
        <p className={styles.calNote}>No dates available this month.</p>
      )}
    </div>
  );
}
