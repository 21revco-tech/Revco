"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  FileText,
  Globe,
  Instagram,
  Mail,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { buildWhatsAppLink, REVCO_BRAND } from "@/lib/constants";
import { SellBikeForm } from "./SellBikeForm";

type SellMode = "none" | "form" | "contact";

export function SellPageClient() {
  const [mode, setMode] = useState<SellMode>("none");
  const panelRef = useRef<HTMLDivElement | null>(null);

  const selectMode = (next: "form" | "contact") => {
    setMode(next);
    window.setTimeout(() => {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  return (
    <div className="space-y-10">
      {/* Two Primary Seller Choice Cards / Buttons */}
      <div className="grid gap-6 md:grid-cols-2">
        <button
          type="button"
          suppressHydrationWarning
          onClick={() => selectMode("form")}
          className={`group relative flex flex-col justify-between border p-8 text-left transition-all duration-300 cursor-pointer ${
            mode === "form"
              ? "border-[#E31837] bg-[#1C1C1C] shadow-[0_0_0_1px_#E31837]"
              : "border-[#A5A5A5]/30 bg-[#1C1C1C] hover:border-white"
          }`}
        >
          <div className="pointer-events-none absolute right-6 top-6 h-[2px] w-10 bg-[#E31837]" />
          <div>
            <div className="flex h-11 w-11 items-center justify-center border border-[#A5A5A5]/30 bg-[#111111]">
              <FileText className="h-5 w-5 text-[#E31837]" />
            </div>
            <span className="mt-5 block font-mono text-[10px] uppercase tracking-[0.26em] text-[#A5A5A5]">
              Option 01 · Online Valuation
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-white">
              Fill the Form &amp; Send to REVCO
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#D2D2D5]">
              Submit your personal contact information, motorcycle specifications, and photographs
              privately for review by our acquisition team.
            </p>
          </div>

          <div className="mt-8 inline-flex items-center gap-3 bg-white px-6 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#111111] transition-colors group-hover:bg-[#E31837] group-hover:text-white w-fit">
            <span>Fill the Form &amp; Send to REVCO</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>

        <button
          type="button"
          suppressHydrationWarning
          onClick={() => selectMode("contact")}
          className={`group relative flex flex-col justify-between border p-8 text-left transition-all duration-300 cursor-pointer ${
            mode === "contact"
              ? "border-[#E31837] bg-[#1C1C1C] shadow-[0_0_0_1px_#E31837]"
              : "border-[#A5A5A5]/30 bg-[#1C1C1C] hover:border-white"
          }`}
        >
          <div className="pointer-events-none absolute right-6 top-6 h-[2px] w-10 bg-[#E31837]" />
          <div>
            <div className="flex h-11 w-11 items-center justify-center border border-[#A5A5A5]/30 bg-[#111111]">
              <Phone className="h-5 w-5 text-[#E31837]" />
            </div>
            <span className="mt-5 block font-mono text-[10px] uppercase tracking-[0.26em] text-[#A5A5A5]">
              Option 02 · Direct Concierge
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-white">
              Contact REVCO
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#D2D2D5]">
              Speak directly with our superbike specialists via phone, WhatsApp, Gmail, or Instagram
              for immediate seller assistance.
            </p>
          </div>

          <div className="mt-8 inline-flex items-center gap-3 border border-[#A5A5A5]/50 bg-[#111111] px-6 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors group-hover:border-[#E31837] group-hover:bg-[#E31837] w-fit">
            <span>Contact REVCO</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>
      </div>

      {/* Expanded Section based on user selection */}
      <div ref={panelRef}>
        <AnimatePresence mode="wait">
          {mode === "form" && (
            <motion.div
              key="sell-form-panel"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#A5A5A5]">
                  Seller Submission Form
                </span>
                <button
                  type="button"
                  onClick={() => setMode("none")}
                  className="inline-flex items-center gap-1.5 border border-[#A5A5A5]/35 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5] hover:border-white hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Close Form</span>
                </button>
              </div>
              <SellBikeForm />
            </motion.div>
          )}

          {mode === "contact" && (
            <motion.div
              key="sell-contact-panel"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="border border-[#A5A5A5]/30 bg-[#1C1C1C] p-7 text-white sm:p-10"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#A5A5A5]/25 pb-5">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#E31837]">
                    Official Channels · Direct Access
                  </span>
                  <h3 className="mt-1.5 font-display text-2xl font-semibold text-white sm:text-3xl">
                    Contact REVCO Acquisition Desk
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMode("none")}
                  className="border border-[#A5A5A5]/35 p-2 text-[#A5A5A5] hover:border-white hover:text-white cursor-pointer"
                  aria-label="Close contact details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                {REVCO_BRAND.phones.map((p, idx) => (
                  <a
                    key={p.tel}
                    href={`tel:${p.tel}`}
                    className="flex items-center justify-between border border-[#A5A5A5]/25 bg-[#111111] px-5 py-4 transition-colors hover:border-white"
                  >
                    <span className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-[#E31837]" />
                      <span className="font-mono text-sm text-white">{p.display}</span>
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                      Phone 0{idx + 1}
                    </span>
                  </a>
                ))}

                <a
                  href={`mailto:${REVCO_BRAND.email}?subject=${encodeURIComponent(
                    "Sell My Superbike — REVCO Enquiry"
                  )}`}
                  className="flex items-center justify-between border border-[#A5A5A5]/25 bg-[#111111] px-5 py-4 transition-colors hover:border-white"
                >
                  <span className="flex items-center gap-3 text-sm text-white">
                    <Mail className="h-4 w-4 text-[#E31837]" />
                    <span>{REVCO_BRAND.email}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                    Gmail
                  </span>
                </a>

                <a
                  href={REVCO_BRAND.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between border border-[#A5A5A5]/25 bg-[#111111] px-5 py-4 transition-colors hover:border-white"
                >
                  <span className="flex items-center gap-3 text-sm text-white">
                    <Instagram className="h-4 w-4 text-[#E31837]" />
                    <span>{REVCO_BRAND.instagramHandle}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                    Instagram
                  </span>
                </a>

                <a
                  href={buildWhatsAppLink(
                    "Hello REVCO team, I would like to sell my superbike. Please connect with me."
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between bg-white px-5 py-4 text-[#111111] transition-colors hover:bg-[#E31837] hover:text-white"
                >
                  <span className="flex items-center gap-3 font-mono text-xs font-semibold uppercase tracking-[0.2em]">
                    <MessageCircle className="h-4 w-4 text-[#E31837]" />
                    <span>Chat on WhatsApp</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em]">
                    WhatsApp
                  </span>
                </a>

                <a
                  href={REVCO_BRAND.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between border border-[#A5A5A5]/25 bg-[#111111] px-5 py-4 transition-colors hover:border-white"
                >
                  <span className="flex items-center gap-3 text-sm text-white">
                    <Globe className="h-4 w-4 text-[#A5A5A5]" />
                    <span>{REVCO_BRAND.website}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                    Website
                  </span>
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#A5A5A5]/20 pt-6">
                <p className="text-xs text-[#A5A5A5]">
                  Prefer submitting your bike photos and specifications online?
                </p>
                <button
                  type="button"
                  onClick={() => selectMode("form")}
                  className="inline-flex items-center gap-2 bg-[#E31837] px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-[#111111] cursor-pointer"
                >
                  <span>Fill the Form &amp; Send to REVCO</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
