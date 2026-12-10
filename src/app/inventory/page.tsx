import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getDbBackend, getRepo } from "@/lib/db";
import { sanitizeDiagnosticError } from "@/lib/env";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ComingSoonInventory } from "@/components/ComingSoonInventory";
import { InventoryClient } from "@/components/InventoryClient";
import type { Motorcycle } from "@/types/revco";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const repo = getRepo();
    const count = await repo.countPublishedMotorcycles();
    if (count === 0) {
      return {
        title: "Inventory — Coming Soon",
        description:
          "The next level of performance is coming. Something extraordinary is on its way. Stay connected with REVCO.",
      };
    }
  } catch {
    // Fallback metadata
  }
  return {
    title: "Curated Superbike Inventory",
    description:
      "Explore REVCO's curated collection of inspected, flagship pre-owned superbikes.",
  };
}

export default async function InventoryPage() {
  let initialBikes: Motorcycle[] = [];
  let dbError = false;
  let dbErrorDetail = "";
  const missingVercelDb = Boolean(process.env.VERCEL && getDbBackend() === "sqlite");

  if (missingVercelDb) {
    console.error("Vercel deployment missing DATABASE_URL environment variable.");
    dbError = true;
  } else {
    try {
      const repo = getRepo();
      initialBikes = await repo.listMotorcycles({ sort: "newest" });
    } catch (err) {
      console.error("Failed to fetch published inventory:", err);
      dbError = true;
      dbErrorDetail = sanitizeDiagnosticError(err);
    }
  }

  if (dbError) {
    return (
      <div className="min-h-screen bg-[#111111] text-white">
        <Navbar darkHero />
        <main className="flex min-h-[calc(100vh-5rem)] items-center justify-center px-6 pt-20">
          <div className="max-w-lg border border-[#E31837]/50 bg-[#1C1C1C] p-10 text-center">
            <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E31837]">
              Connection Issue
            </span>
            <h1 className="mt-3 font-display text-2xl font-semibold text-white">
              Unable to Connect to Inventory Database
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A5A5A5]">
              {missingVercelDb
                ? "Database environment variables (DATABASE_URL) have not been configured in Vercel Project Settings yet. Add your Neon connection string and redeploy."
                : "Our database is temporarily unavailable. Please verify the database connection or contact the REVCO concierge directly."}
            </p>
            {dbErrorDetail && (
              <p className="mt-2 font-mono text-[11px] text-[#E31837]/90">
                {dbErrorDetail}
              </p>
            )}
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/"
                className="bg-white px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#111111] hover:bg-[#E31837] hover:text-white"
              >
                Back to Home
              </Link>
              <Link
                href="/contact"
                className="border border-[#A5A5A5]/45 px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-white hover:border-white"
              >
                Contact REVCO
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (initialBikes.length === 0) {
    return (
      <div className="min-h-screen bg-[#111111] text-white">
        <Navbar darkHero />
        <main className="pt-20">
          <ComingSoonInventory />
        </main>
        <Footer />
      </div>
    );
  }

  const availableBrands = Array.from(new Set(initialBikes.map((b) => b.brand))).sort();

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar darkHero />
      <main className="pt-20">
        <section className="revco-card-metal relative border-b border-[#A5A5A5]/45 py-16 text-[#111111] lg:py-24">
          <div className="pointer-events-none absolute right-8 top-8 h-[3px] w-24 bg-[#E31837] lg:right-14" />
          <div className="mx-auto max-w-7xl px-6 lg:px-10">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-8 bg-[#E31837]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#242424]">
                REVCO Collection
              </span>
            </div>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-[#111111] sm:text-6xl">
              Curated Superbike Inventory
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#242424] sm:text-base">
              Professionally reviewed flagship motorcycles presented with verified specifications and
              transparent provenance.
            </p>
          </div>
        </section>
        <InventoryClient initialBikes={initialBikes} availableBrands={availableBrands} />
      </main>
      <Footer />
    </div>
  );
}
