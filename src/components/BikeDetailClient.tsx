"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MessageCircle,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Motorcycle } from "@/types/revco";
import {
  buildBikeWhatsAppLink,
  formatINR,
  formatNumber,
  REVCO_BRAND,
} from "@/lib/constants";
import { AvailabilityBadge } from "./BikeCard";

export function BikeDetailClient({ bike }: { bike: Motorcycle }) {
  const images =
    bike.images.length > 0
      ? bike.images
      : [
          {
            id: "fallback",
            motorcycle_id: bike.id,
            url: "/images/bike-hayabusa-1.jpg",
            alt_text: `${bike.year} ${bike.brand} ${bike.model}`,
            sort_order: 0,
            is_primary: true,
            created_at: bike.created_at,
          },
        ];

  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Test Ride Modal State
  const [testRideOpen, setTestRideOpen] = useState(false);
  const [trSubmitting, setTrSubmitting] = useState(false);
  const [trSuccess, setTrSuccess] = useState(false);
  const [trError, setTrError] = useState<string | null>(null);
  const [trForm, setTrForm] = useState({
    customer_name: "",
    phone: "",
    email: "",
    preferred_date: "",
    preferred_time: "Morning (10:00 AM – 1:00 PM)",
    riding_experience: "",
    notes: "",
  });

  // Concierge Enquiry State
  const [enqSubmitting, setEnqSubmitting] = useState(false);
  const [enqSuccess, setEnqSuccess] = useState(false);
  const [enqError, setEnqError] = useState<string | null>(null);
  const [enqForm, setEnqForm] = useState({
    customer_name: "",
    phone: "",
    email: "",
    message: `I would like more details regarding the ${bike.year} ${bike.brand} ${bike.model}.`,
  });

  const isSold = bike.availability_status === "sold";
  const bikeTitle = `${bike.year} ${bike.brand} ${bike.model}`;

  // Keyboard nav in Lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") setActiveIdx((p) => (p + 1) % images.length);
      if (e.key === "ArrowLeft") setActiveIdx((p) => (p - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, images.length]);

  const handleTestRideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrSubmitting(true);
    setTrError(null);
    try {
      const res = await fetch("/api/test-rides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          motorcycle_id: bike.id,
          motorcycle_label: bikeTitle,
          ...trForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to submit request");
      setTrSuccess(true);
    } catch (err) {
      setTrError(err instanceof Error ? err.message : "Unable to submit request.");
    } finally {
      setTrSubmitting(false);
    }
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnqSubmitting(true);
    setEnqError(null);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          motorcycle_id: bike.id,
          motorcycle_label: bikeTitle,
          source: "bike_detail",
          ...enqForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to send enquiry");
      setEnqSuccess(true);
    } catch (err) {
      setEnqError(err instanceof Error ? err.message : "Unable to send enquiry.");
    } finally {
      setEnqSubmitting(false);
    }
  };

  const specs = [
    { label: "Brand", value: bike.brand },
    { label: "Model", value: bike.model },
    { label: "Manufacturing Year", value: String(bike.year) },
    {
      label: "Registration Year",
      value: bike.registration_year ? String(bike.registration_year) : "Shared on Enquiry",
    },
    { label: "Engine Capacity", value: `${formatNumber(bike.engine_cc)} cc` },
    { label: "Kilometres Driven", value: `${formatNumber(bike.kilometres)} km` },
    { label: "Fuel Type", value: bike.fuel_type || "Petrol" },
    { label: "Transmission", value: bike.transmission || "6-Speed Manual" },
    { label: "Previous Owners", value: `${bike.owners} Owner${bike.owners > 1 ? "s" : ""}` },
    {
      label: "Registration Location",
      value:
        bike.registration_location ||
        bike.registration_state ||
        bike.registration_number ||
        "Shared on Enquiry",
    },
    {
      label: "Insurance Validity",
      value: bike.insurance_validity || "Shared on Enquiry",
    },
    { label: "Bike Condition", value: bike.condition },
  ];

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 text-white lg:px-10 lg:py-14">
      {/* Breadcrumb & Back */}
      <div className="mb-8 flex items-center justify-between border-b border-[#A5A5A5]/25 pb-5">
        <Link
          href="/inventory"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#A5A5A5] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#E31837]" />
          <span>Back to Inventory</span>
        </Link>

        <span className="hidden font-mono text-[11px] uppercase tracking-[0.22em] text-[#A5A5A5] sm:inline">
          REF · {bike.slug.toUpperCase()}
        </span>
      </div>

      {/* Main Split Grid */}
      <div className="grid gap-12 lg:grid-cols-12">
        {/* LEFT: Luxury Gallery */}
        <div className="lg:col-span-7">
          <div className="relative overflow-hidden border border-[#A5A5A5]/30 bg-[#111111]">
            <div className="relative aspect-[4/3] w-full overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.img
                  key={images[activeIdx].url}
                  src={images[activeIdx].url}
                  alt={images[activeIdx].alt_text || bikeTitle}
                  initial={{ opacity: 0.25, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.25 }}
                  transition={{ duration: 0.35 }}
                  className="h-full w-full object-cover"
                />
              </AnimatePresence>

              {/* Status Overlay */}
              <div className="absolute left-5 top-5 z-10">
                <AvailabilityBadge status={bike.availability_status} />
              </div>

              {/* Fullscreen Trigger */}
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="absolute right-5 top-5 z-10 inline-flex items-center gap-2 bg-[#111111]/80 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white backdrop-blur-sm transition-colors hover:bg-[#D7192D] cursor-pointer"
                aria-label="Open fullscreen gallery"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Fullscreen</span>
              </button>

              {/* Prev / Next Arrows */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((p) => (p - 1 + images.length) % images.length)}
                    className="absolute left-4 top-1/2 z-10 -translate-y-1/2 bg-[#111111]/70 p-2.5 text-white backdrop-blur-sm transition-colors hover:bg-[#D7192D] cursor-pointer"
                    aria-label="Previous photograph"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((p) => (p + 1) % images.length)}
                    className="absolute right-4 top-1/2 z-10 -translate-y-1/2 bg-[#111111]/70 p-2.5 text-white backdrop-blur-sm transition-colors hover:bg-[#D7192D] cursor-pointer"
                    aria-label="Next photograph"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Thumbnail Strip */}
          {images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
              {images.map((img, idx) => (
                <button
                  key={img.id || img.url}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`relative aspect-[4/3] overflow-hidden border transition-all cursor-pointer ${
                    idx === activeIdx
                      ? "border-[#D7192D] ring-1 ring-[#D7192D]"
                      : "border-[#A5A5A5]/35 opacity-65 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.alt_text || `${bikeTitle} view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Description, Service History & Additional Specifications */}
          <div className="mt-10 space-y-8">
            <div className="border-t border-[#A5A5A5]/25 pt-8">
              <h2 className="font-mono text-xs uppercase tracking-[0.26em] text-[#A5A5A5]">
                Description &amp; Provenance
              </h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#D2D2D5] sm:text-base">
                {bike.description}
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="border border-[#A5A5A5]/25 bg-[#1C1C1C] p-6">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#E31837]" />
                  <h2 className="font-display text-lg font-semibold text-white">
                    Service History
                  </h2>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#D2D2D5]">
                  {bike.service_history ||
                    bike.inspection_notes ||
                    "Complete service history and inspection details are maintained by the REVCO technical team and shared during private viewing."}
                </p>
              </div>

              <div className="border border-[#A5A5A5]/25 bg-[#1C1C1C] p-6">
                <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#E31837]">
                  Equipment &amp; Finish
                </span>
                <h2 className="mt-1 font-display text-lg font-semibold text-white">
                  Additional Specifications
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#D2D2D5]">
                  {bike.additional_specifications ||
                    (bike.colour ? `Finish: ${bike.colour}` : "Factory superbike specification.")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Pricing, Specs, Actions */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 space-y-6">
            <div className="border border-[#A5A5A5]/25 bg-[#1C1C1C] p-7">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-[0.26em] text-[#A5A5A5]">
                  {bike.brand}
                </span>
                <span className="h-[2px] w-10 bg-[#E31837]" />
              </div>

              <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {bike.model}
              </h1>

              <div className="mt-6 border-y border-[#A5A5A5]/25 py-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A5A5A5]">
                  {isSold ? "Sold Machine — Archive Reference" : "Asking Price"}
                </p>
                <p
                  className={`mt-1 font-display text-3xl font-semibold tabular-nums ${
                    isSold ? "text-[#A5A5A5] line-through" : "text-white"
                  }`}
                >
                  {formatINR(bike.asking_price)}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 space-y-3">
                <Link
                  href="/contact"
                  className="flex w-full items-center justify-center gap-3 bg-[#E31837] px-6 py-4 text-xs font-semibold uppercase tracking-[0.22em] text-white transition-colors hover:bg-white hover:text-[#111111]"
                >
                  <span>Contact REVCO</span>
                </Link>

                <a
                  href={buildBikeWhatsAppLink(bike.brand, bike.model, bike.year, bike.asking_price)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-3 bg-white px-6 py-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#111111] transition-colors hover:bg-[#E31837] hover:text-white"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Enquire on WhatsApp</span>
                </a>

                <div className="grid grid-cols-2 gap-3">
                  <a
                    href={`tel:${REVCO_BRAND.primaryTel}`}
                    className="flex items-center justify-center gap-2 border border-[#A5A5A5]/40 px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#111111]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#E31837]" />
                    <span>Call Dealership</span>
                  </a>

                  <button
                    type="button"
                    disabled={isSold}
                    onClick={() => {
                      setTrSuccess(false);
                      setTrError(null);
                      setTestRideOpen(true);
                    }}
                    className="flex items-center justify-center gap-2 border border-[#A5A5A5]/40 bg-[#111111] px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:border-[#E31837] hover:bg-[#E31837] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{isSold ? "Sold Out" : "Test Ride"}</span>
                  </button>
                </div>
              </div>

              {/* Full Technical Specifications */}
              <div className="mt-8">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#A5A5A5]">
                  Machine Specifications
                </h2>
                <dl className="mt-4 divide-y divide-[#A5A5A5]/20 text-sm">
                  {specs.map((spec) => (
                    <div key={spec.label} className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-xs text-[#A5A5A5]">{spec.label}</dt>
                      <dd className="text-right font-medium text-white tabular-nums">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Direct Concierge Enquiry Box */}
            <div className="border border-[#A5A5A5]/35 bg-[#111111] p-7 text-white">
              <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#D7192D]">
                Private Dossier Request
              </span>
              <h3 className="mt-2 font-display text-xl font-semibold">
                Enquire About This Machine
              </h3>

              {enqSuccess ? (
                <div className="mt-5 border border-white/15 bg-white/5 p-5">
                  <div className="flex items-center gap-2.5 text-white">
                    <CheckCircle2 className="h-5 w-5 text-[#D7192D]" />
                    <span className="font-medium">Enquiry Received</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#A5A5A5]">
                    Our concierge team has logged your interest in the {bikeTitle} and will reach
                    out shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="mt-5 space-y-3.5">
                  <input
                    required
                    suppressHydrationWarning
                    type="text"
                    placeholder="Full Name"
                    value={enqForm.customer_name}
                    onChange={(e) => setEnqForm({ ...enqForm, customer_name: e.target.value })}
                    className="w-full border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5] focus:border-white focus:outline-none"
                  />
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <input
                      required
                      suppressHydrationWarning
                      type="tel"
                      placeholder="Phone Number"
                      value={enqForm.phone}
                      onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })}
                      className="w-full border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5] focus:border-white focus:outline-none"
                    />
                    <input
                      required
                      suppressHydrationWarning
                      type="email"
                      placeholder="Email Address"
                      value={enqForm.email}
                      onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })}
                      className="w-full border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5] focus:border-white focus:outline-none"
                    />
                  </div>
                  <textarea
                    required
                    suppressHydrationWarning
                    rows={3}
                    value={enqForm.message}
                    onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })}
                    className="w-full border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5] focus:border-white focus:outline-none"
                  />
                  {enqError && <p className="text-xs text-[#D7192D]">{enqError}</p>}
                  <button
                    type="submit"
                    suppressHydrationWarning
                    disabled={enqSubmitting}
                    className="w-full bg-[#D7192D] py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-white transition-colors hover:bg-white hover:text-[#111111] disabled:opacity-50 cursor-pointer"
                  >
                    {enqSubmitting ? "Sending..." : "Submit Concierge Enquiry"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FULLSCREEN LIGHTBOX */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex flex-col bg-[#0A0A0B]/98 text-white"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#A5A5A5]">
                {bikeTitle} — {activeIdx + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 font-mono text-xs uppercase tracking-[0.2em] hover:border-[#D7192D] hover:bg-[#D7192D] cursor-pointer"
              >
                <X className="h-4 w-4" />
                <span>Close</span>
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center p-6 sm:p-12">
              <img
                src={images[activeIdx].url}
                alt={images[activeIdx].alt_text || bikeTitle}
                className="max-h-[82vh] max-w-full object-contain"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((p) => (p - 1 + images.length) % images.length)}
                    className="absolute left-6 top-1/2 -translate-y-1/2 border border-white/20 bg-[#111111]/80 p-3 hover:bg-[#D7192D] cursor-pointer"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((p) => (p + 1) % images.length)}
                    className="absolute right-6 top-1/2 -translate-y-1/2 border border-white/20 bg-[#111111]/80 p-3 hover:bg-[#D7192D] cursor-pointer"
                    aria-label="Next image"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TEST RIDE REQUEST MODAL */}
      <AnimatePresence>
        {testRideOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0A0A0B]/80 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[#A5A5A5]/40 bg-white p-8 text-[#111111]"
            >
              <button
                type="button"
                onClick={() => setTestRideOpen(false)}
                className="absolute right-6 top-6 text-[#68686C] hover:text-[#111111] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>

              <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#D7192D]">
                Private Appointment
              </span>
              <h3 className="mt-2 font-display text-2xl font-semibold">Request a Test Ride</h3>
              <p className="mt-1 text-xs text-[#68686C]">{bikeTitle}</p>

              {trSuccess ? (
                <div className="mt-6 border border-[#111111] bg-[#F8F8F9] p-6">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-[#D7192D]" />
                    <h4 className="font-display text-lg font-semibold">Appointment Requested</h4>
                  </div>
                  <p className="mt-2 text-sm text-[#454548]">
                    Your test ride request has been submitted to the REVCO concierge desk. Our team
                    will confirm availability and riding gear requirements by phone.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTestRideOpen(false)}
                    className="mt-5 bg-[#111111] px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleTestRideSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                      Full Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={trForm.customer_name}
                      onChange={(e) => setTrForm({ ...trForm, customer_name: e.target.value })}
                      className="mt-1.5 w-full border border-[#A5A5A5]/50 px-4 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                        Phone *
                      </label>
                      <input
                        required
                        type="tel"
                        value={trForm.phone}
                        onChange={(e) => setTrForm({ ...trForm, phone: e.target.value })}
                        className="mt-1.5 w-full border border-[#A5A5A5]/50 px-4 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                        Email *
                      </label>
                      <input
                        required
                        type="email"
                        value={trForm.email}
                        onChange={(e) => setTrForm({ ...trForm, email: e.target.value })}
                        className="mt-1.5 w-full border border-[#A5A5A5]/50 px-4 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                        Preferred Date *
                      </label>
                      <input
                        required
                        type="date"
                        value={trForm.preferred_date}
                        onChange={(e) => setTrForm({ ...trForm, preferred_date: e.target.value })}
                        className="mt-1.5 w-full border border-[#A5A5A5]/50 px-4 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                        Preferred Slot
                      </label>
                      <select
                        value={trForm.preferred_time}
                        onChange={(e) => setTrForm({ ...trForm, preferred_time: e.target.value })}
                        className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                      >
                        <option>Morning (10:00 AM – 1:00 PM)</option>
                        <option>Afternoon (2:00 PM – 5:00 PM)</option>
                        <option>Evening (5:00 PM – 7:00 PM)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                      Superbike Riding Experience
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Currently own 1000cc superbike, 5+ years experience"
                      value={trForm.riding_experience}
                      onChange={(e) => setTrForm({ ...trForm, riding_experience: e.target.value })}
                      className="mt-1.5 w-full border border-[#A5A5A5]/50 px-4 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                      Additional Notes
                    </label>
                    <textarea
                      rows={2}
                      value={trForm.notes}
                      onChange={(e) => setTrForm({ ...trForm, notes: e.target.value })}
                      className="mt-1.5 w-full border border-[#A5A5A5]/50 px-4 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>

                  {trError && <p className="text-xs text-[#D7192D]">{trError}</p>}

                  <button
                    type="submit"
                    disabled={trSubmitting}
                    className="w-full bg-[#111111] py-4 text-xs font-semibold uppercase tracking-[0.22em] text-white transition-colors hover:bg-[#D7192D] disabled:opacity-50 cursor-pointer"
                  >
                    {trSubmitting ? "Scheduling..." : "Confirm Test Ride Request"}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
