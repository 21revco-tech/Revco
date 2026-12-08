import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRepo } from "@/lib/db";
import { formatINR } from "@/lib/constants";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BikeDetailClient } from "@/components/BikeDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const repo = getRepo();
  const bike = await repo.getMotorcycleBySlug(slug, false);
  if (!bike) {
    return { title: "Motorcycle Not Found" };
  }
  return {
    title: `${bike.year} ${bike.brand} ${bike.model}`,
    description: `${bike.year} ${bike.brand} ${bike.model} (${bike.engine_cc} cc, ${bike.kilometres} km) offered at ${formatINR(bike.asking_price)} via REVCO.`,
  };
}

export default async function BikeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repo = getRepo();
  const bike = await repo.getMotorcycleBySlug(slug, false);

  if (!bike) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar darkHero />
      <main className="pt-20">
        <BikeDetailClient bike={bike} />
      </main>
      <Footer />
    </div>
  );
}
