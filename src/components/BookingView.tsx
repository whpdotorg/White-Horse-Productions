import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
} from 'lucide-react';
import {BOOKING_TIERS, type BookingTier} from '../data/productions.ts';
import type {BookingPrefill, BookingRecord, EmailConfirmation} from '../types.ts';
import {EmailConfirmationCard} from './EmailConfirmationCard.tsx';

interface BookingViewProps {
  prefill?: BookingPrefill | null;
  onClearPrefill?: () => void;
}

const BUDGET_TIERS = [
  '₹10L – ₹25L',
  '₹25L – ₹50L',
  '₹50L – ₹1Cr+',
  'International MICE Custom',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export const BookingView: React.FC<BookingViewProps> = ({prefill, onClearPrefill}) => {
  const [activeTab, setActiveTab] = useState<'new' | 'lookup'>('new');

  // Availability state
  const [bookedDates, setBookedDates] = useState<string[]>([]);
  const [timeSlots, setTimeSlots] = useState<string[]>([
    '10:00 IST',
    '11:30 IST',
    '14:30 IST',
    '17:00 IST',
  ]);
  const [loadingAvailability, setLoadingAvailability] = useState(true);

  // Calendar month view starting Dec 2026
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11); // 0-indexed: 11 = December

  // Form fields
  const [eventType, setEventType] = useState(
    prefill?.eventType || 'Corporate Events & MICE',
  );
  const [preferredDate, setPreferredDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('11:30 IST');
  const [guestCount, setGuestCount] = useState<number>(350);
  const [budgetTier, setBudgetTier] = useState('₹25L – ₹50L');
  const [venuePreference, setVenuePreference] = useState(prefill?.venuePreference || '');
  const [clientName, setClientName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [notes, setNotes] = useState(prefill?.notes || '');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [emailConfirmation, setEmailConfirmation] = useState<EmailConfirmation | null>(null);

  // Lookup state
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<BookingRecord | null>(null);

  const fetchAvailability = useCallback(async () => {
    setLoadingAvailability(true);
    try {
      const res = await fetch('/api/availability');
      if (!res.ok) throw new Error('Unable to load calendar availability');
      const data = await res.json();
      setBookedDates(Array.isArray(data.bookedDates) ? data.bookedDates : []);
      if (Array.isArray(data.timeSlots) && data.timeSlots.length > 0) {
        setTimeSlots(data.timeSlots);
      }
    } catch {
      setBookedDates(['2026-12-19', '2026-12-24', '2026-12-25', '2026-12-31']);
    } finally {
      setLoadingAvailability(false);
    }
  }, []);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  useEffect(() => {
    if (prefill) {
      if (prefill.eventType) setEventType(prefill.eventType);
      if (prefill.venuePreference) setVenuePreference(prefill.venuePreference);
      if (prefill.notes) setNotes(prefill.notes);
      onClearPrefill?.();
    }
  }, [prefill, onClearPrefill]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: {day: number | null; iso: string | null}[] = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push({day: null, iso: null});
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({day: d, iso: formatIsoDate(viewYear, viewMonth, d)});
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const todayIso = '2026-12-17';

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    if (next.getFullYear() < 2026 || (next.getFullYear() === 2026 && next.getMonth() < 11)) {
      return;
    }
    if (next.getFullYear() > 2027 || (next.getFullYear() === 2027 && next.getMonth() > 11)) {
      return;
    }
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!preferredDate) {
      setErrorMsg('Please select an available production date from the calendar.');
      return;
    }
    if (!clientName.trim() || !email.trim()) {
      setErrorMsg('Please provide your full name and email address for confirmation.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          clientName,
          email,
          phone,
          organization,
          eventType,
          preferredDate,
          timeSlot,
          guestCount,
          budgetTier,
          venuePreference,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not complete reservation. Please check your details.');
        return;
      }

      setConfirmedBooking(data.booking);
      setEmailConfirmation(data.emailConfirmation);
      await fetchAvailability();
    } catch {
      setErrorMsg('Network error while connecting to the booking desk. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.trim();
    if (!cleaned) {
      setLookupError('Enter a booking reference code (e.g. WHP-2026-8412).');
      return;
    }

    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);

    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || 'Reservation not found.');
        return;
      }
      setLookupResult(data.booking);
    } catch {
      setLookupError('Unable to reach reservation lookup service.');
    } finally {
      setLookupLoading(false);
    }
  };

  const resetBooking = () => {
    setConfirmedBooking(null);
    setEmailConfirmation(null);
    setPreferredDate('');
    setNotes('');
  };

  return (
    <div className="page-transition-enter mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
            Client Booking System
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
            Reserve a Production Date &amp; Consultation
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#A3B1C6]">
            Select your event category, choose a target event date across India or our
            international MICE destinations, and receive an immediate automated email
            confirmation.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Booking modes"
          className="flex items-center gap-1.5 rounded-xl border border-[#1b2844] bg-[#0b1120] p-1.5"
        >
          <button
            role="tab"
            aria-selected={activeTab === 'new'}
            type="button"
            onClick={() => setActiveTab('new')}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'new'
                ? 'border border-[#D4AF37]/35 bg-[#162340] text-[#E7C65A]'
                : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
            }`}
          >
            New Production Hold
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'lookup'}
            type="button"
            onClick={() => setActiveTab('lookup')}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'lookup'
                ? 'border border-[#D4AF37]/35 bg-[#162340] text-[#E7C65A]'
                : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
            }`}
          >
            Lookup Reference
          </button>
        </div>
      </div>

      {activeTab === 'lookup' ? (
        <div className="mt-10 max-w-2xl rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7 sm:p-9">
          <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
            Verify an Existing Reservation
          </h2>
          <p className="mt-2 text-sm text-[#A3B1C6]">
            Enter your White Horse Productions confirmation code (for example,{' '}
            <button
              type="button"
              onClick={() => setLookupCode('WHP-2026-8412')}
              className="font-mono text-xs text-[#E7C65A] underline underline-offset-4"
            >
              WHP-2026-8412
            </button>
            ) to inspect status and production brief details.
          </p>

          <form onSubmit={handleLookup} className="mt-6 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6C7C96]" />
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="WHP-2026-XXXX"
                aria-label="Booking reference code"
                className="min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] pr-4 pl-10 font-mono text-sm text-[#F4F6FA] uppercase placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={lookupLoading}
              className="min-h-[44px] rounded-lg bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {lookupLoading ? 'Checking...' : 'Verify Code'}
            </button>
          </form>

          {lookupError && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/30 p-4 text-sm text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{lookupError}</span>
            </div>
          )}

          {lookupResult && (
            <div className="mt-6 rounded-xl border border-[#D4AF37]/35 bg-[#070b15] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1b2844] pb-4">
                <div>
                  <span className="font-mono text-xs text-[#E7C65A] tabular-nums">
                    {lookupResult.reference}
                  </span>
                  <h3 className="mt-1 font-display text-2xl font-semibold text-[#F4F6FA]">
                    {lookupResult.eventType}
                  </h3>
                </div>
                <span className="text-xs font-medium text-[#E7C65A]">
                  Status: {lookupResult.status}
                </span>
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[#6C7C96]">Client</dt>
                  <dd className="mt-0.5 text-[#F4F6FA]">
                    {lookupResult.clientName} · {lookupResult.organization}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6C7C96]">Target Event Date &amp; Briefing</dt>
                  <dd className="mt-0.5 font-mono text-xs text-[#F4F6FA] tabular-nums">
                    {lookupResult.preferredDate} · {lookupResult.timeSlot}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6C7C96]">Scale &amp; Budget</dt>
                  <dd className="mt-0.5 text-[#F4F6FA] tabular-nums">
                    {lookupResult.guestCount} Guests · {lookupResult.budgetTier}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6C7C96]">Venue / Destination</dt>
                  <dd className="mt-0.5 text-[#F4F6FA]">{lookupResult.venuePreference}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      ) : confirmedBooking && emailConfirmation ? (
        <div className="mt-10 space-y-8">
          <div className="rounded-2xl border border-[#1d2b48] bg-[#0b1120] p-7 sm:p-9">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1b2844] pb-6">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#E7C65A]">
                  <CalendarCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#D4AF37]">
                    Reservation Confirmed
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-semibold text-[#F4F6FA]">
                    {confirmedBooking.eventType} — {confirmedBooking.preferredDate}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={resetBooking}
                className="min-h-[40px] rounded-lg border border-[#243456] bg-[#060911] px-4 py-2 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
              >
                Schedule Another Date
              </button>
            </div>

            <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-[#6C7C96]">Reference Code</dt>
                <dd className="mt-1 font-mono font-medium text-[#E7C65A] tabular-nums">
                  {confirmedBooking.reference}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6C7C96]">Briefing Slot</dt>
                <dd className="mt-1 font-mono text-[#F4F6FA] tabular-nums">
                  {confirmedBooking.timeSlot}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6C7C96]">Estimated Guests</dt>
                <dd className="mt-1 font-mono text-[#F4F6FA] tabular-nums">
                  {confirmedBooking.guestCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6C7C96]">Allocated Scope</dt>
                <dd className="mt-1 text-[#F4F6FA]">{confirmedBooking.budgetTier}</dd>
              </div>
            </dl>
          </div>

          <EmailConfirmationCard
            confirmation={emailConfirmation}
            title="Automated Booking Confirmation Email Sent"
          />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Left Column: Tier Selection & Live Availability Calendar */}
          <div className="space-y-8 lg:col-span-6">
            {/* Step 1: Production Tier */}
            <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                  01. Select Event Category
                </h2>
                <span className="text-xs text-[#6C7C96]">Turnkey Execution</span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {BOOKING_TIERS.map((tier: BookingTier) => {
                  const selected = eventType === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setEventType(tier.id)}
                      className={`rounded-xl border p-4 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
                        selected
                          ? 'border-[#D4AF37] bg-[#131d36] shadow-[0_0_24px_-12px_rgba(212,175,55,0.45)]'
                          : 'border-[#1d2b48] bg-[#070b15] hover:border-[#2a3f6b]'
                      }`}
                    >
                      <p className="font-display text-xl font-semibold text-[#F4F6FA]">
                        {tier.name}
                      </p>
                      <p className="mt-1 font-mono text-xs text-[#D4AF37] tabular-nums">
                        {tier.guestsRange}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
                        {tier.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Interactive Availability Calendar */}
            <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                    02. Target Event Date
                  </h2>
                  <p className="mt-1 text-xs text-[#A3B1C6]">
                    {loadingAvailability
                      ? 'Syncing live studio dates...'
                      : 'Select an available date to place a booking hold.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d2b48] bg-[#070b15] text-[#A3B1C6] transition-colors hover:border-[#D4AF37]/50 hover:text-[#F4F6FA]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="min-w-[130px] text-center text-xs font-semibold text-[#F4F6FA]">
                    {monthLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d2b48] bg-[#070b15] text-[#A3B1C6] transition-colors hover:border-[#D4AF37]/50 hover:text-[#F4F6FA]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-7 gap-1.5 text-center text-xs text-[#6C7C96]">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="py-1.5 font-medium">
                    {day}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1.5">
                {calendarCells.map((cell, idx) => {
                  if (!cell.day || !cell.iso) {
                    return <div key={`empty-${idx}`} className="h-11" />;
                  }
                  const isPast = cell.iso < todayIso;
                  const isBooked = bookedDates.includes(cell.iso);
                  const isSelected = preferredDate === cell.iso;
                  const disabled = isPast || isBooked;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      disabled={disabled}
                      onClick={() => setPreferredDate(cell.iso!)}
                      title={
                        isBooked
                          ? `${cell.iso} — Reserved`
                          : isPast
                            ? `${cell.iso} — Past`
                            : `Select ${cell.iso}`
                      }
                      className={`relative flex h-11 flex-col items-center justify-center rounded-lg border font-mono text-xs tabular-nums transition-all ${
                        isSelected
                          ? 'border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#060911]'
                          : isBooked
                            ? 'cursor-not-allowed border-[#162038] bg-[#080d19] text-[#475569] line-through'
                            : isPast
                              ? 'cursor-not-allowed border-transparent bg-transparent text-[#334155]'
                              : 'border-[#1d2b48] bg-[#070b15] text-[#E2E8F0] hover:border-[#D4AF37]/60 hover:text-[#E7C65A]'
                      }`}
                    >
                      <span>{cell.day}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1b2844] pt-4 text-xs text-[#A3B1C6]">
                <div className="flex items-center gap-4">
                  <span>Selected: {preferredDate || 'None'}</span>
                  <span aria-hidden="true">·</span>
                  <span>Strikethrough dates are booked</span>
                </div>
              </div>

              {/* Briefing Time Slot */}
              <div className="mt-6">
                <div className="flex items-center gap-2 text-xs font-medium text-[#CBD5E1]">
                  <Clock className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Discovery Consultation Slot (IST)</span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {timeSlots.map((slot) => {
                    const active = timeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTimeSlot(slot)}
                        className={`min-h-[40px] rounded-lg border px-3 py-2 font-mono text-xs tabular-nums transition-colors ${
                          active
                            ? 'border-[#D4AF37] bg-[#162340] text-[#E7C65A]'
                            : 'border-[#1d2b48] bg-[#070b15] text-[#A3B1C6] hover:border-[#2a3f6b] hover:text-[#F4F6FA]'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Client Brief & Confirmation */}
          <div className="lg:col-span-6">
            <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                03. Client Brief &amp; Confirmation
              </h2>
              <p className="mt-1 text-xs text-[#A3B1C6]">
                Your automated email confirmation and reservation code are generated instantly
                upon submission.
              </p>

              <div className="mt-6 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="booking-name"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Full Name *
                    </label>
                    <input
                      id="booking-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Rohan Kulkarni"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="booking-email"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Email Address *
                    </label>
                    <input
                      id="booking-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rohan@company.in"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="booking-org"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Organization / Host
                    </label>
                    <input
                      id="booking-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Stellar Innovations Pvt. Ltd."
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="booking-phone"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Direct Phone
                    </label>
                    <input
                      id="booking-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98450 00000"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="booking-guests"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Estimated Guests ({guestCount})
                    </label>
                    <input
                      id="booking-guests"
                      type="range"
                      min={30}
                      max={5000}
                      step={10}
                      value={guestCount}
                      onChange={(e) => setGuestCount(Number(e.target.value))}
                      className="mt-4 w-full accent-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="booking-budget"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Production Budget Range
                    </label>
                    <select
                      id="booking-budget"
                      value={budgetTier}
                      onChange={(e) => setBudgetTier(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {BUDGET_TIERS.map((tier) => (
                        <option key={tier} value={tier}>
                          {tier}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-venue"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    City, Destination or Venue Preference
                  </label>
                  <input
                    id="booking-venue"
                    type="text"
                    value={venuePreference}
                    onChange={(e) => setVenuePreference(e.target.value)}
                    placeholder="Bengaluru, Singapore, Dubai, Thailand, London, or Heritage Resort"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-notes"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Creative Brief &amp; Logistics Requirements
                  </label>
                  <textarea
                    id="booking-notes"
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Share custom stage design, artist management, ground transport, corporate gifting, or 360° booth requirements..."
                    className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/30 p-4 text-sm text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1b2844] pt-5">
                  <div className="text-xs text-[#A3B1C6]">
                    {preferredDate ? (
                      <span>
                        Holding{' '}
                        <strong className="font-mono text-[#E7C65A] tabular-nums">
                          {preferredDate}
                        </strong>{' '}
                        at <span className="font-mono tabular-nums">{timeSlot}</span>
                      </span>
                    ) : (
                      <span>Select a date on the calendar to proceed</span>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-lg bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {submitting ? 'Confirming Hold...' : 'Confirm Booking Hold'}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </form>
      )}
    </div>
  );
};
