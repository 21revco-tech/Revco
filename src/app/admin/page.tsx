import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { getDbBackend, getRepo } from "@/lib/db";
import { AdminPortalClient } from "@/components/admin/AdminPortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  try {
    const repo = getRepo();
    const [metrics, motorcycles, submissions, enquiries, testRides] = await Promise.all([
      repo.getDashboardMetrics(),
      repo.listMotorcycles({ includeUnpublished: true, sort: "newest" }),
      repo.listSellerSubmissions(),
      repo.listCustomerEnquiries(),
      repo.listTestRideRequests(),
    ]);

    return (
      <AdminPortalClient
        admin={admin}
        backend={getDbBackend()}
        initialMetrics={metrics}
        initialMotorcycles={motorcycles}
        initialSubmissions={submissions}
        initialEnquiries={enquiries}
        initialTestRides={testRides}
      />
    );
  } catch (err) {
    console.error("Admin portal data fetch failed:", err);
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#111111] px-6 text-white">
        <div className="max-w-md border border-[#E31837]/50 bg-[#1C1C1C] p-8 text-center">
          <h1 className="font-display text-2xl font-semibold">Database Connection Error</h1>
          <p className="mt-3 text-sm text-[#A5A5A5]">
            Unable to load admin records from the SQL database. Please verify `DATABASE_URL` and
            database availability.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block bg-white px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#111111]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }
}
