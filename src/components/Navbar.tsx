"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Instagram, Menu, Phone, X } from "lucide-react";
import { REVCO_BRAND } from "@/lib/constants";
import { RevcoLogo, RevcoMonogram } from "./RevcoLogo";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "Our Philosophy" },
  { href: "/sell", label: "Sell Your Bike" },
  { href: "/inventory", label: "Buy Your Next Bike" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ darkHero = true }: { darkHero?: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          scrolled || !darkHero
            ? "border-b border-[#A5A5A5]/25 bg-[#1C1C1F]/92 backdrop-blur-xl"
            : "border-b border-[#A5A5A5]/15 bg-[#18181A]/65 backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-6 lg:px-12">
          {/* REVCO Wordmark */}
          <Link href="/" className="group flex items-center" aria-label="REVCO Home">
            <RevcoLogo
              variant="light"
              className="h-6 w-auto transition-opacity duration-300 group-hover:opacity-85 sm:h-7"
            />
          </Link>

          {/* Minimal Luxury Metallic Grey & White Navigation */}
          <nav className="hidden items-center gap-7 xl:gap-10 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.filter((item) => item.href !== "/contact").map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative whitespace-nowrap py-2 font-mono text-[11px] uppercase tracking-[0.2em] xl:tracking-[0.24em] transition-colors duration-300 ${
                    active ? "text-white" : "text-[#A5A5A5] hover:text-white"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-[2px] origin-left bg-[#D7192D] transition-transform duration-300 ease-out ${
                      active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Contact CTA Button */}
          <div className="hidden items-center lg:flex">
            <Link
              href="/contact"
              className={`inline-flex items-center gap-2.5 border px-6 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors duration-300 ${
                pathname.startsWith("/contact")
                  ? "border-[#D7192D] bg-[#D7192D] text-white"
                  : "border-[#A5A5A5]/50 bg-[#242424]/70 text-white hover:border-[#D7192D] hover:bg-[#D7192D]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 ${
                  pathname.startsWith("/contact") ? "bg-white" : "bg-[#D7192D]"
                }`}
              />
              <span>Contact</span>
            </Link>
          </div>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-11 w-11 items-center justify-center border border-[#A5A5A5]/30 text-white transition-colors hover:border-[#D7192D] lg:hidden cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Full-Screen Graphite Mobile Navigation Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="revco-graphite-surface fixed inset-0 z-[80] flex flex-col justify-between px-6 py-7 text-white lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
          >
            <div className="pointer-events-none absolute right-6 top-0 h-[3px] w-24 bg-[#D7192D]" />

            <div className="flex items-center justify-between border-b border-[#A5A5A5]/20 pb-6">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <RevcoLogo variant="light" className="h-7 w-auto" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center border border-[#A5A5A5]/30 text-white hover:border-[#D7192D] cursor-pointer"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="my-auto flex flex-col gap-2 py-8">
              {NAV_LINKS.map((item, idx) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * idx, duration: 0.38 }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="group flex items-baseline justify-between border-b border-[#A5A5A5]/20 py-4"
                    >
                      <span
                        className={`font-display text-3xl font-semibold tracking-tight transition-colors ${
                          active ? "text-white" : "text-[#A5A5A5] group-hover:text-white"
                        }`}
                      >
                        {item.label}
                      </span>
                      <span
                        className={`font-mono text-xs tracking-[0.22em] ${
                          active ? "text-[#D7192D]" : "text-[#A5A5A5]/70"
                        }`}
                      >
                        0{idx + 1}
                      </span>
                    </Link>
                  </motion.div>
                );
              })}
            </nav>

            <div className="flex flex-col gap-4 border-t border-[#A5A5A5]/20 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <a
                  href={`tel:${REVCO_BRAND.primaryTel}`}
                  className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.18em] text-white"
                >
                  <Phone className="h-3.5 w-3.5 text-[#D7192D]" />
                  <span>{REVCO_BRAND.primaryPhone}</span>
                </a>
                <a
                  href={REVCO_BRAND.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.18em] text-[#A5A5A5]"
                >
                  <Instagram className="h-3.5 w-3.5" />
                  <span>{REVCO_BRAND.instagramHandle}</span>
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#A5A5A5]">
                  {REVCO_BRAND.website}
                </span>
                <RevcoMonogram variant="light" className="h-4 w-auto opacity-85" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
