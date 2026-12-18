import React, {useState} from 'react';
import {Quote, Star} from 'lucide-react';
import {TESTIMONIALS} from '../data/productions.ts';

interface TestimonialsSectionProps {
  compact?: boolean;
}

export const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({compact = false}) => {
  const [activeId, setActiveId] = useState<string>(TESTIMONIALS[0].id);

  return (
    <section aria-labelledby="testimonials-heading" className="relative py-20 lg:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-12 mx-auto h-72 max-w-4xl rounded-full bg-[#1e3a8a]/15 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
              Client Testimonials
            </p>
            <h2
              id="testimonials-heading"
              className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]"
            >
              Glowing Endorsements From Leadership Partners
            </h2>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#A3B1C6]">
            <span className="inline-flex items-center gap-1 text-[#E7C65A]">
              <Star className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37]" />
              <span className="font-mono font-medium tabular-nums">5.0 / 5.0</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Stellar Innovations &amp; Surya Priya Constructions</span>
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {(compact ? TESTIMONIALS.slice(0, 4) : TESTIMONIALS).map((item) => {
            const isSelected = activeId === item.id;
            return (
              <article
                key={item.id}
                onMouseEnter={() => setActiveId(item.id)}
                onClick={() => setActiveId(item.id)}
                className={`testimonial-glow cursor-pointer rounded-xl p-7 sm:p-8 ${
                  isSelected ? 'border-[#D4AF37]/45' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <Quote className="h-6 w-6 text-[#D4AF37]/70" strokeWidth={1.35} />
                  <div className="flex items-center gap-2 text-xs text-[#A3B1C6]">
                    <span className="font-mono font-medium text-[#E7C65A] tabular-nums">
                      {item.rating}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#CBD5E1]">{item.outcomeMetric}</span>
                  </div>
                </div>

                <blockquote className="mt-5 text-[15px] leading-relaxed text-[#E2E8F0]">
                  “{item.quote}”
                </blockquote>

                <div className="mt-7 flex flex-wrap items-end justify-between gap-4 border-t border-[#1d2b48]/80 pt-5">
                  <div>
                    <p className="font-display text-xl font-semibold text-[#F4F6FA]">
                      {item.author}
                    </p>
                    <p className="mt-0.5 text-xs text-[#A3B1C6]">
                      {item.role} &nbsp;·&nbsp; {item.organization}
                    </p>
                  </div>
                  <p className="text-xs text-[#D4AF37]">{item.eventTitle}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
