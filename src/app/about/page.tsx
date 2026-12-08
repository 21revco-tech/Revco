import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { REVCO_BRAND } from "@/lib/constants";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RevcoMonogram } from "@/components/RevcoLogo";

export const metadata: Metadata = {
  title: "Our Philosophy",
  description: REVCO_BRAND.statement,
};

const PHILOSOPHY_PILLARS = [
  {
    number: "01",
    title: "TRANSPARENCY",
    body: "Clear information and honest communication form the foundation of every buyer and seller interaction on REVCO.",
  },
  {
    number: "02",
    title: "CONFIDENCE",
    body: "A disciplined focus on professionally inspected motorcycles designed to bring calm assurance to performance acquisitions.",
  },
  {
    number: "03",
    title: "EXCLUSIVITY",
    body: "A curated approach to flagship superbikes — protecting both buyers and sellers from unverified classifieds noise.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#18181A] text-white">
      <Navbar darkHero />

      <main className="pt-20">
        {/* Metallic Grey Business Card Editorial Hero */}
        <section className="revco-card-metal relative border-b border-[#A5A5A5]/50 py-24 text-[#0A0A0A] lg:py-36">
          <div className="pointer-events-none absolute right-8 top-10 h-[3px] w-28 bg-[#D7192D] lg:right-14 lg:w-40" />
          <div className="pointer-events-none absolute bottom-10 left-8 h-[3px] w-28 bg-[#D7192D] lg:left-14 lg:w-40" />

          <div className="mx-auto max-w-5xl px-6 lg:px-12">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-8 bg-[#D7192D]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#242424]">
                Our Philosophy
              </span>
            </div>

            <h1 className="mt-6 font-display text-3xl font-semibold leading-tight tracking-tight text-[#0A0A0A] sm:text-5xl lg:text-[54px]">
              &ldquo;{REVCO_BRAND.statement}&rdquo;
            </h1>

            <div className="mt-10 flex items-center gap-5">
              <RevcoMonogram variant="dark" className="h-7 w-auto" />
              <span className="h-5 w-[1px] bg-[#0A0A0A]/25" />
              <span className="font-mono text-xs uppercase tracking-[0.26em] text-[#242424]">
                {REVCO_BRAND.website}
              </span>
            </div>
          </div>
        </section>

        {/* Deep Graphite Story + Studio Detail */}
        <section className="revco-graphite-surface border-b border-[#A5A5A5]/25 py-24 lg:py-32">
          <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
            <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6">
                <div className="flex items-center gap-3">
                  <span className="h-[2px] w-8 bg-[#D7192D]" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#A5A5A5]">
                    Our Approach
                  </span>
                </div>

                <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">
                  MORE THAN A MOTORCYCLE. A STATEMENT OF PERFORMANCE.
                </h2>

                <p className="mt-6 text-base leading-relaxed text-[#D2D2D5]">
                  REVCO was created with a singular focus: bringing structure, reliability, and
                  refined presentation to the performance motorcycle space. Acquiring or parting
                  with a flagship superbike should feel composed, discreet, and assured.
                </p>

                <div className="mt-8 border-l-2 border-[#D7192D] bg-[#1C1C1C]/85 p-6">
                  <p className="text-sm leading-relaxed text-[#E5E5E7]">
                    At REVCO, we believe a superbike is more than just a machine. It represents
                    engineering, passion and performance.
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#D2D2D5]">
                    Our goal is to make buying and selling pre-owned superbikes a transparent,
                    reliable and premium experience. Every bike is carefully reviewed to help our
                    customers make confident decisions.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative border border-[#A5A5A5]/30 bg-[#18181A] p-2">
                  <img
                    src="/images/editorial-inspection.jpg"
                    alt="Precision superbike craftsmanship"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="pointer-events-none absolute -bottom-2 -right-2 h-[3px] w-24 bg-[#D7192D]" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Brushed Metallic Grey Pillars */}
        <section className="revco-metallic-band py-24 text-[#0A0A0A] lg:py-32">
          <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
            <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#D7192D]">
              The REVCO Standard
            </span>
            <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-[#0A0A0A] sm:text-5xl">
              Built for Discerning Riders &amp; Owners.
            </h2>

            <div className="mt-14 grid divide-y divide-[#0A0A0A]/20 border-t border-[#0A0A0A]/25 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              {PHILOSOPHY_PILLARS.map((item) => (
                <div key={item.number} className="py-10 lg:px-10 lg:first:pl-0 lg:last:pr-0">
                  <span className="font-mono text-xs font-semibold tracking-[0.28em] text-[#D7192D]">
                    {item.number}
                  </span>
                  <h3 className="mt-6 font-display text-2xl font-semibold text-[#0A0A0A]">
                    {item.title}
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed text-[#242424]">{item.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-16 flex flex-col items-start justify-between gap-8 border-t border-[#0A0A0A]/20 pt-12 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#0A0A0A]">
                  THE ART OF PERFORMANCE. THE CONFIDENCE OF REVCO.
                </h3>
                <p className="mt-2 text-sm text-[#242424]">
                  Connect with our concierge or submit your superbike privately.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/sell"
                  className="inline-flex items-center gap-2.5 bg-[#0A0A0A] px-7 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-white transition-colors hover:bg-[#D7192D]"
                >
                  <span>Sell Your Bike</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2.5 border border-[#0A0A0A] bg-white/60 px-7 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] transition-colors hover:bg-[#0A0A0A] hover:text-white"
                >
                  <span>Contact REVCO</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
