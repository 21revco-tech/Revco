"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Trash2, Upload } from "lucide-react";
import {
  CONDITION_OPTIONS,
  FUEL_TYPE_OPTIONS,
  PREFERRED_CONTACT_METHODS,
  SUPERBIKE_BRANDS,
  TRANSMISSION_OPTIONS,
} from "@/lib/constants";
import type { PreferredContactMethod } from "@/types/revco";

const ALLOWED_CLIENT_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;

export function SellBikeForm() {
  const router = useRouter();
  const currentYear = new Date().getFullYear();

  const [form, setForm] = useState({
    // Section A: Seller Personal Information
    seller_name: "",
    email: "",
    phone: "",
    alternate_number: "",
    city: "",
    state: "",
    address: "",
    preferred_contact_method: "Phone Call" as PreferredContactMethod,
    best_time_to_contact: "",
    // Section B: Bike Information
    brand: "Suzuki",
    model: "",
    year: String(currentYear),
    registration_year: String(currentYear),
    engine_cc: "",
    kilometres: "",
    fuel_type: FUEL_TYPE_OPTIONS[0] as string,
    transmission: TRANSMISSION_OPTIONS[0] as string,
    owners: "1",
    registration_number: "",
    expected_price: "",
    insurance_validity: "",
    condition: CONDITION_OPTIONS[1] as string,
    // Section C: Additional Bike Information
    description: "",
  });

  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const selected = Array.from(files);
    for (const file of selected) {
      if (!ALLOWED_CLIENT_TYPES.includes(file.type)) {
        setError(`Unsupported format for "${file.name}". Only JPG, PNG, and WEBP are allowed.`);
        return;
      }
      if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
        setError(`"${file.name}" exceeds the 8 MB image size limit.`);
        return;
      }
    }

    if (imageUrls.length + selected.length > 10) {
      setError("You can upload a maximum of 10 photographs.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("folder", "submissions");
      selected.forEach((f) => fd.append("files", f));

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

  const validateClientForm = (): string | null => {
    if (form.seller_name.trim().length < 2) return "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return "Please enter a valid email address.";
    }
    const primaryDigits = form.phone.replace(/[^0-9]/g, "");
    if (primaryDigits.length < 10 || primaryDigits.length > 15) {
      return "Please enter a valid 10–15 digit primary mobile number.";
    }
    if (form.alternate_number.trim()) {
      const altDigits = form.alternate_number.replace(/[^0-9]/g, "");
      if (altDigits.length < 10 || altDigits.length > 15) {
        return "Alternate contact number must be 10–15 digits.";
      }
    }
    if (form.city.trim().length < 2) return "Please enter your city.";
    if (form.model.trim().length < 1) return "Please enter the bike model.";

    const mfgYear = Number(form.year);
    if (!Number.isInteger(mfgYear) || mfgYear < 1990 || mfgYear > 2030) {
      return "Please enter a valid manufacturing year (1990–2030).";
    }
    if (form.registration_year.trim()) {
      const regYear = Number(form.registration_year);
      if (!Number.isInteger(regYear) || regYear < 1990 || regYear > 2030) {
        return "Please enter a valid registration year (1990–2030).";
      }
    }
    const cc = Number(form.engine_cc);
    if (!Number.isFinite(cc) || cc < 100 || cc > 3000) {
      return "Please enter a valid engine capacity (100–3000 CC).";
    }
    const km = Number(form.kilometres);
    if (!Number.isFinite(km) || km < 0) {
      return "Please enter valid kilometres driven.";
    }
    const owners = Number(form.owners);
    if (!Number.isInteger(owners) || owners < 1 || owners > 15) {
      return "Number of previous owners must be between 1 and 15.";
    }
    if (form.registration_number.trim().length < 2) {
      return "Please enter the bike registration number.";
    }
    const price = Number(form.expected_price);
    if (!Number.isFinite(price) || price < 10000) {
      return "Please enter a valid expected selling price (minimum ₹10,000).";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clientError = validateClientForm();
    if (clientError) {
      setError(clientError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          year: Number(form.year),
          registration_year: form.registration_year ? Number(form.registration_year) : null,
          engine_cc: Number(form.engine_cc),
          kilometres: Number(form.kilometres),
          owners: Number(form.owners),
          expected_price: Number(form.expected_price),
          registration_details: `${form.registration_number} (${[form.city, form.state].filter(Boolean).join(", ")})`,
          image_urls: imageUrls,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit your enquiry");

      const ref = encodeURIComponent(data.reference_code || "");
      router.push(`/sell/thank-you?ref=${ref}&submitted=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed. Please check all fields.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-2 w-full border border-[#A5A5A5]/30 bg-[#111111] px-4 py-3 text-sm text-white placeholder:text-[#A5A5A5]/55 focus:border-white focus:bg-[#18181A] focus:outline-none";
  const labelClass = "block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-12 border border-[#A5A5A5]/30 bg-[#1C1C1C] p-7 text-white sm:p-12"
    >
      {/* Private Review Notice */}
      <div className="flex items-start gap-4 border-l-2 border-[#E31837] bg-[#111111] p-5">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#E31837]" />
        <p className="text-xs leading-relaxed text-[#D2D2D5] sm:text-sm">
          <strong className="font-semibold text-white">Private Enquiry Only:</strong> Submitted
          motorcycles are treated strictly as private enquiries for REVCO administrator review and
          are never published automatically.
        </p>
      </div>

      {/* SECTION A: SELLER PERSONAL INFORMATION */}
      <div>
        <div className="border-b border-[#A5A5A5]/25 pb-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E31837]">
            Section A
          </span>
          <h2 className="mt-1 font-display text-xl font-semibold text-white">
            Seller Personal Information
          </h2>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
            <label className={labelClass}>Gmail / Email Address *</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@gmail.com"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Primary Mobile Number *</label>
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
            <label className={labelClass}>Alternate Contact Number (Optional)</label>
            <input
              type="tel"
              value={form.alternate_number}
              onChange={(e) => setForm({ ...form, alternate_number: e.target.value })}
              placeholder="+91 98XXX XXXXX"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>City *</label>
            <input
              required
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Hyderabad"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>State</label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              placeholder="e.g. Telangana"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Preferred Contact Method *</label>
            <select
              value={form.preferred_contact_method}
              onChange={(e) =>
                setForm({
                  ...form,
                  preferred_contact_method: e.target.value as PreferredContactMethod,
                })
              }
              className={inputClass}
            >
              {PREFERRED_CONTACT_METHODS.map((method) => (
                <option key={method} value={method} className="bg-[#111111] text-white">
                  {method}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Best Time to Contact (Optional)</label>
            <input
              type="text"
              value={form.best_time_to_contact}
              onChange={(e) => setForm({ ...form, best_time_to_contact: e.target.value })}
              placeholder="e.g. Weekdays 11 AM – 5 PM"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className={labelClass}>Complete Address (Optional)</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Street, area, landmark, PIN code"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* SECTION B: BIKE INFORMATION */}
      <div>
        <div className="border-b border-[#A5A5A5]/25 pb-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E31837]">
            Section B
          </span>
          <h2 className="mt-1 font-display text-xl font-semibold text-white">
            Bike Information
          </h2>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={labelClass}>Bike Manufacturer / Brand *</label>
            <select
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className={inputClass}
            >
              {SUPERBIKE_BRANDS.map((b) => (
                <option key={b} value={b} className="bg-[#111111] text-white">
                  {b}
                </option>
              ))}
              <option value="Other" className="bg-[#111111] text-white">
                Other Marque
              </option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Bike Model *</label>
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
            <label className={labelClass}>Registration Year</label>
            <input
              type="number"
              min={1990}
              max={2030}
              value={form.registration_year}
              onChange={(e) => setForm({ ...form, registration_year: e.target.value })}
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
            <label className={labelClass}>Fuel Type *</label>
            <select
              value={form.fuel_type}
              onChange={(e) => setForm({ ...form, fuel_type: e.target.value })}
              className={inputClass}
            >
              {FUEL_TYPE_OPTIONS.map((ft) => (
                <option key={ft} value={ft} className="bg-[#111111] text-white">
                  {ft}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Transmission Type *</label>
            <select
              value={form.transmission}
              onChange={(e) => setForm({ ...form, transmission: e.target.value })}
              className={inputClass}
            >
              {TRANSMISSION_OPTIONS.map((tr) => (
                <option key={tr} value={tr} className="bg-[#111111] text-white">
                  {tr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Number of Previous Owners *</label>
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
            <label className={labelClass}>Registration Number *</label>
            <input
              required
              type="text"
              value={form.registration_number}
              onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
              placeholder="e.g. TS 09 XX 1234"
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
            <label className={labelClass}>Insurance Validity</label>
            <input
              type="text"
              value={form.insurance_validity}
              onChange={(e) => setForm({ ...form, insurance_validity: e.target.value })}
              placeholder="e.g. Comprehensive till Dec 2027"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className={labelClass}>Bike Condition *</label>
            <select
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
              className={inputClass}
            >
              {CONDITION_OPTIONS.map((c) => (
                <option key={c} value={c} className="bg-[#111111] text-white">
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* SECTION C: ADDITIONAL BIKE INFORMATION */}
      <div>
        <div className="border-b border-[#A5A5A5]/25 pb-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E31837]">
            Section C
          </span>
          <h2 className="mt-1 font-display text-xl font-semibold text-white">
            Additional Bike Information &amp; Photographs
          </h2>
        </div>

        <div className="mt-6">
          <label className={labelClass}>Additional Description (Service History, Upgrades &amp; Notes)</label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Share authorized service history, aftermarket exhaust or carbon upgrades, tyre condition, keys, and any notable details..."
            className={inputClass}
          />
        </div>

        <div className="mt-6">
          <label className={labelClass}>
            Upload Bike Images (Multiple JPG, PNG, WEBP — Max 8 MB each)
          </label>
          <label className="mt-2 flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#A5A5A5]/45 bg-[#111111] p-8 text-center transition-colors hover:border-white">
            <Upload className="h-6 w-6 text-[#E31837]" />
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
                  key={`${url}-${idx}`}
                  className="group relative aspect-[4/3] overflow-hidden border border-[#A5A5A5]/40 bg-[#111111]"
                >
                  <img
                    src={url}
                    alt={`Uploaded bike view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute right-2 top-2 bg-[#111111]/85 p-1.5 text-white hover:bg-[#E31837] cursor-pointer"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="border border-[#E31837] bg-[#E31837]/15 px-5 py-3.5 text-sm text-white">
          {error}
        </div>
      )}

      <div className="flex flex-col items-start justify-between gap-4 border-t border-[#A5A5A5]/25 pt-6 sm:flex-row sm:items-center">
        <p className="text-xs text-[#A5A5A5]">
          Submitted information is kept strictly confidential and reviewed only by REVCO
          administrators.
        </p>
        <button
          type="submit"
          disabled={submitting || uploading}
          className="w-full bg-white px-10 py-4 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#111111] transition-colors hover:bg-[#E31837] hover:text-white disabled:opacity-50 sm:w-auto cursor-pointer"
        >
          {submitting ? "Submitting Enquiry..." : "Submit Sell Bike Enquiry"}
        </button>
      </div>
    </form>
  );
}
