"use client";

import React, { useState } from "react";
import { Star, Trash2, Upload, X } from "lucide-react";
import type { AvailabilityStatus, BikeStatus, Motorcycle } from "@/types/revco";
import {
  CONDITION_OPTIONS,
  FUEL_TYPE_OPTIONS,
  SUPERBIKE_BRANDS,
  TRANSMISSION_OPTIONS,
} from "@/lib/constants";

interface ImageDraft {
  url: string;
  alt_text: string;
  is_primary: boolean;
}

interface MotorcycleFormProps {
  initial?: Motorcycle | null;
  onSaved: (bike: Motorcycle) => void;
  onCancel: () => void;
}

export function MotorcycleForm({ initial, onSaved, onCancel }: MotorcycleFormProps) {
  const isEdit = Boolean(initial);
  const currentYear = new Date().getFullYear();

  const [form, setForm] = useState({
    brand: initial?.brand || "Suzuki",
    model: initial?.model || "",
    year: String(initial?.year || currentYear),
    registration_year: initial?.registration_year ? String(initial.registration_year) : String(currentYear),
    engine_cc: String(initial?.engine_cc || ""),
    kilometres: String(initial?.kilometres ?? ""),
    fuel_type: initial?.fuel_type || FUEL_TYPE_OPTIONS[0],
    transmission: initial?.transmission || TRANSMISSION_OPTIONS[0],
    owners: String(initial?.owners || 1),
    asking_price: String(initial?.asking_price || ""),
    availability_status: (initial?.availability_status || "available") as AvailabilityStatus,
    registration_location: initial?.registration_location || initial?.registration_state || "",
    registration_number: initial?.registration_number || "",
    insurance_validity: initial?.insurance_validity || "",
    condition: initial?.condition || CONDITION_OPTIONS[1],
    service_history: initial?.service_history || "",
    additional_specifications: initial?.additional_specifications || initial?.colour || "",
    description: initial?.description || "",
    status: (initial?.status || "DRAFT") as BikeStatus,
  });

  const [images, setImages] = useState<ImageDraft[]>(
    initial?.images.map((img) => ({
      url: img.url,
      alt_text: img.alt_text,
      is_primary: img.is_primary,
    })) || []
  );

  const [uploading, setUploading] = useState(false);
  const [savingStatus, setSavingStatus] = useState<BikeStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("folder", "motorcycles");
      Array.from(files).forEach((f) => fd.append("files", f));
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      const uploaded = (data.files as Array<{ url: string }>).map((f, idx) => ({
        url: f.url,
        alt_text: `${form.year} ${form.brand} ${form.model}`.trim(),
        is_primary: images.length === 0 && idx === 0,
      }));
      setImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const setPrimary = (index: number) => {
    setImages((prev) => prev.map((img, i) => ({ ...img, is_primary: i === index })));
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((i) => i.is_primary)) {
        next[0].is_primary = true;
      }
      return next;
    });
  };

  const submitWithStatus = async (targetStatus: BikeStatus) => {
    setSavingStatus(targetStatus);
    setError(null);

    try {
      const primaryImg =
        images.find((i) => i.is_primary)?.url || images[0]?.url || "";

      const payload = {
        brand: form.brand,
        model: form.model,
        year: Number(form.year),
        registration_year: form.registration_year ? Number(form.registration_year) : null,
        engine_cc: Number(form.engine_cc),
        kilometres: Number(form.kilometres),
        fuel_type: form.fuel_type,
        transmission: form.transmission,
        owners: Number(form.owners),
        asking_price: Number(form.asking_price),
        availability_status: form.availability_status,
        registration_location: form.registration_location,
        registration_state: form.registration_location,
        registration_number: form.registration_number,
        insurance_validity: form.insurance_validity,
        condition: form.condition,
        service_history: form.service_history,
        additional_specifications: form.additional_specifications,
        colour: form.additional_specifications,
        description: form.description,
        primary_image: primaryImg,
        status: targetStatus,
        is_published: targetStatus === "PUBLISHED",
        images: images.map((img, idx) => ({
          url: img.url,
          alt_text: img.alt_text || `${form.year} ${form.brand} ${form.model}`,
          sort_order: idx,
          is_primary: img.is_primary || idx === 0,
        })),
      };

      const url = isEdit ? `/api/motorcycles/${initial!.id}` : "/api/motorcycles";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save bike");
      onSaved(data.motorcycle);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save bike.");
    } finally {
      setSavingStatus(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitWithStatus(form.status);
  };

  const inputClass =
    "mt-1.5 w-full border border-[#A5A5A5]/35 bg-[#111111] px-3.5 py-2.5 text-sm text-white placeholder:text-[#A5A5A5]/50 focus:border-white focus:outline-none";
  const labelClass = "block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]";

  return (
    <div className="border border-[#A5A5A5]/30 bg-[#1C1C1C] p-6 text-white sm:p-8">
      <div className="flex items-center justify-between border-b border-[#A5A5A5]/25 pb-5">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E31837]">
            {isEdit ? "Update Inventory Record" : "Add New Bike"}
          </span>
          <h2 className="mt-1 font-display text-2xl font-semibold text-white">
            {isEdit ? `Edit ${initial!.year} ${initial!.brand} ${initial!.model}` : "New Superbike Listing"}
          </h2>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 border border-[#A5A5A5]/40 px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-white hover:border-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
          <span>Cancel</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-8">
        {/* BASIC DETAILS */}
        <div>
          <h3 className="border-b border-[#A5A5A5]/20 pb-2 font-mono text-[11px] uppercase tracking-[0.24em] text-[#E31837]">
            Basic Details
          </h3>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={labelClass}>Manufacturer / Brand *</label>
              <input
                list="revco-brand-list"
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className={inputClass}
              />
              <datalist id="revco-brand-list">
                {SUPERBIKE_BRANDS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>

            <div>
              <label className={labelClass}>Model Name *</label>
              <input
                required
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
                placeholder="e.g. 2400"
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
                  <option key={ft} value={ft}>
                    {ft}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Transmission *</label>
              <select
                value={form.transmission}
                onChange={(e) => setForm({ ...form, transmission: e.target.value })}
                className={inputClass}
              >
                {TRANSMISSION_OPTIONS.map((tr) => (
                  <option key={tr} value={tr}>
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
          </div>
        </div>

        {/* PRICING */}
        <div>
          <h3 className="border-b border-[#A5A5A5]/20 pb-2 font-mono text-[11px] uppercase tracking-[0.24em] text-[#E31837]">
            Pricing
          </h3>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Asking Price (INR ₹) *</label>
              <input
                required
                type="number"
                min={10000}
                value={form.asking_price}
                onChange={(e) => setForm({ ...form, asking_price: e.target.value })}
                placeholder="e.g. 2450000"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Availability Status</label>
              <select
                value={form.availability_status}
                onChange={(e) =>
                  setForm({ ...form, availability_status: e.target.value as AvailabilityStatus })
                }
                className={inputClass}
              >
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </div>
          </div>
        </div>

        {/* ADDITIONAL INFORMATION */}
        <div>
          <h3 className="border-b border-[#A5A5A5]/20 pb-2 font-mono text-[11px] uppercase tracking-[0.24em] text-[#E31837]">
            Additional Information
          </h3>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Registration Location</label>
              <input
                value={form.registration_location}
                onChange={(e) => setForm({ ...form, registration_location: e.target.value })}
                placeholder="e.g. Hyderabad, Telangana (TS 09)"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Insurance Validity</label>
              <input
                value={form.insurance_validity}
                onChange={(e) => setForm({ ...form, insurance_validity: e.target.value })}
                placeholder="e.g. Comprehensive valid till Nov 2027"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Bike Condition *</label>
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
                className={inputClass}
              >
                {CONDITION_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Additional Specifications / Colour</label>
              <input
                value={form.additional_specifications}
                onChange={(e) => setForm({ ...form, additional_specifications: e.target.value })}
                placeholder="e.g. Matte Black / Akrapovic Exhaust / Brembo Stylema"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-5">
            <label className={labelClass}>Service History</label>
            <textarea
              rows={2}
              value={form.service_history}
              onChange={(e) => setForm({ ...form, service_history: e.target.value })}
              placeholder="Authorized dealership service logs, recent tyre/brake work, keys..."
              className={inputClass}
            />
          </div>

          <div className="mt-5">
            <label className={labelClass}>Description *</label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe provenance, factory equipment, upgrades, and condition..."
              className={inputClass}
            />
          </div>
        </div>

        {/* IMAGES */}
        <div>
          <h3 className="border-b border-[#A5A5A5]/20 pb-2 font-mono text-[11px] uppercase tracking-[0.24em] text-[#E31837]">
            Images &amp; Primary Display Image
          </h3>
          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#A5A5A5]/45 bg-[#111111] p-6 text-center hover:border-white">
            <Upload className="h-5 w-5 text-[#E31837]" />
            <span className="mt-2 font-mono text-xs uppercase tracking-[0.2em] text-white">
              {uploading ? "Uploading Images..." : "Upload Multiple Bike Photographs"}
            </span>
            <span className="mt-1 text-xs text-[#A5A5A5]">
              JPG, PNG, or WEBP (Max 8 MB each). Select one as Primary.
            </span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => handleUpload(e.target.files)}
              className="hidden"
            />
          </label>

          {images.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {images.map((img, idx) => (
                <div
                  key={`${img.url}-${idx}`}
                  className={`relative aspect-[4/3] overflow-hidden border bg-[#111111] ${
                    img.is_primary ? "border-[#E31837] ring-1 ring-[#E31837]" : "border-[#A5A5A5]/35"
                  }`}
                >
                  <img src={img.url} alt={img.alt_text} className="h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-[#111111]/90 px-2 py-1.5 text-[10px] text-white">
                    <button
                      type="button"
                      onClick={() => setPrimary(idx)}
                      className="inline-flex items-center gap-1 font-mono uppercase tracking-wider hover:text-[#E31837] cursor-pointer"
                    >
                      <Star
                        className={`h-3 w-3 ${img.is_primary ? "fill-[#E31837] text-[#E31837]" : ""}`}
                      />
                      {img.is_primary ? "Primary" : "Set Primary"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="text-[#A5A5A5] hover:text-[#E31837] cursor-pointer"
                      aria-label="Remove image"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="border border-[#E31837] bg-[#E31837]/15 px-4 py-3 text-xs text-white">
            {error}
          </div>
        )}

        {/* PUBLISHING CONTROLS */}
        <div className="flex flex-col gap-4 border-t border-[#A5A5A5]/25 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-[#A5A5A5]">
            Current Status:{" "}
            <span className="font-mono font-semibold text-white">{form.status}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="border border-[#A5A5A5]/45 px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white hover:border-white cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={savingStatus !== null || uploading}
              onClick={() => submitWithStatus("DRAFT")}
              className="border border-[#A5A5A5]/50 bg-[#111111] px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:border-white disabled:opacity-50 cursor-pointer"
            >
              {savingStatus === "DRAFT" ? "Saving..." : "Save as Draft"}
            </button>

            {isEdit && (
              <button
                type="button"
                disabled={savingStatus !== null || uploading}
                onClick={() => submitWithStatus("UNPUBLISHED")}
                className="border border-[#E31837]/60 bg-[#111111] px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#E31837] transition-colors hover:bg-[#E31837] hover:text-white disabled:opacity-50 cursor-pointer"
              >
                {savingStatus === "UNPUBLISHED" ? "Updating..." : "Unpublish Bike"}
              </button>
            )}

            <button
              type="button"
              disabled={savingStatus !== null || uploading}
              onClick={() => submitWithStatus("PUBLISHED")}
              className="bg-[#E31837] px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-[#111111] disabled:opacity-50 cursor-pointer"
            >
              {savingStatus === "PUBLISHED" ? "Publishing..." : "Publish Bike"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
