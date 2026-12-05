import React from "react";
import type { Metadata } from "next";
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
}
