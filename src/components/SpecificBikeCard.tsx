"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, MessageCircle, X } from "lucide-react";
import { buildWhatsAppLink } from "@/lib/constants";
import { RevcoMonogram } from "./RevcoLogo";

export function SpecificBikeCard() {
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    customer_name: "",
    phone: "",
    email: "",
    desired_bike: "",
    message: "",
  });

  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [modalOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const label = form.desired_bike.trim()
        ? `Specific Bike Request: ${form.desired_bike.trim()}`
        : "Specific Bike Sourcing Request";
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          motorcycle_id: null,
          motorcycle_label: label,
          customer_name: form.customer_name,
          phone: form.phone,
          email: form.email,
          message: form.message,
          source: "inventory_card",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to submit enquiry.");
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit enquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setModalOpen(false);
    setSuccess(false);
    setError(null);
    setForm({
      customer_name: "",
      phone: "",
      email: "",
      desired_bike: "",
      message: "",
    });
  };

  const whatsAppHref = buildWhatsAppLink(
    "Hello REVCO,\n\nI am looking for a specific superbike and would like your team to help source it.\n\nPlease get in touch with me.\n\nThank you."
  );

  return (
    <>
      {/* Visually mirrors uploaded BikeCard structure, proportions, borders, and typography */}
      <article className="group relative flex flex-col border border-[#A5A5A5]/25 bg-[#1C1C1F] text-white transition-all duration-500 hover:border-[#D7192D]">
        {/* Top 4:3 Visual Frame — identical aspect ratio to uploaded bike cards */}
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="relative block aspect-[4/3] w-full overflow-hidden bg-[#0A0A0A] text-left cursor-pointer"
        >
          <img
            src="/images/hero-showroom.jpg"
            alt="REVCO bespoke superbike sourcing concierge"
            loading="lazy"
            className="h-full w-full object-cover opacity-55 contrast-110 transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-[#0A0A0A]/25" />

          {/* Status Tag (exact same placement as AVAILABLE badge) */}
          <div className="absolute left-4 top-4 z-10">
            <span className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-white">
              <span className="h-1.5 w-1.5 bg-[#D7192D]" />
              Bespoke Sourcing
            </span>
          </div>

          {/* Center Subtle Brand Mark */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <RevcoMonogram variant="light" className="h-10 w-auto opacity-85 transition-transform duration-500 group-hover:scale-105" />
          </div>

          {/* Bottom-Left Mono Tag (exact same placement as Year tag) */}
          <div className="absolute bottom-4 left-4 z-10 font-mono text-[11px] uppercase tracking-[0.22em] text-white/90">
            CUSTOM REQUEST
          </div>
        </button>

        {/* Editorial Metadata — mirrors BikeCard layout */}
        <div className="flex flex-1 flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#A5A5A5]">
                REVCO CONCIERGE
              </span>
              <span className="h-[2px] w-6 bg-[#D7192D]" />
            </div>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-1.5 block text-left cursor-pointer"
            >
              <h3 className="font-display text-xl font-semibold tracking-tight text-white transition-colors group-hover:text-[#D7192D]">
                Looking for a Specific Bike?
              </h3>
            </button>

            <p className="mt-2.5 text-xs leading-relaxed text-[#D2D2D5]">
              If you want to be specific about your bike, contact REVCO. Share the exact make,
              model, or spec you want and our team will source it for you.
            </p>

            {/* Matching 3-Column Spec Bar */}
            <dl className="mt-4 grid grid-cols-3 gap-2 border-y border-white/10 py-3.5 text-xs">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A5A5A5]">
                  Sourcing
                </dt>
                <dd className="mt-1 font-mono font-medium">Custom</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A5A5A5]">
                  Inspection
                </dt>
                <dd className="mt-1 font-mono font-medium">Verified</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A5A5A5]">
                  Concierge
                </dt>
                <dd className="mt-1 font-mono font-medium">Direct</dd>
              </div>
            </dl>
          </div>

          {/* Bottom Service Line + WhatsApp Shortcut */}
          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Specific Requirement
              </p>
              <p className="mt-0.5 font-display text-xl font-semibold text-white">
                Contact REVCO
              </p>
            </div>

            <a
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5] transition-colors hover:text-white"
            >
              <span>WhatsApp</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#D7192D]" />
            </a>
          </div>

          {/* Primary CTA opening Specific Bike Enquiry Form (saved to Admin Enquiry tab) */}
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex w-full items-center justify-center gap-2 bg-white px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0A0A0A] transition-colors hover:bg-[#D7192D] hover:text-white cursor-pointer"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
              <span>CONTACT REVCO</span>
            </button>
          </div>
        </div>
      </article>

      {/* Specific Bike Enquiry Modal (submits with source: "inventory_card") */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0A0A0A]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Specific Bike Enquiry"
        >
          <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto border border-[#A5A5A5]/35 bg-[#18181B] p-6 text-white shadow-2xl sm:p-8">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#D7192D]" />

            <div className="flex items-start justify-between gap-4 border-b border-[#A5A5A5]/20 pb-5">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D7192D]">
                  REVCO Bespoke Sourcing
                </span>
                <h2 className="mt-1.5 font-display text-2xl font-semibold text-white">
                  Request a Specific Superbike
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#A5A5A5]">
                  Tell us the exact machine you&apos;re looking for and our concierge team will get
                  in touch directly.
                </p>
              </div>

              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Close modal"
                className="border border-[#A5A5A5]/35 p-2 text-[#A5A5A5] transition-colors hover:border-white hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {success ? (
              <div className="mt-6 space-y-5">
                <div className="border border-white/15 bg-white/5 p-6">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-6 w-6 text-[#D7192D]" />
                    <h3 className="font-display text-xl font-semibold text-white">
                      Specific Bike Enquiry Received
                    </h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#D2D2D5]">
                    Thank you! Your specific motorcycle requirement has been logged with the REVCO
                    concierge team, and we will reach out shortly.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={buildWhatsAppLink(
                      `Hello REVCO,\n\nI just submitted a specific bike enquiry for: ${form.desired_bike || "a specific superbike"}.\nName: ${form.customer_name}\nDetails: ${form.message}`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 bg-[#D7192D] px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-[#0A0A0A]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Also Chat on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="border border-[#A5A5A5]/45 px-6 py-3.5 font-mono text-[11px] uppercase tracking-[0.2em] text-white transition-colors hover:border-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
                    Desired Bike (Brand, Model &amp; Year) *
                  </label>
                  <input
                    required
                    suppressHydrationWarning
                    type="text"
                    placeholder="e.g. 2024 Ducati Panigale V4 S or Suzuki Hayabusa"
                    value={form.desired_bike}
                    onChange={(e) => setForm({ ...form, desired_bike: e.target.value })}
                    className="mt-2 w-full border border-[#A5A5A5]/30 bg-[#242424] px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5]/60 focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
                    Full Name *
                  </label>
                  <input
                    required
                    suppressHydrationWarning
                    type="text"
                    placeholder="Your name"
                    value={form.customer_name}
                    onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    className="mt-2 w-full border border-[#A5A5A5]/30 bg-[#242424] px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5]/60 focus:border-white focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
                      Mobile Number *
                    </label>
                    <input
                      required
                      suppressHydrationWarning
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="mt-2 w-full border border-[#A5A5A5]/30 bg-[#242424] px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5]/60 focus:border-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
                      Email Address *
                    </label>
                    <input
                      required
                      suppressHydrationWarning
                      type="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="mt-2 w-full border border-[#A5A5A5]/30 bg-[#242424] px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5]/60 focus:border-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
                    Specific Requirements (Budget, Colour, City, KMs) *
                  </label>
                  <textarea
                    required
                    suppressHydrationWarning
                    rows={3}
                    placeholder="Share your preferred year, colour, odometer range, budget, or location..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="mt-2 w-full border border-[#A5A5A5]/30 bg-[#242424] px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5]/60 focus:border-white focus:outline-none"
                  />
                </div>

                {error && <p className="text-xs text-[#D7192D]">{error}</p>}

                <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                  <button
                    type="submit"
                    suppressHydrationWarning
                    disabled={submitting}
                    className="flex-1 bg-[#D7192D] py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-white transition-colors hover:bg-white hover:text-[#0A0A0A] disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? "Sending Request..." : "Submit Specific Bike Enquiry"}
                  </button>

                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 border border-[#A5A5A5]/45 px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#D7192D]" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
