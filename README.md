# REVCO — Luxury Superbike Experience & Marketplace

Cinematic luxury superbike brand experience built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **GSAP + ScrollTrigger**, and a dual database architecture supporting **Supabase (PostgreSQL + Auth + Storage + RLS)** for production and **local SQLite (`node:sqlite`)** for zero-config local development.

## Brand Identity
- **Colours**: White (`#FFFFFF`), Metallic Silver / Grey (`#A5A5A5`), Deep Black (`#111111`), Racing Red (`#D7192D`)
- **Official Contact**: `www.revco.in` · `@RevCo.In` · `+91 97014 59085` · `+91 75696 57901`
- **Experience**: Completely silent, scroll-driven 6-scene GSAP ScrollTrigger Suzuki Hayabusa GSX1300R showcase. Additional angle photographs can be plugged directly into `HAYABUSA_SCENES` in `src/components/HayabusaScrollExperience.tsx`.

## Inventory Launch Mode
- By default (`NEXT_PUBLIC_INVENTORY_LIVE=false`), `/inventory` displays the luxury **Coming Soon** page (`A NEW STANDARD IS ARRIVING.`) and the homepage contains zero inventory cards or pricing.
- All backend APIs and the `/admin` portal remain fully operational for preparing listings ahead of launch.
- When ready to go live publicly, set `NEXT_PUBLIC_INVENTORY_LIVE=true` in `.env.local`.

## Quick Start
```bash
npm install
npm run dev
```
- **Admin Portal**: `/admin/login` (Local fallback default: `admin@revco.in` / `RevcoAdmin#2026`, override via `.env.local`).
- **Production Supabase**: Run `supabase/schema.sql`, create your admin user in Supabase Auth, insert their UUID into `public.admin_users`, and configure `.env.local` from `.env.example`.
