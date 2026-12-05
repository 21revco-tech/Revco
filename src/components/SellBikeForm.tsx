"use client";

import React, { useState } from "react";
import { CheckCircle2, ShieldAlert, Trash2, Upload } from "lucide-react";
import { CONDITION_OPTIONS, SUPERBIKE_BRANDS } from "@/lib/constants";

export function SellBikeForm() {
  const [form, setForm] = useState({
    seller_name: "",
    phone: "",
    email: "",
    brand: "Suzuki",
    model: "",
    year: String(new Date().getFullYear()),
    engine_cc: "",
    kilometres: "",
    owners: "1",
    expected_price: "",
    registration_details: "",
    condition: CONDITION_OPTIONS[1] as string,
    description: "",
  });

  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [referenceCode, setReferenceCode] = useState<string | null>(null);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("folder", "submissions");
      Array.from(files).forEach((f) => fd.append("files", f));

      const res = await fetch("/api/uploads", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Image upload failed");
      const newUrls = (data.files as Array<{ url: string }>).map((f) => f.url);
      setImageUrls((prev) => [...prev, ...newUrls].slice(0, 10));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload photographs.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          year: Number(form.year),
          engine_cc: Number(form.engine_cc),
          kilometres: Number(form.kilometres),
          owners: Number(form.owners),
          expected_price: Number(form.expected_price),
          image_urls: imageUrls,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit your request");
      setReferenceCode(data.reference_code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed. Please check all fields.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-2 w-full border border-[#A5A5A5]/30 bg-[#242424] px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5]/60 focus:border-white focus:bg-[#1B1B1E] focus:outline-none";
  const labelClass = "block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]";

  if (referenceCode) {
    return (
      <div className="border border-[#A5A5A5]/35 bg-[#1B1B1E] p-10 text-center text-white sm:p-14">
        <div className="mx-auto flex h-14 w-14 items-center justify-center border border-[#A5A5A5]/30 bg-[#0A0A0A]">
          <CheckCircle2 className="h-7 w-7 text-[#D7192D]" />
        </div>
        <p className="mt-6 font-mono text-xs uppercase tracking-[0.28em] text-[#D7192D]">
          Submission Received
        </p>
        <h2 className="mt-3 font-display text-3xl font-semibold text-white">
          Thank You for Choosing REVCO
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#D2D2D5]">
          Your motorcycle details have been securely logged for private review by our acquisition
          team. Please retain your submission reference below. Our specialists will contact you to
          discuss inspection and valuation.
        </p>

        <div className="mx-auto mt-8 inline-block border border-[#A5A5A5]/45 bg-[#242424] px-8 py-4">
          <span className="block font-mono text-[10px] uppercase tracking-[0.26em] text-[#A5A5A5]">
            Submission Reference
          </span>
          <span className="mt-1 block font-mono text-2xl font-semibold tracking-wider text-white">
            {referenceCode}
          </span>
        </div>

        <div className="mt-8">
          <button
            type="button"
            onClick={() => {
              setReferenceCode(null);
              setImageUrls([]);
              setForm({
                ...form,
                model: "",
                engine_cc: "",
                kilometres: "",
                expected_price: "",
                registration_details: "",
                description: "",
              });
            }}
            className="border border-[#A5A5A5]/50 px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-white transition-colors hover:border-white hover:bg-white hover:text-[#0A0A0A] cursor-pointer"
          >
            Submit Another Motorcycle
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-10 border border-[#A5A5A5]/30 bg-[#1B1B1E] p-7 text-white sm:p-12"
    >
      {/* Private Review Notice */}
      <div className="flex items-start gap-4 border-l-2 border-[#D7192D] bg-[#242424] p-5">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#D7192D]" />
        <p className="text-xs leading-relaxed text-[#D2D2D5] sm:text-sm">
          <strong className="font-semibold text-white">Private Review Only:</strong> To protect the
          exclusivity of REVCO, seller submissions are never published automatically. Every
          motorcycle is personally evaluated by our team.
        </p>
      </div>

      {/* Section 1: Seller Details */}
      <div>
        <h2 className="border-b border-[#A5A5A5]/25 pb-3 font-mono text-xs uppercase tracking-[0.26em] text-[#D2D2D5]">
          01 / Seller Information
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Seller Full Name *</label>
            <input
              required
              type="text"
              value={form.seller_name}
              onChange={(e) => setForm({ ...form, seller_name: e.target.value })}
              placeholder="Your full name"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone Number *</label>
            <input
              required
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98XXX XXXXX"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Email Address *</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@domain.com"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Section 2: Motorcycle Specifications */}
      <div>
        <h2 className="border-b border-[#A5A5A5]/25 pb-3 font-mono text-xs uppercase tracking-[0.26em] text-[#D2D2D5]">
          02 / Motorcycle Details
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={labelClass}>Brand *</label>
            <select
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className={inputClass}
            >
              {SUPERBIKE_BRANDS.map((b) => (
                <option key={b} value={b} className="bg-[#1B1B1E] text-white">
                  {b}
                </option>
              ))}
              <option value="Other" className="bg-[#1B1B1E] text-white">
                Other Marque
              </option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Model *</label>
            <input
              required
              type="text"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              placeholder="e.g. Hayabusa GSX1300R"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Manufacturing Year *</label>
            <input
              required
              type="number"
              min={1990}
              max={2030}
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Engine Capacity (CC) *</label>
            <input
              required
              type="number"
              min={100}
              max={3000}
              value={form.engine_cc}
              onChange={(e) => setForm({ ...form, engine_cc: e.target.value })}
              placeholder="e.g. 1340"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Kilometres Driven *</label>
            <input
              required
              type="number"
              min={0}
              value={form.kilometres}
              onChange={(e) => setForm({ ...form, kilometres: e.target.value })}
              placeholder="e.g. 4200"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Number of Owners *</label>
            <input
              required
              type="number"
              min={1}
              max={15}
              value={form.owners}
              onChange={(e) => setForm({ ...form, owners: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Expected Selling Price (INR ₹) *</label>
            <input
              required
              type="number"
              min={10000}
              value={form.expected_price}
              onChange={(e) => setForm({ ...form, expected_price: e.target.value })}
              placeholder="e.g. 1650000"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Registration Details (State / RTO) *</label>
            <input
              required
              type="text"
              value={form.registration_details}
              onChange={(e) => setForm({ ...form, registration_details: e.target.value })}
              placeholder="e.g. TS 09 — Hyderabad Registered"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Overall Condition *</label>
            <select
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
              className={inputClass}
            >
              {CONDITION_OPTIONS.map((c) => (
                <option key={c} value={c} className="bg-[#1B1B1E] text-white">
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5">
          <label className={labelClass}>Description, Service History &amp; Upgrades *</label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Share authorized service history, exhaust/carbon upgrades, tire condition, insurance status, and any notable details..."
            className={inputClass}
          />
        </div>
      </div>

      {/* Section 3: Photographs */}
      <div>
        <h2 className="border-b border-[#A5A5A5]/25 pb-3 font-mono text-xs uppercase tracking-[0.26em] text-[#D2D2D5]">
          03 / Motorcycle Photographs (JPG, PNG, WEBP — Max 8MB each)
        </h2>

        <label className="mt-5 flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#A5A5A5]/45 bg-[#242424] p-8 text-center transition-colors hover:border-white">
          <Upload className="h-6 w-6 text-[#D7192D]" />
          <span className="mt-3 font-mono text-xs uppercase tracking-[0.2em] text-white">
            {uploading ? "Uploading Photographs..." : "Click to Upload Multiple Bike Photos"}
          </span>
          <span className="mt-1 text-xs text-[#A5A5A5]">
            Front, side profile, rear, odometer reading, and close-ups (up to 10 photos)
          </span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading}
            onChange={(e) => handleUploadFiles(e.target.files)}
            className="hidden"
          />
        </label>

        {imageUrls.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {imageUrls.map((url, idx) => (
              <div
                key={url}
                className="group relative aspect-[4/3] overflow-hidden border border-[#A5A5A5]/40 bg-[#0A0A0A]"
              >
                <img src={url} alt={`Uploaded bike view ${idx + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute right-2 top-2 bg-[#0A0A0A]/85 p-1.5 text-white hover:bg-[#D7192D] cursor-pointer"
                  aria-label="Remove image"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="border border-[#D7192D] bg-[#D7192D]/15 px-5 py-3.5 text-sm text-white">
          {error}
        </div>
      )}

      <div className="flex flex-col items-start justify-between gap-4 border-t border-[#A5A5A5]/25 pt-6 sm:flex-row sm:items-center">
        <p className="text-xs text-[#A5A5A5]">
          Submitted information is kept strictly confidential and visible only to REVCO
          administrators.
        </p>
        <button
          type="submit"
          disabled={submitting || uploading}
          className="w-full bg-white px-10 py-4 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] transition-colors hover:bg-[#D7192D] hover:text-white disabled:opacity-50 sm:w-auto cursor-pointer"
        >
          {submitting ? "Submitting Request..." : "Submit For REVCO Review"}
        </button>
      </div>
    </form>
  );
}
