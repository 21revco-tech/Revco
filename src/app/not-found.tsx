import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#111111] text-white">
      <Navbar darkHero />
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-32 text-center">
        <span className="font-mono text-xs uppercase tracking-[0.3em] text-[#D7192D]">
          404 — Not Found
        </span>
        <h1 className="mt-4 font-display text-4xl font-semibold sm:text-6xl">
          This Machine Has Left The Showroom.
        </h1>
        <p className="mt-4 max-w-md text-sm text-[#A5A5A5]">
          The page or motorcycle listing you requested is unavailable or has been removed.
        </p>
        <Link
          href="/inventory"
          className="mt-8 bg-white px-8 py-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#111111] transition-colors hover:bg-[#D7192D] hover:text-white"
        >
          Return to Inventory
        </Link>
      </main>
      <Footer />
    </div>
  );
}
