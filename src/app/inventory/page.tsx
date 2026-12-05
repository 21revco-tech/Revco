import React from "react";
import type { Metadata } from "next";
import { getRepo } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ComingSoonInventory } from "@/components/ComingSoonInventory";
import { InventoryClient } from "@/components/InventoryClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inventory — Coming Soon",
  description:
    "A new standard is arriving. Our curated superbike collection is currently being prepared. Stay connected with REVCO for the launch.",
};

/**
 * Public inventory remains in Coming Soon mode until NEXT_PUBLIC_INVENTORY_LIVE="true"
 * is explicitly activated upon official collection launch. All backend APIs and the
 * Admin Portal inventory management remain fully active for pre-launch preparation.
 */
export default async function InventoryPage() {
  const isInventoryLive = process.env.NEXT_PUBLIC_INVENTORY_LIVE === "true";

  if (!isInventoryLive) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-white">
        <Navbar darkHero />
        <main className="pt-20">
          <ComingSoonInventory />
        </main>
        <Footer />
      </div>
    );
  }

  const repo = getRepo();
  const initialBikes = await repo.listMotorcycles({ sort: "newest" });
  const availableBrands = Array.from(new Set(initialBikes.map((b) => b.brand))).sort();

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <Navbar />
      <main className="pt-20">
        <section className="revco-metallic-surface relative border-b border-[#A5A5A5]/35 py-16 lg:py-24">
          <div className="pointer-events-none absolute right-8 top-8 h-[3px] w-24 bg-[#D7192D] lg:right-14" />
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-8 bg-[#D7192D]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#111111]/70">
                REVCO Collection
              </span>
            </div>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-[#111111] sm:text-6xl">
              Curated Superbike Inventory
            </h1>
          </div>
        </section>
        <InventoryClient initialBikes={initialBikes} availableBrands={availableBrands} />
      </main>
      <Footer />
    </div>
  );
}
