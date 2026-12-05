"use client";

import React, { useState } from "react";
import { Star, Trash2, Upload, X } from "lucide-react";
import type { AvailabilityStatus, Motorcycle } from "@/types/revco";
import {
  CONDITION_OPTIONS,
  INSPECTION_STATUS_OPTIONS,
  SUPERBIKE_BRANDS,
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

  const [form, setForm] = useState({
    brand: initial?.brand || "Suzuki",
    model: initial?.model || "",
    year: String(initial?.year || new Date().getFullYear()),
    engine_cc: String(initial?.engine_cc || ""),
    kilometres: String(initial?.kilometres || ""),
    owners: String(initial?.owners || 1),
    registration_number: initial?.registration_number || "",
    registration_state: initial?.registration_state || "",
    colour: initial?.colour || "",
    condition: initial?.condition || CONDITION_OPTIONS[1],
    asking_price: String(initial?.asking_price || ""),
    description: initial?.description || "",
    inspection_status: initial?.inspection_status || INSPECTION_STATUS_OPTIONS[0],
    inspection_notes: initial?.inspection_notes || "",
    availability_status: (initial?.availability_status || "available") as AvailabilityStatus,
    is_published: initial ? initial.is_published : true,
    is_featured: initial ? initial.is_featured : false,
  });

  const [images, setImages] = useState<ImageDraft[]>(
    initial?.images.map((img) => ({
      url: img.url,
      alt_text: img.alt_text,
      is_primary: img.is_primary,
    })) || []
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = {
        ...form,
        year: Number(form.year),
        engine_cc: Number(form.engine_cc),
        kilometres: Number(form.kilometres),
        owners: Number(form.owners),
        asking_price: Number(form.asking_price),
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
      if (!res.ok) throw new Error(data.error || "Failed to save motorcycle");
      onSaved(data.motorcycle);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save motorcycle.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border border-[#A5A5A5]/40 bg-white p-6 sm:p-8">
      <div className="flex items-center justify-between border-b border-[#A5A5A5]/30 pb-5">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#D7192D]">
            {isEdit ? "Update Inventory Record" : "New Superbike Listing"}
          </span>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#111111]">
            {isEdit ? `Edit ${initial!.year} ${initial!.brand} ${initial!.model}` : "Add Motorcycle"}
          </h2>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 border border-[#A5A5A5]/45 px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#111111] hover:border-[#111111] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
          <span>Cancel</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Brand *
            </label>
            <input
              list="revco-brand-list"
              required
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
            <datalist id="revco-brand-list">
              {SUPERBIKE_BRANDS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Model *
            </label>
            <input
              required
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              placeholder="e.g. Panigale V4 S"
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Manufacturing Year *
            </label>
            <input
              required
              type="number"
              min={1990}
              max={2030}
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Engine CC *
            </label>
            <input
              required
              type="number"
              min={100}
              max={3000}
              value={form.engine_cc}
              onChange={(e) => setForm({ ...form, engine_cc: e.target.value })}
              placeholder="e.g. 1103"
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Kilometres Driven *
            </label>
            <input
              required
              type="number"
              min={0}
              value={form.kilometres}
              onChange={(e) => setForm({ ...form, kilometres: e.target.value })}
              placeholder="e.g. 2400"
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Previous Owners *
            </label>
            <input
              required
              type="number"
              min={1}
              max={15}
              value={form.owners}
              onChange={(e) => setForm({ ...form, owners: e.target.value })}
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Registration Number
            </label>
            <input
              value={form.registration_number}
              onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
              placeholder="e.g. TS 09 XX 1234"
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Registration State
            </label>
            <input
              value={form.registration_state}
              onChange={(e) => setForm({ ...form, registration_state: e.target.value })}
              placeholder="e.g. Telangana"
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Colour *
            </label>
            <input
              required
              value={form.colour}
              onChange={(e) => setForm({ ...form, colour: e.target.value })}
              placeholder="e.g. Matte Black / Silver"
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Condition *
            </label>
            <select
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
              className="mt-1.5 w-full border border-[#A5A5A5]/50 bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            >
              {CONDITION_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Asking Price (INR ₹) *
            </label>
            <input
              required
              type="number"
              min={10000}
              value={form.asking_price}
              onChange={(e) => setForm({ ...form, asking_price: e.target.value })}
              placeholder="e.g. 2450000"
              className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Availability Status *
            </label>
            <select
              value={form.availability_status}
              onChange={(e) =>
                setForm({ ...form, availability_status: e.target.value as AvailabilityStatus })
              }
              className="mt-1.5 w-full border border-[#A5A5A5]/50 bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            >
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="sold">Sold</option>
            </select>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
              Inspection Status
            </label>
            <select
              value={form.inspection_status}
              onChange={(e) => setForm({ ...form, inspection_status: e.target.value })}
              className="mt-1.5 w-full border border-[#A5A5A5]/50 bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            >
              {INSPECTION_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-end gap-6 pb-2">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#111111]">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                className="h-4 w-4 accent-[#D7192D]"
              />
              <span>Published on Website</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#111111]">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                className="h-4 w-4 accent-[#D7192D]"
              />
              <span>Featured on Homepage</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
            Inspection Notes (Displayed transparently on Bike Details)
          </label>
          <textarea
            rows={2}
            value={form.inspection_notes}
            onChange={(e) => setForm({ ...form, inspection_notes: e.target.value })}
            placeholder="Record factual inspection findings, service verification, and tire/brake status..."
            className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
            Editorial Description *
          </label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe provenance, factory equipment, accessories, and condition..."
            className="mt-1.5 w-full border border-[#A5A5A5]/50 px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
          />
        </div>

        {/* Multi-image Upload */}
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
            Motorcycle Photographs
          </label>
          <label className="mt-2 flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#A5A5A5] bg-[#F8F8F9] p-6 text-center hover:border-[#111111]">
            <Upload className="h-5 w-5 text-[#D7192D]" />
            <span className="mt-2 font-mono text-xs uppercase tracking-[0.2em] text-[#111111]">
              {uploading ? "Uploading Images..." : "Upload High-Resolution Photographs"}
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
                    img.is_primary ? "border-[#D7192D] ring-1 ring-[#D7192D]" : "border-[#A5A5A5]/40"
                  }`}
                >
                  <img src={img.url} alt={img.alt_text} className="h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-[#111111]/85 px-2 py-1.5 text-[10px] text-white">
                    <button
                      type="button"
                      onClick={() => setPrimary(idx)}
                      className="inline-flex items-center gap-1 font-mono uppercase tracking-wider hover:text-[#D7192D] cursor-pointer"
                    >
                      <Star
                        className={`h-3 w-3 ${img.is_primary ? "fill-[#D7192D] text-[#D7192D]" : ""}`}
                      />
                      {img.is_primary ? "Primary" : "Set Primary"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="text-[#A5A5A5] hover:text-[#D7192D] cursor-pointer"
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
          <div className="border border-[#D7192D] bg-[#D7192D]/5 px-4 py-3 text-xs text-[#D7192D]">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-[#A5A5A5]/30 pt-6">
          <button
            type="button"
            onClick={onCancel}
            className="border border-[#A5A5A5]/50 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#111111] hover:border-[#111111] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="bg-[#111111] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-white transition-colors hover:bg-[#D7192D] disabled:opacity-50 cursor-pointer"
          >
            {saving
              ? "Saving..."
              : isEdit
                ? "Save Changes"
                : form.is_published
                  ? "Publish Motorcycle"
                  : "Save Draft"}
          </button>
        </div>
      </form>
    </div>
  );
}
