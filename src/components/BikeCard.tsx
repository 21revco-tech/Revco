import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { AvailabilityStatus, Motorcycle } from "@/types/revco";
import { formatINR, formatNumber } from "@/lib/constants";

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  if (status === "available") {
    return (
      <span className="inline-flex items-center gap-1.5 bg-[#111111] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-white">
        <span className="h-1.5 w-1.5 bg-[#D7192D]" />
        Available
      </span>
    );
  }
  if (status === "reserved") {
    return (
      <span className="inline-flex items-center gap-1.5 border border-[#111111]/20 bg-[#E6E6E8] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#111111]">
        Reserved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 border border-[#D7192D]/40 bg-[#111111]/90 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#A5A5A5]">
      Sold
    </span>
  );
}

export function BikeCard({
  bike,
  theme = "dark",
}: {
  bike: Motorcycle;
  theme?: "light" | "dark";
}) {
  const primaryImage =
    bike.primary_image ||
    bike.images.find((i) => i.is_primary)?.url ||
    bike.images[0]?.url ||
    "/images/bike-hayabusa-1.jpg";
  const isSold = bike.availability_status === "sold";

  return (
    <article
      className={`group relative flex flex-col border transition-all duration-500 ${
        theme === "dark"
          ? "border-[#A5A5A5]/25 bg-[#1C1C1C] text-white hover:border-[#E31837]"
          : "border-[#A5A5A5]/30 bg-white text-[#111111] hover:border-[#111111] hover:shadow-[0_24px_60px_rgba(17,17,17,0.09)]"
      }`}
    >
      {/* Image Frame */}
      <Link
        href={`/inventory/${bike.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#111111]"
      >
        <img
          src={primaryImage}
          alt={`${bike.year} ${bike.brand} ${bike.model}`}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
            isSold ? "grayscale-[65%] opacity-80" : ""
          }`}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/60 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-45" />

        {/* Status Tag */}
        <div className="absolute left-4 top-4 z-10">
          <AvailabilityBadge status={bike.availability_status} />
        </div>

        {/* Year Tag */}
        <div className="absolute bottom-4 left-4 z-10 font-mono text-[11px] uppercase tracking-[0.22em] text-white/90">
          {bike.year}
        </div>
      </Link>

      {/* Editorial Metadata */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-mono text-[11px] uppercase tracking-[0.24em] ${
                theme === "dark" ? "text-[#A5A5A5]" : "text-[#68686C]"
              }`}
            >
              {bike.brand}
            </span>
            <span className="h-[2px] w-6 bg-[#D7192D]" />
          </div>

          <Link href={`/inventory/${bike.slug}`} className="mt-1.5 block">
            <h3 className="font-display text-xl font-semibold tracking-tight transition-colors group-hover:text-[#D7192D]">
              {bike.model}
            </h3>
          </Link>

          {/* Technical Spec Grid */}
          <dl
            className={`mt-5 grid grid-cols-3 gap-2 border-y py-3.5 text-xs ${
              theme === "dark" ? "border-white/10" : "border-[#A5A5A5]/25"
            }`}
          >
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A5A5A5]">
                Engine
              </dt>
              <dd className="mt-1 font-mono font-medium tabular-nums">
                {formatNumber(bike.engine_cc)} cc
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A5A5A5]">
                Odometer
              </dt>
              <dd className="mt-1 font-mono font-medium tabular-nums">
                {formatNumber(bike.kilometres)} km
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A5A5A5]">
                Year
              </dt>
              <dd className="mt-1 font-mono font-medium tabular-nums">{bike.year}</dd>
            </div>
          </dl>
        </div>

        {/* Price + CTA */}
        <div className="mt-5 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
              {isSold ? "Status" : "Asking Price"}
            </p>
            <p
              className={`mt-0.5 font-display text-xl font-semibold tabular-nums ${
                isSold ? "text-[#A5A5A5] line-through" : ""
              }`}
            >
              {formatINR(bike.asking_price)}
            </p>
          </div>

          <Link
            href={`/inventory/${bike.slug}`}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors ${
              theme === "dark"
                ? "border border-white/20 text-white hover:border-[#D7192D] hover:bg-[#D7192D]"
                : "bg-[#111111] text-white hover:bg-[#D7192D]"
            }`}
          >
            <span>View Details</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
