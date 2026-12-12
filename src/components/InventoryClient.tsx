"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import type { Motorcycle } from "@/types/revco";
import { BikeCard } from "./BikeCard";
import { SpecificBikeCard } from "./SpecificBikeCard";

interface InventoryClientProps {
  initialBikes: Motorcycle[];
  availableBrands: string[];
}

export function InventoryClient({ initialBikes, availableBrands }: InventoryClientProps) {
  const [bikes, setBikes] = useState<Motorcycle[]>(initialBikes);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const isFirstRender = useRef(true);

  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minYear, setMinYear] = useState("");
  const [minCc, setMinCc] = useState("");
  const [maxKm, setMaxKm] = useState("");
  const [availability, setAvailability] = useState("all");
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc">("newest");

  const availableCount = useMemo(
    () => bikes.filter((b) => b.availability_status === "available").length,
    [bikes]
  );

  const activeFilterCount = useMemo(() => {
    return [
      search,
      brand !== "all" ? brand : "",
      minPrice,
      maxPrice,
      minYear,
      minCc,
      maxKm,
      availability !== "all" ? availability : "",
    ].filter(Boolean).length;
  }, [search, brand, minPrice, maxPrice, minYear, minCc, maxKm, availability]);

  const fetchFiltered = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (brand !== "all") params.set("brand", brand);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (minYear) params.set("minYear", minYear);
      if (minCc) params.set("minCc", minCc);
      if (maxKm) params.set("maxKm", maxKm);
      if (availability !== "all") params.set("availability", availability);
      params.set("sort", sort);

      const res = await fetch(`/api/motorcycles?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load inventory");
      const data = await res.json();
      setBikes(data.motorcycles || []);
    } catch {
      setError("Unable to retrieve motorcycles right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [search, brand, minPrice, maxPrice, minYear, minCc, maxKm, availability, sort]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      fetchFiltered();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [fetchFiltered]);

  const resetFilters = () => {
    setSearch("");
    setBrand("all");
    setMinPrice("");
    setMaxPrice("");
    setMinYear("");
    setMinCc("");
    setMaxKm("");
    setAvailability("all");
    setSort("newest");
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-10 lg:py-16">
      {/* Top Search & Sort Bar */}
      <div className="flex flex-col gap-4 border border-[#A5A5A5]/25 bg-[#1C1C1C] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A5A5A5]" />
          <input
            type="text"
            suppressHydrationWarning
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search manufacturer, model, or location (e.g. Hayabusa, Ducati, S 1000 RR)..."
            className="w-full border border-[#A5A5A5]/30 bg-[#111111] py-3 pl-11 pr-4 text-sm text-white placeholder:text-[#A5A5A5]/70 focus:border-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setFiltersOpen((prev) => !prev)}
            className={`inline-flex items-center gap-2 border px-5 py-3 font-mono text-xs uppercase tracking-[0.18em] transition-colors cursor-pointer ${filtersOpen || activeFilterCount > 0
              ? "border-[#E31837] bg-[#E31837] text-white"
              : "border-[#A5A5A5]/35 bg-[#111111] text-white hover:border-white"
              }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}</span>
          </button>

          <select
            aria-label="Sort motorcycles"
            suppressHydrationWarning
            value={sort}
            onChange={(e) => setSort(e.target.value as "newest" | "price_asc" | "price_desc")}
            className="border border-[#A5A5A5]/35 bg-[#111111] px-4 py-3 font-mono text-xs uppercase tracking-[0.15em] text-white focus:border-white focus:outline-none"
          >
            <option value="newest">Sort: Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-3 font-mono text-xs uppercase tracking-[0.16em] text-[#E31837] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable Luxury Filter Drawer */}
      {filtersOpen && (
        <div className="mt-4 border border-[#A5A5A5]/25 bg-[#1C1C1C] p-6">
          <div className="mb-5 flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-[0.24em] text-white">
              Refine Specifications
            </span>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="text-[#A5A5A5] hover:text-white cursor-pointer"
              aria-label="Close filters"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Brand
              </label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-2 w-full border border-[#A5A5A5]/35 bg-[#111111] px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              >
                <option value="all">All Brands</option>
                {availableBrands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Availability
              </label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                className="mt-2 w-full border border-[#A5A5A5]/35 bg-[#111111] px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="available">Available Only</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold Archive</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Minimum Year
              </label>
              <select
                value={minYear}
                onChange={(e) => setMinYear(e.target.value)}
                className="mt-2 w-full border border-[#A5A5A5]/35 bg-[#111111] px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              >
                <option value="">Any Year</option>
                {[2026, 2025, 2024, 2023, 2022, 2021, 2020, 2018].map((y) => (
                  <option key={y} value={y}>
                    {y} &amp; Newer
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Min Engine Capacity
              </label>
              <select
                value={minCc}
                onChange={(e) => setMinCc(e.target.value)}
                className="mt-2 w-full border border-[#A5A5A5]/35 bg-[#111111] px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              >
                <option value="">Any Displacement</option>
                <option value="600">600 cc +</option>
                <option value="800">800 cc +</option>
                <option value="998">1,000 cc Class +</option>
                <option value="1100">1,100 cc +</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Min Price (INR)
              </label>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="e.g. 1000000"
                className="mt-2 w-full border border-[#A5A5A5]/35 bg-[#111111] px-3.5 py-2.5 text-sm text-white placeholder:text-[#A5A5A5]/50 focus:border-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Max Price (INR)
              </label>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="e.g. 3500000"
                className="mt-2 w-full border border-[#A5A5A5]/35 bg-[#111111] px-3.5 py-2.5 text-sm text-white placeholder:text-[#A5A5A5]/50 focus:border-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Maximum Kilometres Driven
              </label>
              <select
                value={maxKm}
                onChange={(e) => setMaxKm(e.target.value)}
                className="mt-2 w-full border border-[#A5A5A5]/35 bg-[#111111] px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              >
                <option value="">Any Odometer</option>
                <option value="2500">Under 2,500 km</option>
                <option value="5000">Under 5,000 km</option>
                <option value="10000">Under 10,000 km</option>
                <option value="20000">Under 20,000 km</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Result Count Bar */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#A5A5A5]/25 pb-4">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A5A5A5]">
          {loading
            ? "Updating Collection..."
            : availability === "sold"
              ? `${bikes.length} Sold Archive Machine${bikes.length === 1 ? "" : "s"}`
              : `${availableCount} Available · ${bikes.length} Listed`}
        </p>
        <div className="flex items-center gap-2">
          {(["all", "available", "reserved", "sold"] as const).map((statusKey) => (
            <button
              key={statusKey}
              type="button"
              onClick={() => setAvailability(statusKey)}
              className={`px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] transition-colors cursor-pointer ${
                availability === statusKey
                  ? "bg-[#D7192D] text-white"
                  : "text-[#A5A5A5] hover:text-white"
              }`}
            >
              {statusKey}
            </button>
          ))}
        </div>
      </div>

      {/* States & Listing Grid */}
      {error ? (
        <div className="mt-10 border border-[#E31837]/45 bg-[#1C1C1C] p-10 text-center text-white">
          <p className="text-sm">{error}</p>
          <button
            type="button"
            onClick={fetchFiltered}
            className="mt-4 bg-[#E31837] px-6 py-2.5 font-mono text-xs uppercase tracking-[0.2em] text-white cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : loading && bikes.length === 0 ? (
        <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="animate-pulse border border-[#A5A5A5]/25 bg-[#1C1C1C]">
              <div className="aspect-[4/3] bg-[#242424]" />
              <div className="space-y-3 p-6">
                <div className="h-3 w-20 bg-[#2E2E31]" />
                <div className="h-6 w-48 bg-[#2E2E31]" />
                <div className="h-12 w-full bg-[#242424]" />
              </div>
            </div>
          ))}
        </div>
      ) : bikes.length === 0 ? (
        <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col items-center justify-center border border-[#A5A5A5]/25 bg-[#1C1C1C] p-12 text-center md:col-span-1 lg:col-span-2">
            <p className="font-display text-2xl font-semibold text-white">
              No motorcycles match your current criteria.
            </p>
            <p className="mt-2 max-w-md text-sm text-[#A5A5A5]">
              Adjust your specification filters or use the Specific Bike card beside this panel to
              tell REVCO exactly what you are looking for.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 bg-white px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#111111] hover:bg-[#D7192D] hover:text-white cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
          <SpecificBikeCard />
        </div>
      ) : (
        <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {bikes.map((bike) => (
            <BikeCard key={bike.id} bike={bike} theme="dark" />
          ))}
          <SpecificBikeCard />
        </div>
      )}
    </div>
  );
}
