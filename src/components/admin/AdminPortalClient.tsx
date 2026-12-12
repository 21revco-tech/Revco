"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bike,
  ExternalLink,
  Eye,
  EyeOff,
  FileInput,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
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
  BikeStatus,
  CustomerEnquiry,
  DashboardMetrics,
  EnquirySource,
  EnquiryStatus,
  Motorcycle,
  SellerSubmission,
  SubmissionStatus,
} from "@/types/revco";
import type { DbBackend } from "@/lib/db";
import { buildWhatsAppLink, formatINR, formatNumber } from "@/lib/constants";
import { RevcoLogo } from "@/components/RevcoLogo";
import { AvailabilityBadge } from "@/components/BikeCard";
import { MotorcycleForm } from "./MotorcycleForm";

type AdminTab = "dashboard" | "bikes" | "enquiries" | "all_enquiries";
type UnifiedEnquirySource = EnquirySource | "sell_bike";

const SOURCE_META: Record<
  UnifiedEnquirySource,
  { label: string; badgeClass: string; modalSubtitle: string }
> = {
  inventory_card: {
    label: "Specific Bike Card",
    badgeClass: "bg-[#D7192D]/20 text-[#D7192D] border border-[#D7192D]/40",
    modalSubtitle: "Enquiry · Inventory Specific Bike Card",
  },
  test_ride: {
    label: "Test Ride",
    badgeClass: "bg-amber-500/15 text-amber-300 border border-amber-400/40",
    modalSubtitle: "Enquiry · Test Ride Request",
  },
  bike_detail: {
    label: "Bike Detail Page",
    badgeClass: "bg-white/10 text-white border border-white/25",
    modalSubtitle: "Enquiry · Inventory Bike Page",
  },
  contact_page: {
    label: "Contact Page",
    badgeClass: "border border-[#A5A5A5]/35 text-[#D2D2D5]",
    modalSubtitle: "Enquiry · Contact Form",
  },
  sell_bike: {
    label: "Sell Your Bike",
    badgeClass: "bg-[#A5A5A5]/15 text-[#E6E6E8] border border-[#A5A5A5]/40",
    modalSubtitle: "Enquiry · Sell Your Bike Form",
  },
};

function getSourceMeta(source: string) {
  if (source in SOURCE_META) {
    return SOURCE_META[source as UnifiedEnquirySource];
  }
  return {
    label: source.replace(/_/g, " "),
    badgeClass: "border border-[#A5A5A5]/35 text-[#A5A5A5]",
    modalSubtitle: `Enquiry · ${source}`,
  };
}

interface AdminPortalClientProps {
  admin: AdminUser;
  backend: DbBackend;
  initialMetrics: DashboardMetrics;
  initialMotorcycles: Motorcycle[];
  initialSubmissions: SellerSubmission[];
  initialEnquiries: CustomerEnquiry[];
}

const ENQUIRY_STATUS_LABELS: Record<SubmissionStatus, string> = {
  NEW: "New",
  UNDER_REVIEW: "Under Review",
  CONTACTED: "Contacted",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
};

export function AdminPortalClient({
  admin,
  backend,
  initialMetrics,
  initialMotorcycles,
  initialSubmissions,
  initialEnquiries,
}: AdminPortalClientProps) {
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [metrics, setMetrics] = useState<DashboardMetrics>(initialMetrics);
  const [motorcycles, setMotorcycles] = useState<Motorcycle[]>(initialMotorcycles);
  const [submissions, setSubmissions] = useState<SellerSubmission[]>(initialSubmissions);
  const [buyerQueries, setBuyerQueries] = useState<CustomerEnquiry[]>(initialEnquiries);
  const [enquirySourceFilter, setEnquirySourceFilter] = useState<"all" | UnifiedEnquirySource>(
    "all"
  );

  const [showBikeForm, setShowBikeForm] = useState(false);
  const [editingBike, setEditingBike] = useState<Motorcycle | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<SellerSubmission | null>(null);
  const [selectedBuyerQuery, setSelectedBuyerQuery] = useState<CustomerEnquiry | null>(null);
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
    window.location.href = "/admin/login";
  };

  // --- Manage Bikes Actions ---
  const handleBikeSaved = async (saved: Motorcycle) => {
    setMotorcycles((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      return exists ? prev.map((b) => (b.id === saved.id ? saved : b)) : [saved, ...prev];
    });
    setShowBikeForm(false);
    setEditingBike(null);
    await refreshMetrics();
    notify(`Saved ${saved.year} ${saved.brand} ${saved.model} (${saved.status})`);
  };

  const patchBike = async (
    id: string,
    patch: Partial<{ status: BikeStatus; is_published: boolean; availability_status: AvailabilityStatus }>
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
      notify("Bike record updated.");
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
      notify("Bike listing deleted.");
    } finally {
      setBusyId(null);
    }
  };

  // --- Sell Bike Enquiries Actions ---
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
      await refreshMetrics();
      notify("Enquiry updated.");
    } finally {
      setBusyId(null);
    }
  };

  // --- Buyer Queries Actions ---
  const updateBuyerQuery = async (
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
      setBuyerQueries((prev) => prev.map((q) => (q.id === id ? data.enquiry : q)));
      if (selectedBuyerQuery?.id === id) setSelectedBuyerQuery(data.enquiry);
      await refreshMetrics();
      notify("Buyer query updated.");
    } finally {
      setBusyId(null);
    }
  };

  const totalAllEnquiries = buyerQueries.length + submissions.length;

  const navItems: Array<{
    key: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { key: "dashboard", label: "Dashboard Overview", icon: LayoutDashboard },
    { key: "bikes", label: "Manage Bikes", icon: Bike, badge: metrics.totalMotorcycles },
    {
      key: "enquiries",
      label: "Sell Bike Enquiries",
      icon: FileInput,
      badge: submissions.length,
    },
    {
      key: "all_enquiries",
      label: "Enquiry",
      icon: MessageSquare,
      badge: totalAllEnquiries,
    },
  ];

  const metricCards = [
    { label: "Total Bikes", value: metrics.totalMotorcycles, accent: false },
    { label: "Published Bikes", value: metrics.publishedMotorcycles, accent: true },
    { label: "Sell Bike Enquiries", value: submissions.length, accent: false },
    { label: "Total Enquiries", value: totalAllEnquiries, accent: true },
  ];

  const dbLabel =
    backend === "prisma"
      ? "PostgreSQL (Prisma)"
      : backend === "supabase"
        ? "Supabase PostgreSQL"
        : "Local SQLite";

  return (
    <div className="flex min-h-screen bg-[#111111] text-white">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* REVCO Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between border-r border-[#A5A5A5]/20 bg-[#111111] text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="flex h-20 items-center justify-between border-b border-[#A5A5A5]/20 px-6">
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
              Admin Portal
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
                  className={`flex w-full items-center justify-between px-4 py-3.5 text-left text-xs font-medium uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    active
                      ? "border-l-2 border-[#E31837] bg-[#1C1C1C] text-white"
                      : "text-[#A5A5A5] hover:bg-[#1C1C1C]/60 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? "text-[#E31837]" : ""}`} />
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

            <button
              type="button"
              onClick={handleLogout}
              className="mt-4 flex w-full items-center gap-3 px-4 py-3.5 text-left text-xs font-medium uppercase tracking-[0.16em] text-[#E31837] transition-colors hover:bg-[#E31837]/15 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </nav>
        </div>

        <div className="border-t border-[#A5A5A5]/20 p-5">
          <div className="mb-4">
            <p className="text-xs font-medium text-white">{admin.full_name}</p>
            <p className="font-mono text-[10px] text-[#A5A5A5]">{admin.email}</p>
            <p className="mt-2 inline-block border border-[#A5A5A5]/25 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-[#A5A5A5]">
              DB: {dbLabel}
            </p>
          </div>

          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-center gap-2 border border-[#A5A5A5]/30 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5] transition-colors hover:border-white hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>View Website</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#141416]">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#A5A5A5]/20 bg-[#111111] px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="text-white lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-display text-xl font-semibold tracking-tight text-white">
                {tab === "dashboard"
                  ? "Dashboard Overview"
                  : tab === "bikes"
                    ? "Manage Bikes"
                    : tab === "enquiries"
                      ? "Sell Bike Enquiries"
                      : "Enquiry"}
              </h1>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
                REVCO Private Dealership Administration
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setTab("bikes");
              setEditingBike(null);
              setShowBikeForm(true);
            }}
            className="inline-flex items-center gap-2 bg-[#E31837] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-[#111111] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Bike</span>
          </button>
        </header>

        {/* Live Toast Notification */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 border-l-2 border-[#E31837] bg-[#1C1C1C] px-6 py-3.5 font-mono text-xs uppercase tracking-[0.18em] text-white shadow-2xl">
            {toast}
          </div>
        )}

        <main className="flex-1 p-6 lg:p-10">
          {/* ==================== 1. DASHBOARD OVERVIEW ==================== */}
          {tab === "dashboard" && (
            <div className="space-y-8">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {metricCards.map((m) => (
                  <div
                    key={m.label}
                    className="border border-[#A5A5A5]/25 bg-[#1C1C1C] p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
                        {m.label}
                      </span>
                      {m.accent && <span className="h-2 w-2 bg-[#E31837]" />}
                    </div>
                    <p className="mt-3 font-display text-4xl font-semibold tabular-nums text-white">
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Recent Bikes */}
                <div className="border border-[#A5A5A5]/25 bg-[#1C1C1C] p-6">
                  <div className="flex items-center justify-between border-b border-[#A5A5A5]/20 pb-4">
                    <h2 className="font-display text-lg font-semibold text-white">
                      Inventory Status
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("bikes")}
                      className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E31837] hover:underline cursor-pointer"
                    >
                      Manage Bikes
                    </button>
                  </div>
                  {motorcycles.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#A5A5A5]">
                      No bikes added yet. Public inventory currently shows Coming Soon.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#A5A5A5]/15">
                      {motorcycles.slice(0, 5).map((b) => (
                        <li key={b.id} className="flex items-center justify-between py-3.5 text-sm">
                          <div>
                            <p className="font-medium text-white">
                              {b.year} {b.brand} {b.model}
                            </p>
                            <p className="font-mono text-[11px] text-[#A5A5A5]">
                              {formatINR(b.asking_price)}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
                              b.status === "PUBLISHED"
                                ? "bg-[#E31837] text-white"
                                : "border border-[#A5A5A5]/30 text-[#A5A5A5]"
                            }`}
                          >
                            {b.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Recent Sell Bike Enquiries */}
                <div className="border border-[#A5A5A5]/25 bg-[#1C1C1C] p-6">
                  <div className="flex items-center justify-between border-b border-[#A5A5A5]/20 pb-4">
                    <h2 className="font-display text-lg font-semibold text-white">
                      Recent Sell Bike Enquiries
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("enquiries")}
                      className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E31837] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {submissions.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#A5A5A5]">
                      No sell bike enquiries received yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#A5A5A5]/15">
                      {submissions.slice(0, 5).map((s) => (
                        <li key={s.id} className="flex items-center justify-between py-3.5 text-sm">
                          <div>
                            <p className="font-medium text-white">
                              {s.year} {s.brand} {s.model}
                            </p>
                            <p className="font-mono text-[11px] text-[#A5A5A5]">
                              {s.reference_code} · {s.seller_name}
                            </p>
                          </div>
                          <span className="border border-[#A5A5A5]/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white">
                            {ENQUIRY_STATUS_LABELS[s.status] || s.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {totalAllEnquiries > 0 && (
                <div className="border border-[#A5A5A5]/20 bg-[#1C1C1C] p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-semibold text-white">
                        All Website Enquiries
                      </h2>
                      <p className="mt-1 font-mono text-xs text-[#A5A5A5]">
                        {totalAllEnquiries} total enquiries across Specific Bike Card, Test Ride,
                        Bike Detail, Contact Page, and Sell Your Bike.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab("all_enquiries")}
                      className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D7192D] hover:underline cursor-pointer"
                    >
                      Open Enquiry Tab
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================== 2. MANAGE BIKES ==================== */}
          {tab === "bikes" && (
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
              ) : motorcycles.length === 0 ? (
                <div className="border border-[#A5A5A5]/25 bg-[#1C1C1C] p-14 text-center">
                  <p className="font-display text-2xl font-semibold text-white">
                    No Bikes Added Yet
                  </p>
                  <p className="mt-2 text-sm text-[#A5A5A5]">
                    Public visitors currently see the Coming Soon page when clicking Explore REVCO.
                    Add and publish your first superbike listing to launch public inventory.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBike(null);
                      setShowBikeForm(true);
                    }}
                    className="mt-6 inline-flex items-center gap-2 bg-[#E31837] px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-white hover:text-[#111111] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add New Bike</span>
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#A5A5A5]/25 bg-[#1C1C1C]">
                  <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#A5A5A5]/20 bg-[#111111] font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                        <th className="px-5 py-4">Motorcycle</th>
                        <th className="px-5 py-4">Specs</th>
                        <th className="px-5 py-4">Asking Price</th>
                        <th className="px-5 py-4">Availability</th>
                        <th className="px-5 py-4">Publishing Status</th>
                        <th className="px-5 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#A5A5A5]/15">
                      {motorcycles.map((bike) => {
                        const thumb =
                          bike.primary_image ||
                          bike.images.find((i) => i.is_primary)?.url ||
                          bike.images[0]?.url ||
                          "/images/bike-hayabusa-1.jpg";
                        const disabled = busyId === bike.id;
                        const isPublished = bike.status === "PUBLISHED";
                        return (
                          <tr key={bike.id} className="hover:bg-[#111111]/45">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-4">
                                <img
                                  src={thumb}
                                  alt={bike.model}
                                  className="h-14 w-20 shrink-0 border border-[#A5A5A5]/30 object-cover"
                                />
                                <div>
                                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                                    {bike.brand} · {bike.year}
                                  </p>
                                  <p className="font-display font-semibold text-white">
                                    {bike.model}
                                  </p>
                                  <p className="text-xs text-[#A5A5A5]">
                                    {bike.registration_location || bike.condition}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4 font-mono text-xs text-[#D2D2D5] tabular-nums">
                              <div>{formatNumber(bike.engine_cc)} cc</div>
                              <div>{formatNumber(bike.kilometres)} km</div>
                            </td>
                            <td className="px-5 py-4 font-display font-semibold tabular-nums text-white">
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
                                  className="border border-[#A5A5A5]/35 bg-[#111111] px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-white"
                                >
                                  <option value="available">Available</option>
                                  <option value="reserved">Reserved</option>
                                  <option value="sold">Sold</option>
                                </select>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-col items-start gap-2">
                                <span
                                  className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] ${
                                    isPublished
                                      ? "bg-[#E31837] text-white"
                                      : "border border-[#A5A5A5]/35 bg-[#111111] text-[#A5A5A5]"
                                  }`}
                                >
                                  {bike.status}
                                </span>
                                <button
                                  type="button"
                                  disabled={disabled}
                                  onClick={() =>
                                    patchBike(bike.id, {
                                      status: isPublished ? "UNPUBLISHED" : "PUBLISHED",
                                      is_published: !isPublished,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 border border-[#A5A5A5]/40 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white hover:border-white cursor-pointer"
                                >
                                  {isPublished ? (
                                    <>
                                      <EyeOff className="h-3 w-3 text-[#E31837]" /> Unpublish Bike
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="h-3 w-3 text-[#E31837]" /> Publish Bike
                                    </>
                                  )}
                                </button>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="inline-flex items-center gap-2">
                                {isPublished && (
                                  <Link
                                    href={`/inventory/${bike.slug}`}
                                    target="_blank"
                                    className="border border-[#A5A5A5]/35 p-2 text-white hover:border-white"
                                    title="View public details page"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </Link>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBike(bike);
                                    setShowBikeForm(true);
                                  }}
                                  className="border border-[#A5A5A5]/35 p-2 text-white hover:border-white cursor-pointer"
                                  title="Edit bike"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => deleteBike(bike)}
                                  className="border border-[#A5A5A5]/35 p-2 text-white hover:border-[#E31837] hover:bg-[#E31837] cursor-pointer"
                                  title="Delete bike"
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

          {/* ==================== 3. SELL BIKE ENQUIRIES ==================== */}
          {tab === "enquiries" && (
            <div className="space-y-6">
              {submissions.length === 0 ? (
                <div className="border border-[#A5A5A5]/25 bg-[#1C1C1C] p-14 text-center">
                  <p className="font-display text-xl font-semibold text-white">
                    No Sell Bike Enquiries Yet
                  </p>
                  <p className="mt-2 text-sm text-[#A5A5A5]">
                    Customer submissions from the Sell Your Bike form will appear here for review.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#A5A5A5]/25 bg-[#1C1C1C]">
                  <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#A5A5A5]/20 bg-[#111111] font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                        <th className="px-4 py-4">Enquiry ID</th>
                        <th className="px-4 py-4">Seller Name</th>
                        <th className="px-4 py-4">Mobile Number</th>
                        <th className="px-4 py-4">Email Address</th>
                        <th className="px-4 py-4">Bike Brand</th>
                        <th className="px-4 py-4">Bike Model</th>
                        <th className="px-4 py-4">Expected Price</th>
                        <th className="px-4 py-4">Submission Date</th>
                        <th className="px-4 py-4">Enquiry Status</th>
                        <th className="px-4 py-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#A5A5A5]/15">
                      {submissions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-[#111111]/45">
                          <td className="px-4 py-4 font-mono text-xs text-white">
                            {sub.reference_code}
                          </td>
                          <td className="px-4 py-4 font-medium text-white">
                            {sub.seller_name}
                          </td>
                          <td className="px-4 py-4 font-mono text-xs text-[#D2D2D5]">
                            {sub.phone}
                          </td>
                          <td className="px-4 py-4 text-xs text-[#D2D2D5]">{sub.email}</td>
                          <td className="px-4 py-4 text-white">{sub.brand}</td>
                          <td className="px-4 py-4 text-white">{sub.model}</td>
                          <td className="px-4 py-4 font-mono text-xs font-semibold tabular-nums text-white">
                            {formatINR(sub.expected_price)}
                          </td>
                          <td className="px-4 py-4 font-mono text-xs text-[#A5A5A5]">
                            {new Date(sub.created_at).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="px-4 py-4">
                            <select
                              disabled={busyId === sub.id}
                              value={sub.status}
                              onChange={(e) =>
                                updateSubmission(sub.id, {
                                  status: e.target.value as SubmissionStatus,
                                })
                              }
                              className="border border-[#A5A5A5]/35 bg-[#111111] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white"
                            >
                              <option value="NEW">New</option>
                              <option value="UNDER_REVIEW">Under Review</option>
                              <option value="CONTACTED">Contacted</option>
                              <option value="ACCEPTED">Accepted</option>
                              <option value="REJECTED">Rejected</option>
                            </select>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedSubmission(sub)}
                              className="bg-white px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#111111] transition-colors hover:bg-[#E31837] hover:text-white cursor-pointer"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
          {/* ==================== 4. UNIFIED ENQUIRY TAB (ALL SOURCES) ==================== */}
          {tab === "all_enquiries" && (() => {
            type UnifiedEnquiryRow =
              | {
                  kind: "customer";
                  id: string;
                  source: EnquirySource;
                  subject: string;
                  name: string;
                  phone: string;
                  email: string;
                  message: string;
                  created_at: string;
                  raw: CustomerEnquiry;
                }
              | {
                  kind: "seller";
                  id: string;
                  source: "sell_bike";
                  subject: string;
                  name: string;
                  phone: string;
                  email: string;
                  message: string;
                  created_at: string;
                  raw: SellerSubmission;
                };

            const unified: UnifiedEnquiryRow[] = [
              ...buyerQueries.map(
                (q): UnifiedEnquiryRow => ({
                  kind: "customer",
                  id: `cust-${q.id}`,
                  source: q.source,
                  subject: q.motorcycle_label,
                  name: q.customer_name,
                  phone: q.phone,
                  email: q.email,
                  message: q.message,
                  created_at: q.created_at,
                  raw: q,
                })
              ),
              ...submissions.map(
                (s): UnifiedEnquiryRow => ({
                  kind: "seller",
                  id: `sell-${s.id}`,
                  source: "sell_bike",
                  subject: `${s.year} ${s.brand} ${s.model} (${s.reference_code})`,
                  name: s.seller_name,
                  phone: s.phone,
                  email: s.email,
                  message:
                    s.description ||
                    `Expected ${formatINR(s.expected_price)} · ${formatNumber(s.kilometres)} km · ${s.city}`,
                  created_at: s.created_at,
                  raw: s,
                })
              ),
            ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

            const filteredRows =
              enquirySourceFilter === "all"
                ? unified
                : unified.filter((row) => row.source === enquirySourceFilter);

            const countBySource = (src: UnifiedEnquirySource) =>
              unified.filter((r) => r.source === src).length;

            return (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border border-[#A5A5A5]/25 bg-[#1C1C1C] px-5 py-4">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A5A5A5]">
                    {filteredRows.length} Enquir{filteredRows.length === 1 ? "y" : "ies"}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: "all", label: `All (${unified.length})` },
                        {
                          id: "inventory_card",
                          label: `Specific Bike Card (${countBySource("inventory_card")})`,
                        },
                        { id: "test_ride", label: `Test Ride (${countBySource("test_ride")})` },
                        {
                          id: "bike_detail",
                          label: `Bike Detail (${countBySource("bike_detail")})`,
                        },
                        {
                          id: "contact_page",
                          label: `Contact Page (${countBySource("contact_page")})`,
                        },
                        {
                          id: "sell_bike",
                          label: `Sell Your Bike (${countBySource("sell_bike")})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setEnquirySourceFilter(f.id)}
                        className={`px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors cursor-pointer ${
                          enquirySourceFilter === f.id
                            ? "bg-[#D7192D] text-white"
                            : "border border-[#A5A5A5]/30 text-[#A5A5A5] hover:text-white"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredRows.length === 0 ? (
                  <div className="border border-[#A5A5A5]/25 bg-[#1C1C1C] p-14 text-center">
                    <p className="font-display text-xl font-semibold text-white">
                      No Enquiries Found
                    </p>
                    <p className="mt-2 text-sm text-[#A5A5A5]">
                      All enquiries from the Specific Bike Card, Test Ride, Bike Detail pages,
                      Contact page, and Sell Your Bike form appear here with their exact source.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-[#A5A5A5]/25 bg-[#1C1C1C]">
                    <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#A5A5A5]/20 bg-[#111111] font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                          <th className="px-4 py-4">Source</th>
                          <th className="px-4 py-4">Bike / Topic</th>
                          <th className="px-4 py-4">Customer Name</th>
                          <th className="px-4 py-4">Mobile Number</th>
                          <th className="px-4 py-4">Email Address</th>
                          <th className="px-4 py-4">Message / Summary</th>
                          <th className="px-4 py-4">Date</th>
                          <th className="px-4 py-4">Status</th>
                          <th className="px-4 py-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#A5A5A5]/15">
                        {filteredRows.map((row) => {
                          const meta = getSourceMeta(row.source);
                          return (
                            <tr key={row.id} className="hover:bg-[#111111]/45">
                              <td className="px-4 py-4">
                                <span
                                  className={`inline-block whitespace-nowrap px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] ${meta.badgeClass}`}
                                >
                                  {meta.label}
                                </span>
                              </td>
                              <td className="px-4 py-4 font-medium text-white">{row.subject}</td>
                              <td className="px-4 py-4 font-medium text-white">{row.name}</td>
                              <td className="px-4 py-4 font-mono text-xs text-[#D2D2D5]">
                                {row.phone}
                              </td>
                              <td className="px-4 py-4 text-xs text-[#D2D2D5]">{row.email}</td>
                              <td className="max-w-xs px-4 py-4 text-xs text-[#D2D2D5]">
                                <p className="line-clamp-2">{row.message}</p>
                              </td>
                              <td className="px-4 py-4 font-mono text-xs text-[#A5A5A5]">
                                {new Date(row.created_at).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </td>
                              <td className="px-4 py-4">
                                {row.kind === "customer" ? (
                                  <select
                                    disabled={busyId === row.raw.id}
                                    value={row.raw.status}
                                    onChange={(e) =>
                                      updateBuyerQuery(row.raw.id, {
                                        status: e.target.value as EnquiryStatus,
                                      })
                                    }
                                    className="border border-[#A5A5A5]/35 bg-[#111111] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white"
                                  >
                                    <option value="new">New</option>
                                    <option value="contacted">Contacted</option>
                                    <option value="in_progress">In Progress</option>
                                    <option value="closed">Closed</option>
                                  </select>
                                ) : (
                                  <select
                                    disabled={busyId === row.raw.id}
                                    value={row.raw.status}
                                    onChange={(e) =>
                                      updateSubmission(row.raw.id, {
                                        status: e.target.value as SubmissionStatus,
                                      })
                                    }
                                    className="border border-[#A5A5A5]/35 bg-[#111111] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white"
                                  >
                                    <option value="NEW">New</option>
                                    <option value="UNDER_REVIEW">Under Review</option>
                                    <option value="CONTACTED">Contacted</option>
                                    <option value="ACCEPTED">Accepted</option>
                                    <option value="REJECTED">Rejected</option>
                                  </select>
                                )}
                              </td>
                              <td className="px-4 py-4 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    row.kind === "customer"
                                      ? setSelectedBuyerQuery(row.raw)
                                      : setSelectedSubmission(row.raw)
                                  }
                                  className="bg-white px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#111111] transition-colors hover:bg-[#D7192D] hover:text-white cursor-pointer"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}
        </main>
      </div>

      {/* ==================== BUYER QUERY VIEW DETAILS MODAL ==================== */}
      {selectedBuyerQuery && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#A5A5A5]/35 bg-[#1C1C1C] p-6 text-white sm:p-8">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#E31837]" />

            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#A5A5A5]/25 pb-5">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#D7192D]">
                  {getSourceMeta(selectedBuyerQuery.source).modalSubtitle}
                </span>
                <h2 className="mt-1 font-display text-2xl font-semibold text-white">
                  {selectedBuyerQuery.motorcycle_label}
                </h2>
                <p className="mt-1 font-mono text-xs text-[#A5A5A5]">
                  Received {new Date(selectedBuyerQuery.created_at).toLocaleString("en-IN")}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  disabled={busyId === selectedBuyerQuery.id}
                  value={selectedBuyerQuery.status}
                  onChange={(e) =>
                    updateBuyerQuery(selectedBuyerQuery.id, {
                      status: e.target.value as EnquiryStatus,
                    })
                  }
                  className="border border-[#A5A5A5]/45 bg-[#111111] px-3 py-2 font-mono text-xs uppercase tracking-wider text-white"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="in_progress">In Progress</option>
                  <option value="closed">Closed</option>
                </select>
                <button
                  type="button"
                  onClick={() => setSelectedBuyerQuery(null)}
                  className="border border-[#A5A5A5]/35 p-2 text-[#A5A5A5] hover:border-white hover:text-white cursor-pointer"
                  aria-label="Close buyer query details"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Direct Contact Buttons */}
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a
                href={`tel:${selectedBuyerQuery.phone}`}
                className="inline-flex items-center gap-2 border border-white bg-white px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#111111] hover:bg-[#E31837] hover:border-[#E31837] hover:text-white"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Call Buyer</span>
              </a>

              <a
                href={buildWhatsAppLink(
                  `Hello ${selectedBuyerQuery.customer_name}, this is REVCO regarding your query for ${selectedBuyerQuery.motorcycle_label}.`,
                  selectedBuyerQuery.phone
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#E31837] px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-white hover:bg-white hover:text-[#111111]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp Buyer</span>
              </a>

              <a
                href={`mailto:${selectedBuyerQuery.email}?subject=${encodeURIComponent(
                  `REVCO Response: ${selectedBuyerQuery.motorcycle_label}`
                )}&body=${encodeURIComponent(
                  `Hello ${selectedBuyerQuery.customer_name},\n\nThank you for your query regarding ${selectedBuyerQuery.motorcycle_label}.\n\n`
                )}`}
                className="inline-flex items-center gap-2 border border-[#A5A5A5]/45 px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-white hover:border-white"
              >
                <Mail className="h-3.5 w-3.5 text-[#E31837]" />
                <span>Email Buyer</span>
              </a>
            </div>

            <div className="mt-6 space-y-5 border border-[#A5A5A5]/25 bg-[#111111] p-6">
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Buyer Name
                  </dt>
                  <dd className="mt-1 font-medium text-white">
                    {selectedBuyerQuery.customer_name}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Mobile Number
                  </dt>
                  <dd className="mt-1 font-mono text-white">{selectedBuyerQuery.phone}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Email Address
                  </dt>
                  <dd className="mt-1 text-white">{selectedBuyerQuery.email}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Buyer Query Message
                  </dt>
                  <dd className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#D2D2D5]">
                    {selectedBuyerQuery.message}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 border border-[#A5A5A5]/25 bg-[#111111] p-6">
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Internal Admin Notes (Auto-saves on blur)
              </label>
              <textarea
                rows={3}
                key={selectedBuyerQuery.id}
                defaultValue={selectedBuyerQuery.internal_notes}
                onBlur={(e) => {
                  if (e.target.value !== selectedBuyerQuery.internal_notes) {
                    updateBuyerQuery(selectedBuyerQuery.id, {
                      internal_notes: e.target.value,
                    });
                  }
                }}
                placeholder="Add follow-up notes..."
                className="mt-2 w-full border border-[#A5A5A5]/35 bg-[#1C1C1C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#A5A5A5]/50 focus:border-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== ENQUIRY VIEW DETAILS MODAL ==================== */}
      {selectedSubmission && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-[#A5A5A5]/35 bg-[#1C1C1C] p-6 text-white sm:p-10">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#E31837]" />

            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#A5A5A5]/25 pb-5">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E31837]">
                  Sell Bike Enquiry · {selectedSubmission.reference_code}
                </span>
                <h2 className="mt-1 font-display text-2xl font-semibold text-white">
                  {selectedSubmission.year} {selectedSubmission.brand} {selectedSubmission.model}
                </h2>
                <p className="mt-1 font-mono text-xs text-[#A5A5A5]">
                  Submitted{" "}
                  {new Date(selectedSubmission.created_at).toLocaleString("en-IN")}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  disabled={busyId === selectedSubmission.id}
                  value={selectedSubmission.status}
                  onChange={(e) =>
                    updateSubmission(selectedSubmission.id, {
                      status: e.target.value as SubmissionStatus,
                    })
                  }
                  className="border border-[#A5A5A5]/45 bg-[#111111] px-3 py-2 font-mono text-xs uppercase tracking-wider text-white"
                >
                  <option value="NEW">New</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="REJECTED">Rejected</option>
                </select>
                <button
                  type="button"
                  onClick={() => setSelectedSubmission(null)}
                  className="border border-[#A5A5A5]/35 p-2 text-[#A5A5A5] hover:border-white hover:text-white cursor-pointer"
                  aria-label="Close enquiry details"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Direct Contact Buttons & Preferred Method Banner */}
            <div className="mt-6 flex flex-col justify-between gap-4 border border-[#A5A5A5]/25 bg-[#111111] p-5 sm:flex-row sm:items-center">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
                  Seller&apos;s Preferred Contact Method
                </span>
                <p className="mt-1 font-display text-lg font-semibold text-[#E31837]">
                  {selectedSubmission.preferred_contact_method}
                  {selectedSubmission.best_time_to_contact
                    ? ` · ${selectedSubmission.best_time_to_contact}`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={`tel:${selectedSubmission.phone}`}
                  className="inline-flex items-center gap-2 border border-white bg-white px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#111111] hover:bg-[#E31837] hover:border-[#E31837] hover:text-white"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Call Seller</span>
                </a>

                <a
                  href={buildWhatsAppLink(
                    `Hello ${selectedSubmission.seller_name}, this is REVCO regarding your ${selectedSubmission.year} ${selectedSubmission.brand} ${selectedSubmission.model} enquiry (${selectedSubmission.reference_code}).`,
                    selectedSubmission.phone
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#E31837] px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-white hover:bg-white hover:text-[#111111]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp Seller</span>
                </a>

                <a
                  href={`mailto:${selectedSubmission.email}?subject=${encodeURIComponent(
                    `REVCO Enquiry Update: ${selectedSubmission.year} ${selectedSubmission.brand} ${selectedSubmission.model} (${selectedSubmission.reference_code})`
                  )}&body=${encodeURIComponent(
                    `Hello ${selectedSubmission.seller_name},\n\nThank you for submitting your ${selectedSubmission.year} ${selectedSubmission.brand} ${selectedSubmission.model} to REVCO.\n\n`
                  )}`}
                  className="inline-flex items-center gap-2 border border-[#A5A5A5]/45 px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-white hover:border-white"
                >
                  <Mail className="h-3.5 w-3.5 text-[#E31837]" />
                  <span>Email Seller</span>
                </a>
              </div>
            </div>

            {/* SECTION 1: SELLER PERSONAL INFORMATION */}
            <div className="mt-8 border border-[#A5A5A5]/25 bg-[#111111] p-6">
              <h3 className="border-b border-[#A5A5A5]/20 pb-3 font-mono text-xs uppercase tracking-[0.24em] text-[#E31837]">
                Section 1: Seller Personal Information
              </h3>
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Seller Full Name
                  </dt>
                  <dd className="mt-1 font-medium text-white">{selectedSubmission.seller_name}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Gmail / Email Address
                  </dt>
                  <dd className="mt-1 text-white">{selectedSubmission.email}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Primary Mobile Number
                  </dt>
                  <dd className="mt-1 font-mono text-white">{selectedSubmission.phone}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Alternate Contact Number
                  </dt>
                  <dd className="mt-1 font-mono text-[#D2D2D5]">
                    {selectedSubmission.alternate_number || "Not provided"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    City
                  </dt>
                  <dd className="mt-1 text-white">{selectedSubmission.city || "—"}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    State
                  </dt>
                  <dd className="mt-1 text-white">{selectedSubmission.state || "—"}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Preferred Contact Method
                  </dt>
                  <dd className="mt-1 font-semibold text-white">
                    {selectedSubmission.preferred_contact_method}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Best Time to Contact
                  </dt>
                  <dd className="mt-1 text-[#D2D2D5]">
                    {selectedSubmission.best_time_to_contact || "Anytime"}
                  </dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Complete Address
                  </dt>
                  <dd className="mt-1 text-[#D2D2D5]">
                    {selectedSubmission.address || "Not provided"}
                  </dd>
                </div>
              </dl>
            </div>

            {/* SECTION 2: BIKE INFORMATION */}
            <div className="mt-6 border border-[#A5A5A5]/25 bg-[#111111] p-6">
              <h3 className="border-b border-[#A5A5A5]/20 pb-3 font-mono text-xs uppercase tracking-[0.24em] text-[#E31837]">
                Section 2: Bike Information
              </h3>
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Bike Manufacturer / Brand
                  </dt>
                  <dd className="mt-1 font-medium text-white">{selectedSubmission.brand}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Bike Model
                  </dt>
                  <dd className="mt-1 font-medium text-white">{selectedSubmission.model}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Manufacturing Year
                  </dt>
                  <dd className="mt-1 font-mono text-white">{selectedSubmission.year}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Registration Year
                  </dt>
                  <dd className="mt-1 font-mono text-white">
                    {selectedSubmission.registration_year ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Engine Capacity
                  </dt>
                  <dd className="mt-1 font-mono text-white">
                    {formatNumber(selectedSubmission.engine_cc)} cc
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Kilometres Driven
                  </dt>
                  <dd className="mt-1 font-mono text-white">
                    {formatNumber(selectedSubmission.kilometres)} km
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Fuel Type
                  </dt>
                  <dd className="mt-1 text-white">{selectedSubmission.fuel_type}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Transmission
                  </dt>
                  <dd className="mt-1 text-white">{selectedSubmission.transmission}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Previous Owners
                  </dt>
                  <dd className="mt-1 font-mono text-white">{selectedSubmission.owners}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Registration Number
                  </dt>
                  <dd className="mt-1 font-mono text-white">
                    {selectedSubmission.registration_number || selectedSubmission.registration_details}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Expected Selling Price
                  </dt>
                  <dd className="mt-1 font-mono font-semibold text-white">
                    {formatINR(selectedSubmission.expected_price)}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Insurance Validity
                  </dt>
                  <dd className="mt-1 text-white">
                    {selectedSubmission.insurance_validity || "Not specified"}
                  </dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Bike Condition
                  </dt>
                  <dd className="mt-1 text-white">{selectedSubmission.condition}</dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                    Additional Description
                  </dt>
                  <dd className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#D2D2D5]">
                    {selectedSubmission.description || "No additional notes provided."}
                  </dd>
                </div>
              </dl>

              {/* Uploaded Bike Images */}
              <div className="mt-6 border-t border-[#A5A5A5]/20 pt-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A5A5A5]">
                  Uploaded Bike Images ({selectedSubmission.image_urls.length})
                </span>
                {selectedSubmission.image_urls.length === 0 ? (
                  <p className="mt-2 text-xs text-[#A5A5A5]">No photographs uploaded by seller.</p>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {selectedSubmission.image_urls.map((url, idx) => (
                      <a
                        key={`${url}-${idx}`}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block aspect-[4/3] overflow-hidden border border-[#A5A5A5]/35 bg-[#1C1C1C]"
                      >
                        <img
                          src={url}
                          alt={`Seller bike photo ${idx + 1}`}
                          className="h-full w-full object-cover transition-transform hover:scale-105"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Admin Internal Notes */}
            <div className="mt-6 border border-[#A5A5A5]/25 bg-[#111111] p-6">
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#A5A5A5]">
                Internal Admin Review Notes (Auto-saves on blur)
              </label>
              <textarea
                rows={3}
                key={selectedSubmission.id}
                defaultValue={selectedSubmission.internal_notes}
                onBlur={(e) => {
                  if (e.target.value !== selectedSubmission.internal_notes) {
                    updateSubmission(selectedSubmission.id, {
                      internal_notes: e.target.value,
                    });
                  }
                }}
                placeholder="Record valuation feedback, call summary, or inspection scheduling..."
                className="mt-2 w-full border border-[#A5A5A5]/35 bg-[#1C1C1C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#A5A5A5]/50 focus:border-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
