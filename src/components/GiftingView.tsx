import React, {useMemo, useRef, useState} from 'react';
import {AlertCircle, ArrowRight, Check, Download, Gift, Send} from 'lucide-react';
import {GIFTING_COLLECTIONS, GIFTING_PILLARS} from '../data/productions.ts';
import type {EmailConfirmation, GiftingCategory} from '../types.ts';
import {EmailConfirmationCard} from './EmailConfirmationCard.tsx';
import {ResilientImage} from './ResilientImage.tsx';

const CATEGORIES: GiftingCategory[] = [
  'All',
  'Executive Hampers',
  'Eco-Friendly',
  'Festive & VIP',
  'Branded Merchandise',
];

export const GiftingView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<GiftingCategory>('All');
  const [selectedHamper, setSelectedHamper] = useState(GIFTING_COLLECTIONS[0].title);
  const [quantity, setQuantity] = useState('100');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [deliveryWindow, setDeliveryWindow] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<EmailConfirmation | null>(null);

  const formRef = useRef<HTMLDivElement | null>(null);

  const filteredCollections = useMemo(() => {
    return GIFTING_COLLECTIONS.filter(
      (item) => selectedCategory === 'All' || item.category === selectedCategory,
    );
  }, [selectedCategory]);

  const handleRequestQuote = (hamperTitle: string) => {
    setSelectedHamper(hamperTitle);
    setConfirmation(null);
    formRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !email.trim()) {
      setErrorMsg('Please enter your full name and email address to receive your quote confirmation.');
      return;
    }

    setSubmitting(true);
    try {
      const compiledMessage = [
        `Selected Collection: ${selectedHamper}`,
        `Estimated Quantity: ${quantity} boxes/sets`,
        notes.trim() ? `Branding & Packaging Notes: ${notes.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name,
          email,
          company,
          inquiryType: 'Corporate Gifting & Custom Hampers',
          eventDate: deliveryWindow || 'Flexible Delivery Window',
          message: compiledMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to submit gifting quote request.');
        return;
      }

      setConfirmation(data.emailConfirmation);
      setName('');
      setEmail('');
      setCompany('');
      setDeliveryWindow('');
      setNotes('');
    } catch {
      setErrorMsg('Network error while contacting the gifting desk. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-transition-enter mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
            Corporate Gifting &nbsp;·&nbsp; Thoughtful. Premium. Memorable.
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
            Curated Corporate Hampers &amp; Branded Gifting
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#A3B1C6]">
            Corporate gifting is more than an exchange—it is an opportunity to build lasting
            connections. Whether for events, festive celebrations, employee recognition, or VIP
            guests, White Horse Productions curates personalized hampers and eco-friendly
            merchandise with bulk sourcing and timely delivery.
          </p>
        </div>

        <a
          href="/assets/downloads/whp_gifting_testimonials_report_book.pdf"
          download="WHP_Corporate_Gifting_Catalogue.pdf"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-5 py-2.5 text-xs font-medium text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/20 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          Download Gifting Catalogue (PDF)
        </a>
      </div>

      {/* Category Filters */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-y border-[#1b2844] py-4">
        <div
          role="tablist"
          aria-label="Filter corporate gifting collections"
          className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#1b2844] bg-[#0b1120] p-1.5"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
                  active
                    ? 'border border-[#D4AF37]/35 bg-[#162340] text-[#E7C65A]'
                    : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <span className="text-xs text-[#6C7C96]">
          Custom logos, recipient engraving &amp; pan-India hotel room-drop delivery
        </span>
      </div>

      {/* Curated Collections Grid */}
      <div className="mt-10 grid gap-7 md:grid-cols-2">
        {filteredCollections.map((item) => (
          <article
            key={item.id}
            className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-colors hover:border-[#D4AF37]/45"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#060911]">
              <ResilientImage
                src={item.image}
                alt={item.title}
                fallbackTitle={item.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1120]/70 via-transparent to-transparent" />
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
              <div>
                <p className="text-xs text-[#D4AF37]">
                  {item.category} &nbsp;·&nbsp;{' '}
                  <span className="font-mono tabular-nums">MOQ {item.moq}</span>{' '}
                  &nbsp;·&nbsp;{' '}
                  <span className="font-mono tabular-nums">{item.leadTime}</span>
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
                  {item.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A3B1C6]">
                  {item.summary}
                </p>

                <ul className="mt-5 space-y-2 border-t border-[#1b2844] pt-4 text-xs text-[#CBD5E1]">
                  {item.includedItems.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#1b2844]/80 pt-5">
                <p className="max-w-xs text-xs text-[#6C7C96]">{item.customizationOptions}</p>
                <button
                  type="button"
                  onClick={() => handleRequestQuote(item.title)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] whitespace-nowrap shrink-0"
                >
                  Request Hamper Quote
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* 5 Gifting Pillars */}
      <section className="mt-20 border-t border-[#1b2844] pt-16">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
            Turnkey Merchandise &amp; Packaging
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl">
            How We Craft Every Gifting Experience
          </h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {GIFTING_PILLARS.map((pillar) => (
            <div
              key={pillar.number}
              className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6"
            >
              <span className="font-mono text-sm font-medium text-[#D4AF37] tabular-nums">
                {pillar.number}
              </span>
              <h3 className="mt-3 font-display text-xl font-semibold text-[#F4F6FA]">
                {pillar.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bespoke Gifting Quote Form */}
      <section ref={formRef} className="mt-20 scroll-mt-24">
        {confirmation ? (
          <div className="space-y-6">
            <EmailConfirmationCard
              confirmation={confirmation}
              title="Automated Gifting Inquiry Confirmation Sent"
            />
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="inline-flex min-h-[42px] items-center rounded-lg border border-[#243456] bg-[#0b1120] px-5 py-2.5 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
            >
              Request Another Gifting Quote
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmitQuote}
            className="rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#0f182e] via-[#0a1020] to-[#060911] p-7 sm:p-10"
          >
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#E7C65A]">
                  <Gift className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-3xl font-semibold text-[#F4F6FA] [text-wrap:balance]">
                  Request a Custom Gifting Proposal
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
                  Select a collection, specify your quantity, and share logo or packaging notes.
                  Our Bengaluru sourcing desk will send an automated confirmation immediately and
                  follow up with curated hamper mockups and bulk pricing.
                </p>
              </div>

              <div className="space-y-4 lg:col-span-7">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="gifting-collection"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Gifting Collection
                    </label>
                    <select
                      id="gifting-collection"
                      value={selectedHamper}
                      onChange={(e) => setSelectedHamper(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {GIFTING_COLLECTIONS.map((item) => (
                        <option key={item.id} value={item.title}>
                          {item.title}
                        </option>
                      ))}
                      <option value="Custom Bespoke Hamper Concept">
                        Custom Bespoke Hamper Concept
                      </option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="gifting-qty"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Estimated Quantity (Boxes / Sets)
                    </label>
                    <input
                      id="gifting-qty"
                      type="number"
                      min={10}
                      max={20000}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 font-mono text-sm text-[#F4F6FA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="gifting-name"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Your Name *
                    </label>
                    <input
                      id="gifting-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Priya Nair"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gifting-email"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Email Address *
                    </label>
                    <input
                      id="gifting-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="priya@company.in"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="gifting-company"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Organization
                    </label>
                    <input
                      id="gifting-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Company Name"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gifting-window"
                      className="block text-xs font-medium text-[#CBD5E1]"
                    >
                      Target Delivery Window
                    </label>
                    <input
                      id="gifting-window"
                      type="text"
                      value={deliveryWindow}
                      onChange={(e) => setDeliveryWindow(e.target.value)}
                      placeholder="e.g., January 2027 · Bengaluru"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="gifting-notes"
                    className="block text-xs font-medium text-[#CBD5E1]"
                  >
                    Branding, Packaging &amp; Delivery Notes
                  </label>
                  <textarea
                    id="gifting-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Specify logo engraving, eco-friendly preferences, festive ribbons, or multi-city dispatch..."
                    className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3.5 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/30 p-4 text-sm text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? 'Submitting Quote...' : 'Submit Gifting Inquiry'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};
