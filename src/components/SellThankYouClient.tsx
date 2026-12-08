"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Globe,
  Instagram,
  Mail,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { buildWhatsAppLink, REVCO_BRAND } from "@/lib/constants";

export function SellThankYouClient({
  referenceCode,
  showInitialPopup,
}: {
  referenceCode?: string;
  showInitialPopup: boolean;
}) {
  const [popupOpen, setPopupOpen] = useState(showInitialPopup);

  return (
    <>
      {/* Dedicated Thank You Page Content */}
      <section className="revco-graphite-surface relative py-16 text-white lg:py-24">
        <div className="pointer-events-none absolute right-8 top-8 h-[3px] w-24 bg-[#E31837] lg:right-14" />

        <div className="mx-auto max-w-4xl px-6 lg:px-10">
          <div className="border border-[#A5A5A5]/30 bg-[#1C1C1C] p-8 sm:p-12">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-[#E31837]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#A5A5A5]">
                Sell Your Bike — Thank You
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              THANK YOU FOR CHOOSING REVCO.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#D2D2D5] sm:text-base">
              Your bike details have been received successfully. Our team will review your
              submission and reach out via your preferred contact method shortly.
            </p>

            {referenceCode && (
              <div className="mt-7 inline-block border border-[#A5A5A5]/35 bg-[#111111] px-6 py-4">
                <span className="block font-mono text-[10px] uppercase tracking-[0.26em] text-[#A5A5A5]">
                  Enquiry Reference ID
                </span>
                <span className="mt-1 block font-mono text-xl font-semibold tracking-wider text-white">
                  {referenceCode}
                </span>
              </div>
            )}

            {/* Direct Functional Contact Information */}
            <div className="mt-10 border-t border-[#A5A5A5]/25 pt-8">
              <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E31837]">
                REVCO Direct Contact Channels
              </span>
              <h2 className="mt-2 font-display text-2xl font-semibold text-white">
                Need Immediate Assistance?
              </h2>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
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
                      Phone {idx + 1}
                    </span>
                  </a>
                ))}

                <a
                  href={`mailto:${REVCO_BRAND.email}`}
                  className="flex items-center justify-between border border-[#A5A5A5]/25 bg-[#111111] px-5 py-4 transition-colors hover:border-white"
                >
                  <span className="flex items-center gap-3 text-sm text-white">
                    <Mail className="h-4 w-4 text-[#E31837]" />
                    <span>{REVCO_BRAND.email}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                    Email
                  </span>
                </a>

                <a
                  href={REVCO_BRAND.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between border border-[#A5A5A5]/25 bg-[#111111] px-5 py-4 transition-colors hover:border-white"
                >
                  <span className="flex items-center gap-3 text-sm text-white">
                    <Instagram className="h-4 w-4 text-[#A5A5A5]" />
                    <span>{REVCO_BRAND.instagramHandle}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                    Instagram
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

                <a
                  href={buildWhatsAppLink(
                    referenceCode
                      ? `Hello REVCO team, I just submitted my bike enquiry (Ref: ${referenceCode}) on www.revco.in.`
                      : "Hello REVCO team, I just submitted my bike details on www.revco.in."
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between bg-white px-5 py-4 text-[#111111] transition-colors hover:bg-[#E31837] hover:text-white"
                >
                  <span className="flex items-center gap-3 font-mono text-xs font-semibold uppercase tracking-[0.2em]">
                    <MessageCircle className="h-4 w-4 text-[#E31837]" />
                    <span>WhatsApp REVCO</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em]">
                    Chat Now
                  </span>
                </a>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-[#A5A5A5]/25 pt-8">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 bg-white px-7 py-4 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#111111] transition-colors hover:bg-[#E31837] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Home</span>
              </Link>
              <Link
                href="/sell"
                className="border border-[#A5A5A5]/45 px-7 py-4 font-mono text-xs uppercase tracking-[0.2em] text-white transition-colors hover:border-white"
              >
                Submit Another Bike
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Premium Confirmation Popup Modal */}
      <AnimatePresence>
        {popupOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#111111]/88 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sell-success-heading"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
              className="relative w-full max-w-lg border border-[#A5A5A5]/35 bg-[#1C1C1C] p-8 text-center text-white shadow-2xl sm:p-10"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#E31837]" />
              <button
                type="button"
                onClick={() => setPopupOpen(false)}
                className="absolute right-5 top-5 text-[#A5A5A5] hover:text-white cursor-pointer"
                aria-label="Close confirmation popup"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="mx-auto flex h-14 w-14 items-center justify-center border border-[#A5A5A5]/30 bg-[#111111]">
                <CheckCircle2 className="h-7 w-7 text-[#E31837]" />
              </div>

              <h2
                id="sell-success-heading"
                className="mt-6 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl"
              >
                ENQUIRY SUBMITTED SUCCESSFULLY!
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-[#D2D2D5]">
                Thank you for choosing REVCO. Your bike details have been received successfully.
                Our team will review your submission and contact you shortly.
              </p>

              {referenceCode && (
                <div className="mt-6 inline-block border border-[#A5A5A5]/30 bg-[#111111] px-5 py-2.5 font-mono text-xs tracking-wider text-white">
                  REF: {referenceCode}
                </div>
              )}

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Link
                  href="/"
                  className="inline-flex items-center justify-center gap-2 bg-white px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#111111] transition-colors hover:bg-[#E31837] hover:text-white"
                >
                  <span>BACK TO HOME</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setPopupOpen(false)}
                  className="inline-flex items-center justify-center border border-[#A5A5A5]/45 px-6 py-3.5 font-mono text-xs uppercase tracking-[0.2em] text-white transition-colors hover:border-white cursor-pointer"
                >
                  View Contact Details
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
