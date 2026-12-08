"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, Instagram, Mail, MessageCircle, Phone } from "lucide-react";
import { buildWhatsAppLink, REVCO_BRAND } from "@/lib/constants";
import { RevcoMonogram } from "./RevcoLogo";

export function ComingSoonInventory() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const el = containerRef.current;
      if (!el) return;

      gsap.fromTo(
        el.querySelectorAll("[data-cs-stagger]"),
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.1,
          ease: "power3.out",
        }
      );

      gsap.fromTo(
        el.querySelector("[data-cs-bike]"),
        { scale: 1.06, opacity: 0.25 },
        {
          scale: 1.0,
          opacity: 0.55,
          duration: 1.6,
          ease: "power2.out",
        }
      );
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      className="revco-graphite-surface relative flex min-h-[calc(100vh-5rem)] items-center overflow-hidden bg-[#111111] py-24 text-white"
    >
      <div className="absolute inset-0">
        <img
          data-cs-bike
          src="/images/bike-hayabusa-1.jpg"
          alt="REVCO upcoming superbike collection"
          className="h-full w-full object-cover object-[72%_center] opacity-55 contrast-115"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#111111] via-[#1C1C1C]/88 via-[46%] to-[#111111]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-transparent to-[#111111]/70" />
      </div>

      <div className="pointer-events-none absolute right-8 top-10 h-[3px] w-24 bg-[#E31837] lg:right-14 lg:w-32" />
      <div className="pointer-events-none absolute bottom-10 left-8 h-[3px] w-24 bg-[#E31837] lg:left-14 lg:w-32" />

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 lg:px-12">
        <div className="max-w-2xl">
          <div data-cs-stagger className="flex items-center gap-3">
            <span className="h-2 w-2 bg-[#E31837]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#A5A5A5]">
              REVCO Inventory — Coming Soon
            </span>
          </div>

          <h1
            data-cs-stagger
            className="mt-6 font-display text-4xl font-semibold leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-7xl"
          >
            THE NEXT LEVEL OF PERFORMANCE IS COMING.
          </h1>

          <p
            data-cs-stagger
            className="mt-6 max-w-xl text-base leading-relaxed text-[#D2D2D5] sm:text-lg"
          >
            Something extraordinary is on its way. Stay connected with REVCO.
          </p>

          <div data-cs-stagger className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/"
              className="group inline-flex items-center justify-center gap-3 bg-white px-8 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#111111] transition-colors duration-300 hover:bg-[#E31837] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
              <span>Back to Home</span>
            </Link>

            <Link
              href="/contact"
              className="group inline-flex items-center justify-center gap-3 border border-[#A5A5A5]/50 bg-[#1C1C1C]/85 px-7 py-4 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-white backdrop-blur-md transition-colors hover:border-white hover:bg-[#111111]"
            >
              <span>Contact REVCO</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>

            <a
              href={buildWhatsAppLink(
                "Hello REVCO team, please keep me informed when the curated superbike collection launches."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 border border-[#E31837]/60 bg-[#1C1C1C]/75 px-7 py-4 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-white backdrop-blur-md transition-colors hover:border-[#E31837] hover:bg-[#E31837]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp Updates</span>
            </a>
          </div>

          <div
            data-cs-stagger
            className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-[#A5A5A5]/25 pt-8 font-mono text-xs tracking-[0.18em] text-[#A5A5A5]"
          >
            <RevcoMonogram variant="light" className="h-5 w-auto opacity-85" />
            <a
              href={`tel:${REVCO_BRAND.primaryTel}`}
              className="inline-flex items-center gap-2 transition-colors hover:text-white"
            >
              <Phone className="h-3.5 w-3.5 text-[#E31837]" />
              <span>{REVCO_BRAND.primaryPhone}</span>
            </a>
            <a
              href={`mailto:${REVCO_BRAND.email}`}
              className="inline-flex items-center gap-2 transition-colors hover:text-white"
            >
              <Mail className="h-3.5 w-3.5 text-[#E31837]" />
              <span>{REVCO_BRAND.email}</span>
            </a>
            <a
              href={REVCO_BRAND.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 transition-colors hover:text-white"
            >
              <Instagram className="h-3.5 w-3.5" />
              <span>{REVCO_BRAND.instagramHandle}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
