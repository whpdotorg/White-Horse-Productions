import React, {useState} from 'react';
import {AlertCircle, FileText, Mail, MapPin, Phone, Send} from 'lucide-react';
import {COMPANY_INFO} from '../data/productions.ts';
import type {EmailConfirmation} from '../types.ts';
import {EmailConfirmationCard} from './EmailConfirmationCard.tsx';

const INQUIRY_TYPES = [
  'Corporate Events & Conferences',
  'International MICE & Offsites',
  'Product Launches & Brand Activations',
  'Concerts, Festivals & Artist Management',
  'Weddings & Luxury Celebrations',
  'Corporate Gifting & Custom Hampers',
];

export const ContactView: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [inquiryType, setInquiryType] = useState(INQUIRY_TYPES[0]);
  const [eventDate, setEventDate] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<EmailConfirmation | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setErrorMsg('Please complete your name, email address, and project message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name,
          email,
          company,
          inquiryType,
          eventDate,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to send your inquiry.');
        return;
      }

      setConfirmation(data.emailConfirmation);
      setName('');
      setEmail('');
      setCompany('');
      setEventDate('');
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
        <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
          Bengaluru Headquarters &nbsp;·&nbsp; Global MICE Desk
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
          Connect With White Horse Productions
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#A3B1C6]">
          Reach our Cunningham Road studio directly for corporate summits, international MICE,
          brand launches, concerts, or luxury celebrations. Every inquiry issues an instant
          automated confirmation email.
        </p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        {/* Left: Bengaluru Office & Direct Brochure Details */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Studio Address &amp; Direct Line
            </h2>
            <p className="mt-2 text-xs text-[#A3B1C6]">
              Serving Bengaluru, pan-India destinations, and international MICE locations.
            </p>

            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div>
                  <p className="text-sm font-medium text-[#F4F6FA]">Bangalore Office</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#A3B1C6]">
                    {COMPANY_INFO.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-[#1b2844] pt-4">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div>
                  <p className="text-sm font-medium text-[#F4F6FA]">Phone</p>
                  <p className="mt-1 font-mono text-xs text-[#CBD5E1] tabular-nums">
                    {COMPANY_INFO.phone}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-[#1b2844] pt-4">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <div>
                  <p className="text-sm font-medium text-[#F4F6FA]">Email</p>
                  <p className="mt-1 text-xs text-[#CBD5E1]">{COMPANY_INFO.email}</p>
                </div>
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

        {/* Right: Contact Form + Automated Confirmation Receipt */}
        <div className="lg:col-span-7">
          {confirmation ? (
            <div className="space-y-6">
              <EmailConfirmationCard
                confirmation={confirmation}
                title="Automated Inquiry Confirmation Sent"
              />
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="inline-flex min-h-[42px] items-center rounded-lg border border-[#243456] bg-[#0b1120] px-5 py-2.5 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-8"
            >
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Direct Studio Inquiry
              </h2>
              <p className="mt-1 text-xs text-[#A3B1C6]">
                Share your scope below to receive an automated confirmation receipt and dossier
                schedule.
              </p>

              <div className="mt-6 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Anish Thomos"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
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

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-company"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Company or Organization
                    </label>
                    <input
                      id="contact-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Surya Priya Constructions"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-type"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Inquiry Category
                    </label>
                    <select
                      id="contact-type"
                      value={inquiryType}
                      onChange={(e) => setInquiryType(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {INQUIRY_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-date"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Target Month or Destination
                  </label>
                  <input
                    id="contact-date"
                    type="text"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    placeholder="e.g., February 2027 · Bengaluru or Singapore"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Project Details *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your event vision, guest scale, preferred destination, or stage & logistics requirements..."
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
                    {submitting ? 'Sending Inquiry...' : 'Send Studio Inquiry'}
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
