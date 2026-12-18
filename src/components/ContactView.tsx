import React, {useEffect, useState} from 'react';
import {
  AlertCircle,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import {COMPANY_INFO} from '../data/productions.ts';
import type {ContactPrefill, EmailConfirmation} from '../types.ts';
import {EmailConfirmationCard} from './EmailConfirmationCard.tsx';

interface ContactViewProps {
  prefill?: ContactPrefill | null;
  onClearPrefill?: () => void;
}

const EVENT_TYPE_OPTIONS = [
  'Government & Institutional Events',
  'Corporate Events & Conferences',
  'International MICE & Offsites',
  'Stage, LED & Audio-Visual Production',
  'Brand Launches & Activations',
  'Award Ceremonies & Gala Nights',
  'Concerts & Live Entertainment Shows',
  'Cultural & Heritage Programs',
  'Corporate Gifting & Custom Hampers',
];

export const ContactView: React.FC<ContactViewProps> = ({prefill, onClearPrefill}) => {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [inquiryType, setInquiryType] = useState(EVENT_TYPE_OPTIONS[0]);
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [audienceSize, setAudienceSize] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<EmailConfirmation | null>(null);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.inquiryType) {
      const match = EVENT_TYPE_OPTIONS.find(
        (opt) =>
          opt.toLowerCase() === prefill.inquiryType!.toLowerCase() ||
          opt.toLowerCase().includes(prefill.inquiryType!.toLowerCase()),
      );
      setInquiryType(match || prefill.inquiryType);
    }
    if (prefill.eventLocation) setEventLocation(prefill.eventLocation);
    if (prefill.message) setMessage(prefill.message);
    onClearPrefill?.();
  }, [prefill, onClearPrefill]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setErrorMsg('Please complete your name, email address, and project requirements.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: name.trim(),
          company: company.trim(),
          phone: phone.trim(),
          email: email.trim(),
          inquiryType,
          eventDate: eventDate.trim(),
          eventLocation: eventLocation.trim(),
          audienceSize: audienceSize.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to send your enquiry.');
        return;
      }

      setConfirmation(data.emailConfirmation);
      setName('');
      setCompany('');
      setPhone('');
      setEmail('');
      setEventDate('');
      setEventLocation('');
      setAudienceSize('');
      setMessage('');
    } catch {
      setErrorMsg('Network error while contacting the studio desk. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-transition-enter mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
      <div className="max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
          Bengaluru Headquarters &nbsp;·&nbsp; Direct Studio Desk
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
          Contact White Horse Productions
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#A3B1C6]">
          Reach our Cunningham Road production desk for government summits, corporate conferences,
          international MICE programs, brand launches, or live productions. Every enquiry issues
          an automated email confirmation receipt.
        </p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        {/* Left: Bengaluru Office, Direct Phone/Email/WhatsApp & Brochure */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Studio Address &amp; Direct Contacts
            </h2>
            <p className="mt-2 text-xs text-[#A3B1C6]">
              Executing productions in Bengaluru, across India, and across international MICE
              destinations.
            </p>

            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div>
                  <p className="text-sm font-medium text-[#F4F6FA]">Bengaluru Studio</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#A3B1C6]">
                    {COMPANY_INFO.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-[#1b2844] pt-4">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div>
                  <p className="text-sm font-medium text-[#F4F6FA]">Phone</p>
                  <a
                    href="tel:+919343111115"
                    className="mt-1 inline-block font-mono text-xs text-[#E7C65A] hover:underline tabular-nums"
                  >
                    {COMPANY_INFO.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-[#1b2844] pt-4">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div>
                  <p className="text-sm font-medium text-[#F4F6FA]">Email</p>
                  <a
                    href={`mailto:${COMPANY_INFO.email}`}
                    className="mt-1 inline-block text-xs text-[#CBD5E1] hover:text-[#E7C65A]"
                  >
                    {COMPANY_INFO.email}
                  </a>
                </div>
              </div>

              <div className="border-t border-[#1b2844] pt-5">
                <a
                  href="https://wa.me/919343111115"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-4 text-xs font-semibold text-emerald-300 transition-colors hover:border-emerald-400 hover:text-emerald-200"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp ({COMPANY_INFO.phone})
                </a>
              </div>
            </div>

            <div className="mt-6 border-t border-[#1b2844] pt-5 text-xs text-[#6C7C96]">
              <p className="font-mono tabular-nums">GSTIN: {COMPANY_INFO.gstin}</p>
              <p className="mt-1">State: {COMPANY_INFO.stateCode}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                Official Company Brochure
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              Review our complete 32-page capabilities deck covering MICE execution, transport
              fleets, stage designs, and event portfolio.
            </p>
            <a
              href={COMPANY_INFO.brochurePath}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-2 text-xs font-medium text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/20"
            >
              Open Brochure PDF
            </a>
          </div>
        </div>

        {/* Right: 9-Field Event Enquiry Form + Automated Confirmation Receipt */}
        <div className="lg:col-span-7">
          {confirmation ? (
            <div className="space-y-6">
              <EmailConfirmationCard
                confirmation={confirmation}
                title="Automated Enquiry Confirmation Sent"
              />
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="inline-flex min-h-[42px] items-center rounded-lg border border-[#243456] bg-[#0b1120] px-5 py-2.5 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
              >
                Send Another Enquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-8"
            >
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Event &amp; Production Enquiry Form
              </h2>
              <p className="mt-1 text-xs text-[#A3B1C6]">
                Share your program scope below to receive an automated confirmation receipt from our
                Bengaluru production desk.
              </p>

              <div className="mt-6 space-y-5">
                {/* 1. Name & 2. Organisation */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-company"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Organisation
                    </label>
                    <input
                      id="contact-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Department, company, or institution"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 3. Phone Number & 4. Email */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Phone Number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 font-mono text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@organization.com"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 5. Event Type & 6. Event Date */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-type"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Event Type
                    </label>
                    <select
                      id="contact-type"
                      value={inquiryType}
                      onChange={(e) => setInquiryType(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {EVENT_TYPE_OPTIONS.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                      {!EVENT_TYPE_OPTIONS.includes(inquiryType) && (
                        <option value={inquiryType}>{inquiryType}</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="contact-date"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Event Date
                    </label>
                    <input
                      id="contact-date"
                      type="text"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      placeholder="e.g., 14–16 February 2027 or Q2 2027"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 7. Event Location & 8. Approximate Audience Size */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-location"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Event Location
                    </label>
                    <input
                      id="contact-location"
                      type="text"
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      placeholder="e.g., Bengaluru, New Delhi, Singapore"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-audience"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Approximate Audience Size
                    </label>
                    <input
                      id="contact-audience"
                      type="text"
                      value={audienceSize}
                      onChange={(e) => setAudienceSize(e.target.value)}
                      placeholder="e.g., 450 delegates / 1,500 guests"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 9. Requirements */}
                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Requirements *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your stage, LED, audio-visual, venue sourcing, transport, artist, or corporate gifting requirements..."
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
                  <span className="text-xs text-[#6C7C96]">
                    Automated email confirmation included
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? 'Sending Enquiry...' : 'Submit Event Enquiry'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
