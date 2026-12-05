"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bike,
  Calendar,
  ExternalLink,
  Eye,
  EyeOff,
  FileInput,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type {
  AdminUser,
  AvailabilityStatus,
  CustomerEnquiry,
  DashboardMetrics,
  EnquiryStatus,
  Motorcycle,
  SellerSubmission,
  SubmissionStatus,
  TestRideRequest,
  TestRideStatus,
} from "@/types/revco";
import { buildWhatsAppLink, formatINR, formatNumber } from "@/lib/constants";
import { RevcoLogo } from "@/components/RevcoLogo";
import { AvailabilityBadge } from "@/components/BikeCard";
import { MotorcycleForm } from "./MotorcycleForm";

type AdminTab = "dashboard" | "inventory" | "submissions" | "enquiries" | "test_rides";

interface AdminPortalClientProps {
  admin: AdminUser;
  backend: "supabase" | "sqlite";
  initialMetrics: DashboardMetrics;
  initialMotorcycles: Motorcycle[];
  initialSubmissions: SellerSubmission[];
  initialEnquiries: CustomerEnquiry[];
  initialTestRides: TestRideRequest[];
}

export function AdminPortalClient({
  admin,
  backend,
  initialMetrics,
  initialMotorcycles,
  initialSubmissions,
  initialEnquiries,
  initialTestRides,
}: AdminPortalClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [metrics, setMetrics] = useState<DashboardMetrics>(initialMetrics);
  const [motorcycles, setMotorcycles] = useState<Motorcycle[]>(initialMotorcycles);
  const [submissions, setSubmissions] = useState<SellerSubmission[]>(initialSubmissions);
  const [enquiries, setEnquiries] = useState<CustomerEnquiry[]>(initialEnquiries);
  const [testRides, setTestRides] = useState<TestRideRequest[]>(initialTestRides);

  const [showBikeForm, setShowBikeForm] = useState(false);
  const [editingBike, setEditingBike] = useState<Motorcycle | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<SellerSubmission | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const refreshMetrics = async () => {
    const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setMetrics(data.metrics);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  // --- Inventory Actions ---
  const handleBikeSaved = async (saved: Motorcycle) => {
    setMotorcycles((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      return exists ? prev.map((b) => (b.id === saved.id ? saved : b)) : [saved, ...prev];
    });
    setShowBikeForm(false);
    setEditingBike(null);
    await refreshMetrics();
    notify(`Saved ${saved.year} ${saved.brand} ${saved.model}`);
  };

  const patchBike = async (
    id: string,
    patch: Partial<{ is_published: boolean; availability_status: AvailabilityStatus }>
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/motorcycles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMotorcycles((prev) => prev.map((b) => (b.id === id ? data.motorcycle : b)));
      await refreshMetrics();
      notify("Inventory status updated.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteBike = async (bike: Motorcycle) => {
    if (!window.confirm(`Permanently delete ${bike.year} ${bike.brand} ${bike.model}?`)) return;
    setBusyId(bike.id);
    try {
      const res = await fetch(`/api/motorcycles/${bike.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setMotorcycles((prev) => prev.filter((b) => b.id !== bike.id));
      await refreshMetrics();
      notify("Motorcycle deleted.");
    } finally {
      setBusyId(null);
    }
  };

  // --- Submission Actions ---
  const updateSubmission = async (
    id: string,
    patch: { status?: SubmissionStatus; internal_notes?: string }
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setSubmissions((prev) => prev.map((s) => (s.id === id ? data.submission : s)));
      if (selectedSubmission?.id === id) setSelectedSubmission(data.submission);
      notify("Seller submission updated.");
    } finally {
      setBusyId(null);
    }
  };

  // --- Enquiry Actions ---
  const updateEnquiry = async (
    id: string,
    patch: { status?: EnquiryStatus; internal_notes?: string }
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/enquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setEnquiries((prev) => prev.map((e) => (e.id === id ? data.enquiry : e)));
      await refreshMetrics();
      notify("Enquiry status updated.");
    } finally {
      setBusyId(null);
    }
  };

  // --- Test Ride Actions ---
  const updateTestRide = async (
    id: string,
    patch: { status?: TestRideStatus; internal_notes?: string }
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/test-rides/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setTestRides((prev) => prev.map((t) => (t.id === id ? data.testRide : t)));
      await refreshMetrics();
      notify("Test ride appointment updated.");
    } finally {
      setBusyId(null);
    }
  };

  const navItems: Array<{
    key: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "inventory", label: "Inventory", icon: Bike, badge: metrics.totalMotorcycles },
    {
      key: "submissions",
      label: "Seller Submissions",
      icon: FileInput,
      badge: metrics.totalSellerSubmissions,
    },
    {
      key: "enquiries",
      label: "Customer Enquiries",
      icon: MessageSquare,
      badge: metrics.newCustomerEnquiries,
    },
    {
      key: "test_rides",
      label: "Test Rides",
      icon: Calendar,
      badge: metrics.pendingTestRideRequests,
    },
  ];

  const metricCards = [
    { label: "Total Motorcycles", value: metrics.totalMotorcycles, accent: false },
    { label: "Available", value: metrics.availableMotorcycles, accent: true },
    { label: "Reserved", value: metrics.reservedMotorcycles, accent: false },
    { label: "Sold", value: metrics.soldMotorcycles, accent: false },
    { label: "Seller Submissions", value: metrics.totalSellerSubmissions, accent: false },
    { label: "New Enquiries", value: metrics.newCustomerEnquiries, accent: true },
    { label: "Pending Test Rides", value: metrics.pendingTestRideRequests, accent: true },
  ];

  return (
    <div className="flex min-h-screen bg-[#F5F5F6] text-[#111111]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#111111]/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Executive Obsidian Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between border-r border-white/10 bg-[#111111] text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
            <RevcoLogo variant="light" className="h-6 w-auto" />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="text-[#A5A5A5] lg:hidden cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="px-6 py-4">
            <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#A5A5A5]">
              Management Console
            </span>
          </div>

          <nav className="space-y-1 px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setTab(item.key);
                    setShowBikeForm(false);
                    setEditingBike(null);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium uppercase tracking-[0.18em] transition-colors cursor-pointer ${
                    active
                      ? "border-l-2 border-[#D7192D] bg-white/10 text-white"
                      : "text-[#A5A5A5] hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? "text-[#D7192D]" : ""}`} />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && (
                    <span className="bg-white/10 px-2 py-0.5 font-mono text-[10px] text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 p-5">
          <div className="mb-4">
            <p className="text-xs font-medium text-white">{admin.full_name}</p>
            <p className="font-mono text-[10px] text-[#A5A5A5]">{admin.email}</p>
            <p className="mt-1.5 inline-block border border-white/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#A5A5A5]">
              DB: {backend === "supabase" ? "Supabase PostgreSQL" : "Local SQLite"}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href="/"
              target="_blank"
              className="flex items-center justify-center gap-2 border border-white/15 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5] hover:border-white hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>View Storefront</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 bg-[#D7192D] py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white hover:bg-white hover:text-[#111111] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#A5A5A5]/30 bg-white px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="text-[#111111] lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-display text-xl font-semibold tracking-tight text-[#111111] capitalize">
                {tab.replace("_", " ")}
              </h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#68686C]">
                REVCO Private Marketplace Administration
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setTab("inventory");
              setEditingBike(null);
              setShowBikeForm(true);
            }}
            className="inline-flex items-center gap-2 bg-[#111111] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-[#D7192D] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add Motorcycle</span>
          </button>
        </header>

        {/* Live Toast Notification */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 border-l-2 border-[#D7192D] bg-[#111111] px-6 py-3.5 font-mono text-xs uppercase tracking-[0.18em] text-white shadow-xl">
            {toast}
          </div>
        )}

        <main className="flex-1 p-6 lg:p-10">
          {/* ==================== DASHBOARD ==================== */}
          {tab === "dashboard" && (
            <div className="space-y-8">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {metricCards.map((m) => (
                  <div
                    key={m.label}
                    className="border border-[#A5A5A5]/35 bg-white p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#68686C]">
                        {m.label}
                      </span>
                      {m.accent && <span className="h-2 w-2 bg-[#D7192D]" />}
                    </div>
                    <p className="mt-3 font-display text-4xl font-semibold tabular-nums text-[#111111]">
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Recent Seller Submissions */}
                <div className="border border-[#A5A5A5]/35 bg-white p-6">
                  <div className="flex items-center justify-between border-b border-[#A5A5A5]/25 pb-4">
                    <h2 className="font-display text-lg font-semibold">Recent Seller Submissions</h2>
                    <button
                      type="button"
                      onClick={() => setTab("submissions")}
                      className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D7192D] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {submissions.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#68686C]">
                      No seller submissions received yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#A5A5A5]/20">
                      {submissions.slice(0, 4).map((s) => (
                        <li key={s.id} className="flex items-center justify-between py-3.5 text-sm">
                          <div>
                            <p className="font-medium text-[#111111]">
                              {s.year} {s.brand} {s.model}
                            </p>
                            <p className="font-mono text-[11px] text-[#68686C]">
                              {s.reference_code} · {s.seller_name}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-medium tabular-nums">
                            {formatINR(s.expected_price)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Recent Enquiries & Test Rides */}
                <div className="border border-[#A5A5A5]/35 bg-white p-6">
                  <div className="flex items-center justify-between border-b border-[#A5A5A5]/25 pb-4">
                    <h2 className="font-display text-lg font-semibold">Latest Customer Enquiries</h2>
                    <button
                      type="button"
                      onClick={() => setTab("enquiries")}
                      className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D7192D] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {enquiries.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#68686C]">
                      No customer enquiries received yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#A5A5A5]/20">
                      {enquiries.slice(0, 4).map((e) => (
                        <li key={e.id} className="flex items-center justify-between py-3.5 text-sm">
                          <div>
                            <p className="font-medium text-[#111111]">{e.customer_name}</p>
                            <p className="text-xs text-[#68686C]">{e.motorcycle_label}</p>
                          </div>
                          <span className="bg-[#111111] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white">
                            {e.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== INVENTORY ==================== */}
          {tab === "inventory" && (
            <div className="space-y-6">
              {showBikeForm ? (
                <MotorcycleForm
                  initial={editingBike}
                  onSaved={handleBikeSaved}
                  onCancel={() => {
                    setShowBikeForm(false);
                    setEditingBike(null);
                  }}
                />
              ) : (
                <div className="overflow-x-auto border border-[#A5A5A5]/35 bg-white">
                  <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#A5A5A5]/30 bg-[#F8F8F9] font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                        <th className="px-5 py-4">Motorcycle</th>
                        <th className="px-5 py-4">Specs</th>
                        <th className="px-5 py-4">Price</th>
                        <th className="px-5 py-4">Availability</th>
                        <th className="px-5 py-4">Visibility</th>
                        <th className="px-5 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#A5A5A5]/20">
                      {motorcycles.map((bike) => {
                        const thumb =
                          bike.images.find((i) => i.is_primary)?.url ||
                          bike.images[0]?.url ||
                          "/images/bike-hayabusa-1.jpg";
                        const disabled = busyId === bike.id;
                        return (
                          <tr key={bike.id} className="hover:bg-[#F8F8F9]/60">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-4">
                                <img
                                  src={thumb}
                                  alt={bike.model}
                                  className="h-14 w-20 shrink-0 border border-[#A5A5A5]/30 object-cover"
                                />
                                <div>
                                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                                    {bike.brand} · {bike.year}
                                  </p>
                                  <p className="font-display font-semibold text-[#111111]">
                                    {bike.model}
                                  </p>
                                  <p className="text-xs text-[#68686C]">{bike.inspection_status}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4 font-mono text-xs text-[#454548] tabular-nums">
                              <div>{formatNumber(bike.engine_cc)} cc</div>
                              <div>{formatNumber(bike.kilometres)} km</div>
                            </td>
                            <td className="px-5 py-4 font-display font-semibold tabular-nums">
                              {formatINR(bike.asking_price)}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-col items-start gap-2">
                                <AvailabilityBadge status={bike.availability_status} />
                                <select
                                  disabled={disabled}
                                  value={bike.availability_status}
                                  onChange={(e) =>
                                    patchBike(bike.id, {
                                      availability_status: e.target.value as AvailabilityStatus,
                                    })
                                  }
                                  className="border border-[#A5A5A5]/45 bg-white px-2 py-1 font-mono text-[10px] uppercase tracking-wider"
                                >
                                  <option value="available">Mark Available</option>
                                  <option value="reserved">Mark Reserved</option>
                                  <option value="sold">Mark Sold</option>
                                </select>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <button
                                type="button"
                                disabled={disabled}
                                onClick={() =>
                                  patchBike(bike.id, { is_published: !bike.is_published })
                                }
                                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] cursor-pointer ${
                                  bike.is_published
                                    ? "border-[#111111] bg-[#111111] text-white"
                                    : "border-[#A5A5A5] bg-white text-[#68686C]"
                                }`}
                              >
                                {bike.is_published ? (
                                  <>
                                    <Eye className="h-3 w-3 text-[#D7192D]" /> Published
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3 w-3" /> Unpublished
                                  </>
                                )}
                              </button>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="inline-flex items-center gap-2">
                                <Link
                                  href={`/inventory/${bike.slug}`}
                                  target="_blank"
                                  className="border border-[#A5A5A5]/45 p-2 text-[#111111] hover:border-[#111111]"
                                  title="View public details page"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBike(bike);
                                    setShowBikeForm(true);
                                  }}
                                  className="border border-[#A5A5A5]/45 p-2 text-[#111111] hover:border-[#111111] cursor-pointer"
                                  title="Edit motorcycle"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => deleteBike(bike)}
                                  className="border border-[#A5A5A5]/45 p-2 text-[#111111] hover:border-[#D7192D] hover:bg-[#D7192D] hover:text-white cursor-pointer"
                                  title="Delete motorcycle"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ==================== SELLER SUBMISSIONS ==================== */}
          {tab === "submissions" && (
            <div className="space-y-6">
              {submissions.length === 0 ? (
                <div className="border border-[#A5A5A5]/35 bg-white p-14 text-center">
                  <p className="font-display text-xl font-semibold">No Seller Submissions Yet</p>
                  <p className="mt-2 text-sm text-[#68686C]">
                    Requests submitted via the public &ldquo;Sell Your Bike&rdquo; page appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="border border-[#A5A5A5]/35 bg-white p-6"
                    >
                      <div className="flex flex-col justify-between gap-4 border-b border-[#A5A5A5]/25 pb-4 lg:flex-row lg:items-center">
                        <div>
                          <div className="flex items-center gap-3">
                            <span className="bg-[#111111] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white">
                              {sub.reference_code}
                            </span>
                            <span className="font-mono text-xs text-[#68686C]">
                              {new Date(sub.created_at).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                          <h3 className="mt-2 font-display text-xl font-semibold text-[#111111]">
                            {sub.year} {sub.brand} {sub.model} — {formatINR(sub.expected_price)}
                          </h3>
                          <p className="mt-1 text-xs text-[#68686C]">
                            {formatNumber(sub.engine_cc)} cc · {formatNumber(sub.kilometres)} km ·{" "}
                            {sub.owners} owner(s) · {sub.registration_details} · {sub.condition}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={`tel:${sub.phone}`}
                            className="inline-flex items-center gap-1.5 border border-[#111111] px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider hover:bg-[#111111] hover:text-white"
                          >
                            <Phone className="h-3 w-3 text-[#D7192D]" />
                            {sub.phone}
                          </a>
                          <a
                            href={buildWhatsAppLink(
                              `Hello ${sub.seller_name}, this is REVCO regarding your ${sub.year} ${sub.brand} ${sub.model} submission (${sub.reference_code}).`,
                              sub.phone.replace(/[^0-9]/g, "")
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-[#111111] px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-[#D7192D]"
                          >
                            WhatsApp Seller
                          </a>
                          <select
                            disabled={busyId === sub.id}
                            value={sub.status}
                            onChange={(e) =>
                              updateSubmission(sub.id, {
                                status: e.target.value as SubmissionStatus,
                              })
                            }
                            className="border border-[#A5A5A5]/60 bg-[#F8F8F9] px-3 py-2 font-mono text-[10px] uppercase tracking-wider"
                          >
                            <option value="new">New</option>
                            <option value="reviewing">Reviewing</option>
                            <option value="contacted">Contacted</option>
                            <option value="inspection_scheduled">Inspection Scheduled</option>
                            <option value="acquired">Acquired</option>
                            <option value="declined">Declined</option>
                          </select>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-6 lg:grid-cols-12">
                        <div className="space-y-3 lg:col-span-7">
                          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#68686C]">
                            Seller: {sub.seller_name} ({sub.email})
                          </p>
                          <p className="text-sm leading-relaxed text-[#2A2A2C]">
                            {sub.description}
                          </p>
                          {sub.image_urls.length > 0 && (
                            <div className="flex flex-wrap gap-3 pt-2">
                              {sub.image_urls.map((url, idx) => (
                                <a
                                  key={`${url}-${idx}`}
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block h-20 w-28 overflow-hidden border border-[#A5A5A5]/40"
                                >
                                  <img
                                    src={url}
                                    alt={`Submitted photo ${idx + 1}`}
                                    className="h-full w-full object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="lg:col-span-5">
                          <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                            Internal Admin Notes
                          </label>
                          <textarea
                            rows={3}
                            defaultValue={sub.internal_notes}
                            onBlur={(e) => {
                              if (e.target.value !== sub.internal_notes) {
                                updateSubmission(sub.id, { internal_notes: e.target.value });
                              }
                            }}
                            placeholder="Add private valuation or inspection notes (auto-saves on blur)..."
                            className="mt-1.5 w-full border border-[#A5A5A5]/45 bg-[#F8F8F9] px-3 py-2 text-xs focus:border-[#111111] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== CUSTOMER ENQUIRIES ==================== */}
          {tab === "enquiries" && (
            <div className="overflow-x-auto border border-[#A5A5A5]/35 bg-white">
              {enquiries.length === 0 ? (
                <div className="p-14 text-center">
                  <p className="font-display text-xl font-semibold">No Customer Enquiries Yet</p>
                  <p className="mt-2 text-sm text-[#68686C]">
                    Enquiries from motorcycle detail pages and the contact page appear here.
                  </p>
                </div>
              ) : (
                <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#A5A5A5]/30 bg-[#F8F8F9] font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Motorcycle / Topic</th>
                      <th className="px-5 py-4">Message</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#A5A5A5]/20">
                    {enquiries.map((enq) => (
                      <tr key={enq.id} className="align-top hover:bg-[#F8F8F9]/60">
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#111111]">{enq.customer_name}</p>
                          <p className="font-mono text-xs text-[#68686C]">{enq.phone}</p>
                          <p className="text-xs text-[#68686C]">{enq.email}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#111111]">{enq.motorcycle_label}</p>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#68686C]">
                            {enq.source.replace("_", " ")}
                          </span>
                        </td>
                        <td className="max-w-md px-5 py-4 text-xs leading-relaxed text-[#2A2A2C]">
                          {enq.message}
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-[#68686C]">
                          {new Date(enq.created_at).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-5 py-4">
                          <select
                            disabled={busyId === enq.id}
                            value={enq.status}
                            onChange={(e) =>
                              updateEnquiry(enq.id, { status: e.target.value as EnquiryStatus })
                            }
                            className="border border-[#A5A5A5]/60 bg-white px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="in_progress">In Progress</option>
                            <option value="closed">Closed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ==================== TEST RIDES ==================== */}
          {tab === "test_rides" && (
            <div className="overflow-x-auto border border-[#A5A5A5]/35 bg-white">
              {testRides.length === 0 ? (
                <div className="p-14 text-center">
                  <p className="font-display text-xl font-semibold">No Test Ride Requests Yet</p>
                  <p className="mt-2 text-sm text-[#68686C]">
                    Appointments booked from motorcycle detail pages appear here.
                  </p>
                </div>
              ) : (
                <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#A5A5A5]/30 bg-[#F8F8F9] font-mono text-[10px] uppercase tracking-[0.2em] text-[#68686C]">
                      <th className="px-5 py-4">Rider</th>
                      <th className="px-5 py-4">Selected Motorcycle</th>
                      <th className="px-5 py-4">Preferred Schedule</th>
                      <th className="px-5 py-4">Experience &amp; Notes</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#A5A5A5]/20">
                    {testRides.map((tr) => (
                      <tr key={tr.id} className="align-top hover:bg-[#F8F8F9]/60">
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#111111]">{tr.customer_name}</p>
                          <p className="font-mono text-xs text-[#68686C]">{tr.phone}</p>
                          <p className="text-xs text-[#68686C]">{tr.email}</p>
                        </td>
                        <td className="px-5 py-4 font-medium text-[#111111]">
                          {tr.motorcycle_label}
                        </td>
                        <td className="px-5 py-4 font-mono text-xs">
                          <p className="font-semibold text-[#111111]">{tr.preferred_date}</p>
                          <p className="text-[#68686C]">{tr.preferred_time}</p>
                        </td>
                        <td className="max-w-sm px-5 py-4 text-xs text-[#2A2A2C]">
                          {tr.riding_experience && (
                            <p className="font-medium">Exp: {tr.riding_experience}</p>
                          )}
                          {tr.notes && <p className="mt-1 text-[#68686C]">{tr.notes}</p>}
                        </td>
                        <td className="px-5 py-4">
                          <select
                            disabled={busyId === tr.id}
                            value={tr.status}
                            onChange={(e) =>
                              updateTestRide(tr.id, { status: e.target.value as TestRideStatus })
                            }
                            className="border border-[#A5A5A5]/60 bg-white px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider"
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
