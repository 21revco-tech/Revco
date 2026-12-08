"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";

export function ContactForm() {
  const [form, setForm] = useState({
    customer_name: "",
    phone: "",
    email: "",
    subject: "General Concierge Enquiry",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          motorcycle_id: null,
          motorcycle_label: form.subject,
          customer_name: form.customer_name,
          phone: form.phone,
          email: form.email,
          message: form.message,
          source: "contact_page",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to send message");
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-2 w-full border border-[#A5A5A5]/30 bg-[#242424] px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5]/60 focus:border-white focus:bg-[#1B1B1E] focus:outline-none";
  const labelClass = "block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]";

  if (success) {
    return (
      <div className="border border-[#A5A5A5]/35 bg-[#1B1B1E] p-10 text-white">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 text-[#D7192D]" />
          <h3 className="font-display text-2xl font-semibold text-white">Message Received</h3>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#D2D2D5]">
          Thank you for reaching out to REVCO. Your enquiry has been recorded in our concierge
          desk, and a team member will respond promptly.
        </p>
        <button
          type="button"
          onClick={() => {
            setSuccess(false);
            setForm({
              customer_name: "",
              phone: "",
              email: "",
              subject: "General Concierge Enquiry",
              message: "",
            });
          }}
          className="mt-6 border border-[#A5A5A5]/50 px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A] cursor-pointer"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 border border-[#A5A5A5]/30 bg-[#1B1B1E] p-8 text-white sm:p-10"
    >
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#D7192D]">
          Direct Message
        </span>
        <h2 className="mt-2 font-display text-2xl font-semibold text-white">
          Send a Concierge Enquiry
        </h2>
      </div>

      <div>
        <label className={labelClass}>Full Name *</label>
        <input
          required
          suppressHydrationWarning
          type="text"
          value={form.customer_name}
          onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
          className={inputClass}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Phone Number *</label>
          <input
            required
            suppressHydrationWarning
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Email Address *</label>
          <input
            required
            suppressHydrationWarning
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Topic</label>
        <select
          suppressHydrationWarning
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          className={inputClass}
        >
          <option className="bg-[#1B1B1E] text-white">General Concierge Enquiry</option>
          <option className="bg-[#1B1B1E] text-white">Upcoming Collection Launch Updates</option>
          <option className="bg-[#1B1B1E] text-white">Bespoke Superbike Sourcing Request</option>
          <option className="bg-[#1B1B1E] text-white">Seller Consignment Inquiry</option>
        </select>
      </div>

      <div>
        <label className={labelClass}>Message *</label>
        <textarea
          required
          suppressHydrationWarning
          rows={4}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          placeholder="Tell us how the REVCO team can assist you..."
          className={inputClass}
        />
      </div>

      {error && <p className="text-xs text-[#D7192D]">{error}</p>}

      <button
        type="submit"
        suppressHydrationWarning
        disabled={submitting}
        className="w-full bg-white py-4 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] transition-colors hover:bg-[#D7192D] hover:text-white disabled:opacity-50 cursor-pointer"
      >
        {submitting ? "Sending Enquiry..." : "Send Enquiry"}
      </button>
    </form>
  );
}
