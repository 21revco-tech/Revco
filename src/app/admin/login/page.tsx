"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { RevcoLogo } from "@/components/RevcoLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const cleanEmail = email.trim();
      const cleanPassword = password.trim();
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed");
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid administrator credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="revco-obsidian-metal relative flex min-h-screen flex-col items-center justify-center px-6 py-16 text-white">
      {/* Racing Red architectural accents */}
      <div className="pointer-events-none absolute right-8 top-8 h-[3px] w-24 bg-[#D7192D]" />
      <div className="pointer-events-none absolute bottom-8 left-8 h-[3px] w-24 bg-[#D7192D]" />

      <div className="w-full max-w-md border border-white/15 bg-[#111111]/95 p-8 shadow-2xl sm:p-10">
        <div className="flex items-center justify-between">
          <RevcoLogo variant="light" className="h-7 w-auto" />
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D7192D]" />
            Restricted
          </span>
        </div>

        <div className="mt-8 border-t border-white/10 pt-8">
          <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D7192D]">
            Authorized Access Only
          </span>
          <h1 className="mt-2 font-display text-2xl font-semibold">REVCO Admin Portal</h1>
          <p className="mt-2 text-xs leading-relaxed text-[#A5A5A5]">
            Sign in with your administrator credentials to manage superbike inventory, seller
            submissions, and buyer queries.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label
              htmlFor="admin-email"
              className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]"
            >
              Administrator Email
            </label>
            <input
              id="admin-email"
              required
              suppressHydrationWarning
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@revco.in"
              className="mt-2 w-full border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-[#68686C] focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]"
            >
              Password
            </label>
            <div className="relative mt-2">
              <input
                id="admin-password"
                required
                suppressHydrationWarning
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full border border-white/15 bg-white/5 px-4 py-3 pr-11 text-sm text-white placeholder:text-[#68686C] focus:border-white focus:outline-none"
              />
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-[#A5A5A5] transition-colors hover:text-white cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="border border-[#D7192D]/60 bg-[#D7192D]/15 px-4 py-3 text-xs text-white">
              {error}
            </div>
          )}

          <button
            type="submit"
            suppressHydrationWarning
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2.5 bg-white py-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#111111] transition-colors hover:bg-[#D7192D] hover:text-white disabled:opacity-50 cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{submitting ? "Verifying Credentials..." : "Sign In To Portal"}</span>
          </button>
        </form>

        <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#A5A5A5] transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#D7192D]" />
            <span>Return to Website</span>
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#68686C]">
            No Public Signup
          </span>
        </div>
      </div>
    </div>
  );
}
