"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight, Instagram, MessageCircle, Phone } from "lucide-react";
import { buildWhatsAppLink, REVCO_BRAND } from "@/lib/constants";
import { RevcoMonogram } from "./RevcoLogo";

gsap.registerPlugin(ScrollTrigger);

const STANDARD_PILLARS = [
  {
    number: "01",
    title: "TRANSPARENCY",
    summary: "Clear information and honest communication.",
    detail:
      "Every conversation with REVCO begins with clarity — direct representation, straightforward machine specifications, and zero marketplace ambiguity.",
  },
  {
    number: "02",
    title: "CONFIDENCE",
    summary: "A focus on professionally inspected motorcycles.",
    detail:
      "Our platform is built around careful evaluation so performance motorcycle enthusiasts can transact with calm assurance and lasting peace of mind.",
  },
  {
    number: "03",
    title: "EXCLUSIVITY",
    summary: "A curated approach to premium superbikes.",
    detail:
      "We do not operate as an open classifieds board. Every machine considered for REVCO is selectively reviewed by our team for discerning riders.",
  },
];

export function HomeStorySections() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const root = rootRef.current;
      if (!root) return;

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.95,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-line-draw]").forEach((el) => {
        gsap.fromTo(
          el,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1.05,
            ease: "power3.inOut",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-parallax-img]").forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -5, scale: 1.06, force3D: true },
          {
            yPercent: 5,
            scale: 1.0,
            ease: "none",
            force3D: true,
            scrollTrigger: {
              trigger: el.parentElement || el,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.65,
            },
          }
        );
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <div ref={rootRef} className="bg-[#18181A] text-white">
      {/* ================================================================= */}
      {/* SECTION A — THE REVCO PHILOSOPHY (Signature Metallic Grey Card)   */}
      {/* ================================================================= */}
      <section
        id="philosophy"
        className="revco-card-metal relative overflow-hidden border-t border-[#A5A5A5]/60 py-28 text-[#0A0A0A] lg:py-40"
      >
        <div className="pointer-events-none absolute right-8 top-8 h-[3px] w-28 bg-[#D7192D] lg:right-14 lg:w-40" />
        <div className="pointer-events-none absolute bottom-8 left-8 h-[3px] w-28 bg-[#D7192D] lg:left-14 lg:w-40" />

        <div className="relative z-10 mx-auto max-w-[1440px] px-6 lg:px-12">
          <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
            <div data-reveal className="lg:col-span-6 xl:col-span-7">
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-8 bg-[#D7192D]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#242424]">
                  THE REVCO PHILOSOPHY
                </span>
              </div>

              <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.06] tracking-tight text-[#0A0A0A] sm:text-5xl lg:text-6xl">
                MORE THAN A MOTORCYCLE.
                <br />
                <span className="text-[#242424]/80">A STATEMENT OF PERFORMANCE.</span>
              </h2>
            </div>

            <div data-reveal className="lg:col-span-6 xl:col-span-5">
              <p className="text-base font-medium leading-[1.7] text-[#0A0A0A] sm:text-[17px]">
                Connecting performance motorcycle buyers and sellers through our platform,
                featuring professionally inspected machines backed by reliability, transparency and
                confidence.
              </p>
              <p className="mt-6 text-[15px] leading-[1.75] text-[#242424]">
                Superbikes represent engineering obsession at its highest level. REVCO exists to
                match that calibre with an equally refined, discreet, and trustworthy brokerage
                experience for collectors and riders alike.
              </p>

              <div className="mt-9 flex items-center justify-between border-t border-[#0A0A0A]/20 pt-6">
                <RevcoMonogram variant="dark" className="h-6 w-auto" />
                <Link
                  href="/about"
                  className="group inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-[#0A0A0A] transition-colors hover:text-[#D7192D]"
                >
                  <span>Read Our Philosophy</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION B — TRUST & BRAND STORY (Editorial Deep Graphite Band)    */}
      {/* ================================================================= */}
      <section
        id="trust"
        className="relative overflow-hidden border-t border-[#A5A5A5]/25 bg-[#121215] py-28 text-white lg:py-36"
      >
        <div className="pointer-events-none absolute right-8 top-0 h-[2px] w-24 bg-[#D7192D] lg:right-14 lg:w-32" />

        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div data-reveal className="lg:col-span-6">
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-8 bg-[#D7192D]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#A5A5A5]">
                  Trust &amp; Provenance
                </span>
              </div>

              <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[54px]">
                MORE THAN A SALE.
                <br />
                <span className="text-[#A5A5A5]">A HANDOVER BUILT ON TRUST.</span>
              </h2>
            </div>

            <div data-reveal className="lg:col-span-6">
              <blockquote className="border-l-2 border-[#D7192D] bg-[#1C1C20]/85 px-7 py-8 sm:px-9 sm:py-10">
                <p className="font-display text-lg font-normal leading-[1.7] text-[#F0F0F2] sm:text-xl">
                  &ldquo;A superbike is never just another used vehicle. It deserves a careful
                  inspection, an honest account of its condition and a next owner who values it.
                  REVCO exists to make that handover simple and trustworthy for riders on both
                  sides.&rdquo;
                </p>
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION B — THE REVCO STANDARD (Deep Graphite #242424)            */}
      {/* ================================================================= */}
      <section className="revco-graphite-surface relative border-t border-[#A5A5A5]/25 py-28 text-white lg:py-36">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <div data-reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-8 bg-[#D7192D]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#A5A5A5]">
                  Three Pillars
                </span>
              </div>
              <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">
                THE REVCO STANDARD.
              </h2>
            </div>

            <p className="max-w-md text-sm leading-relaxed text-[#D2D2D5]">
              Every interaction on our platform is anchored by three uncompromising principles.
            </p>
          </div>

          <div
            data-line-draw
            className="mt-14 h-[1px] w-full origin-left bg-gradient-to-r from-[#D7192D] via-[#A5A5A5]/60 to-transparent"
          />

          <div className="grid divide-y divide-[#A5A5A5]/20 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {STANDARD_PILLARS.map((pillar) => (
              <div
                key={pillar.number}
                data-reveal
                className="group py-12 lg:px-10 lg:first:pl-0 lg:last:pr-0"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold tracking-[0.28em] text-[#D7192D]">
                    {pillar.number}
                  </span>
                  <span className="h-[1px] w-10 bg-[#A5A5A5]/40 transition-all duration-500 group-hover:w-16 group-hover:bg-[#D7192D]" />
                </div>

                <h3 className="mt-8 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  {pillar.title}
                </h3>

                <p className="mt-3 text-sm font-medium text-[#E6E6E8]">{pillar.summary}</p>
                <p className="mt-4 text-sm leading-relaxed text-[#A5A5A5]">{pillar.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION C — SELL YOUR SUPERBIKE (Brushed Metallic Grey Band)      */}
      {/* ================================================================= */}
      <section className="revco-metallic-band relative overflow-hidden border-t border-[#A5A5A5]/50 py-28 text-[#0A0A0A] lg:py-40">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div data-reveal className="lg:col-span-6">
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-8 bg-[#D7192D]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#242424]">
                  Private Representation
                </span>
              </div>

              <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.06] tracking-tight text-[#0A0A0A] sm:text-5xl lg:text-6xl">
                YOUR MACHINE DESERVES THE RIGHT AUDIENCE.
              </h2>

              <p className="mt-6 max-w-lg text-base leading-relaxed text-[#242424]">
                Connect with serious superbike buyers through REVCO. Submit your motorcycle
                privately for direct review by our team — without public classifieds noise.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link
                  href="/sell"
                  className="group inline-flex items-center gap-3 bg-[#0A0A0A] px-8 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-white transition-colors duration-300 hover:bg-[#D7192D]"
                >
                  <span>Sell Your Bike</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            <div data-reveal className="lg:col-span-6">
              <div className="relative overflow-hidden border border-[#242424]/40 bg-[#18181A] p-2 shadow-[0_28px_70px_rgba(10,10,10,0.22)]">
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    data-parallax-img
                    src="/images/editorial-inspection.jpg"
                    alt="Precision superbike craftsmanship and braking hardware"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="pointer-events-none absolute bottom-0 left-0 h-[3px] w-24 bg-[#D7192D]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION D — COMING SOON (Deep Graphite & Pure Black)              */}
      {/* ================================================================= */}
      <section className="relative overflow-hidden border-t border-[#A5A5A5]/25 bg-[#18181A] py-32 text-white lg:py-44">
        <div className="absolute inset-0">
          <img
            data-parallax-img
            src="/images/bike-hayabusa-1.jpg"
            alt="Upcoming REVCO superbike collection"
            loading="lazy"
            className="h-full w-full object-cover object-[72%_center] opacity-40 contrast-115"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#18181A]/95 via-[#242424]/78 to-[#18181A]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#18181A] via-transparent to-[#18181A]/75" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-6 lg:px-12">
          <div data-reveal className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 bg-[#D7192D]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#A5A5A5]">
                Inventory — Coming Soon
              </span>
            </div>

            <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
              THE COLLECTION IS TAKING SHAPE.
            </h2>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-[#D2D2D5]">
              An exceptional collection of performance motorcycles is coming soon.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/inventory"
                className="group inline-flex items-center gap-3 border border-[#A5A5A5]/55 bg-[#242424]/80 px-8 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-white backdrop-blur-md transition-colors duration-300 hover:border-white hover:bg-white hover:text-[#0A0A0A]"
              >
                <span>View Launch Status</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION E — FINAL BRAND STATEMENT (Signature Metallic Card)       */}
      {/* ================================================================= */}
      <section className="revco-card-metal relative overflow-hidden border-t border-[#A5A5A5]/50 py-28 text-[#0A0A0A] lg:py-36">
        <div className="pointer-events-none absolute right-8 top-8 h-[3px] w-28 bg-[#D7192D] lg:right-14 lg:w-40" />
        <div className="pointer-events-none absolute bottom-8 left-8 h-[3px] w-28 bg-[#D7192D] lg:left-14 lg:w-40" />

        <div className="mx-auto max-w-5xl px-6 text-center lg:px-12">
          <div data-reveal>
            <span className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#242424]">
              Private Concierge
            </span>

            <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#0A0A0A] sm:text-6xl">
              THE ART OF PERFORMANCE.
              <br />
              THE CONFIDENCE OF REVCO.
            </h2>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/contact"
                className="group inline-flex items-center gap-3 bg-[#0A0A0A] px-9 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-white transition-colors duration-300 hover:bg-[#D7192D]"
              >
                <span>Contact REVCO</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>

              <a
                href={buildWhatsAppLink(
                  "Hello REVCO team, I would like to connect ahead of the upcoming superbike collection launch."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 border border-[#0A0A0A] bg-white/65 px-8 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] backdrop-blur-sm transition-colors hover:bg-[#0A0A0A] hover:text-white"
              >
                <MessageCircle className="h-4 w-4 text-[#D7192D]" />
                <span>WhatsApp Concierge</span>
              </a>
            </div>

            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-mono text-xs tracking-[0.18em] text-[#242424]">
              {REVCO_BRAND.phones.map((p) => (
                <a
                  key={p.tel}
                  href={`tel:${p.tel}`}
                  className="inline-flex items-center gap-2 transition-colors hover:text-[#D7192D]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#D7192D]" />
                  <span>{p.display}</span>
                </a>
              ))}
              <a
                href={REVCO_BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-[#D7192D]"
              >
                <Instagram className="h-3.5 w-3.5" />
                <span>{REVCO_BRAND.instagramHandle}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
