import React from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SellPageClient } from "@/components/SellPageClient";

export const metadata: Metadata = {
  title: "Sell Your Superbike",
  description:
    "Your machine deserves the right audience. Submit your performance motorcycle privately to REVCO.",
};

export default function SellPage() {
  return (
    <div className="min-h-screen bg-[#18181A] text-white">
      <Navbar darkHero />

      <main className="pt-20">
        <section className="revco-card-metal relative border-b border-[#A5A5A5]/50 py-20 text-[#0A0A0A] lg:py-28">
          <div className="pointer-events-none absolute right-8 top-10 h-[3px] w-28 bg-[#D7192D] lg:right-14" />
          <div className="mx-auto max-w-5xl px-6 lg:px-10">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-8 bg-[#D7192D]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#242424]">
                Private Seller Submission
              </span>
            </div>
            <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-[#0A0A0A] sm:text-6xl">
              YOUR MACHINE DESERVES THE RIGHT AUDIENCE.
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-[#242424] sm:text-base">
              Connect with serious superbike buyers through REVCO. Submit your machine&apos;s
              provenance and photographs privately for review by our specialists.
            </p>
          </div>
        </section>

        <section className="revco-graphite-surface py-14 lg:py-20">
          <div className="mx-auto max-w-5xl px-6 lg:px-10">
            <SellPageClient />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
