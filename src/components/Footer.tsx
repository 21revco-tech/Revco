import React from "react";
import Link from "next/link";
import { Box, Globe, Instagram, Mail, Phone, Shield } from "lucide-react";
import { REVCO_BRAND } from "@/lib/constants";
import { RevcoLogo, RevcoMonogram } from "./RevcoLogo";

export function Footer() {
  return (
    <footer className="relative border-t border-[#A5A5A5]/25 bg-[#0A0A0A] text-white">
      {/* Subtle Racing Red architectural divider accent */}
      <div className="pointer-events-none absolute right-8 top-0 h-[2px] w-24 bg-[#D7192D] lg:right-14" />

      <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <RevcoLogo variant="light" className="h-8 w-auto" />
            <p className="mt-6 max-w-md text-sm leading-relaxed text-[#A5A5A5]">
              {REVCO_BRAND.statement}
            </p>
            <div className="mt-8 h-[2px] w-16 bg-[#D7192D]" />
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#A5A5A5]">
              Navigation
            </p>
            <ul className="mt-5 space-y-3.5 text-sm">
              <li>
                <Link href="/" className="text-[#D2D2D5] transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-[#D2D2D5] transition-colors hover:text-white">
                  Our Philosophy
                </Link>
              </li>
              <li>
                <Link href="/sell" className="text-[#D2D2D5] transition-colors hover:text-white">
                  Sell Your Bike
                </Link>
              </li>
              <li>
                <Link
                  href="/inventory"
                  className="text-[#D2D2D5] transition-colors hover:text-white"
                >
                  Inventory
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[#D2D2D5] transition-colors hover:text-white">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Direct Concierge Contact Column */}
          <div className="lg:col-span-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#A5A5A5]">
              Direct Concierge
            </p>
            <div className="mt-5 space-y-4 text-sm text-[#E5E5E7]">
              <a
                href={REVCO_BRAND.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 transition-colors hover:text-white"
              >
                <Globe className="h-4 w-4 text-[#A5A5A5]" />
                <span>{REVCO_BRAND.website}</span>
              </a>
              <a
                href={`mailto:${REVCO_BRAND.email}`}
                className="flex items-center gap-3 transition-colors hover:text-white"
              >
                <Mail className="h-4 w-4 text-[#D7192D]" />
                <span>{REVCO_BRAND.email}</span>
              </a>
              <a
                href={REVCO_BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 transition-colors hover:text-white"
              >
                <Instagram className="h-4 w-4 text-[#A5A5A5]" />
                <span>{REVCO_BRAND.instagramHandle}</span>
              </a>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-[#D7192D]" />
                <div className="flex flex-col gap-1 font-mono text-xs tracking-wider">
                  {REVCO_BRAND.phones.map((p) => (
                    <a
                      key={p.tel}
                      href={`tel:${p.tel}`}
                      className="transition-colors hover:text-white"
                    >
                      {p.display}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-16 flex flex-col items-start justify-between gap-6 border-t border-[#A5A5A5]/20 pt-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <RevcoMonogram variant="light" className="h-5 w-auto opacity-85" />
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#A5A5A5]">
              © {new Date().getFullYear()} REVCO. All Rights Reserved.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/studio"
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#A5A5A5] transition-colors hover:text-white"
            >
              <Box className="h-3.5 w-3.5 text-[#A5A5A5]" />
              <span>3D GLB Studio</span>
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#A5A5A5] transition-colors hover:text-white"
            >
              <Shield className="h-3.5 w-3.5 text-[#D7192D]" />
              <span>Admin Portal</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
