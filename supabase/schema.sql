-- ============================================================================
-- REVCO — Superbike Marketplace PostgreSQL Schema & Row Level Security (Supabase)
-- ============================================================================
-- Run this script in your Supabase SQL Editor.
-- It sets up all tables, indexes, triggers, storage buckets, and strict RLS.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ADMIN USERS (Maps Supabase auth.users to authorized REVCO administrators)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'REVCO Administrator',
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Security helper function for RLS policies
CREATE OR REPLACE FUNCTION public.is_revco_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
      AND is_active = true
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. MOTORCYCLES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.motorcycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL CHECK (year >= 1990 AND year <= 2030),
  engine_cc INTEGER NOT NULL CHECK (engine_cc >= 100 AND engine_cc <= 3000),
  kilometres INTEGER NOT NULL CHECK (kilometres >= 0),
  owners INTEGER NOT NULL CHECK (owners >= 1 AND owners <= 15),
  registration_number TEXT NOT NULL DEFAULT '',
  registration_state TEXT NOT NULL DEFAULT '',
  colour TEXT NOT NULL,
  condition TEXT NOT NULL,
  asking_price BIGINT NOT NULL CHECK (asking_price >= 0),
  description TEXT NOT NULL,
  inspection_status TEXT NOT NULL DEFAULT 'Pending Admin Record',
  inspection_notes TEXT NOT NULL DEFAULT '',
  availability_status TEXT NOT NULL DEFAULT 'available'
    CHECK (availability_status IN ('available', 'reserved', 'sold')),
  is_published BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_motorcycles_published_created
  ON public.motorcycles (is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_motorcycles_brand
  ON public.motorcycles (brand);
CREATE INDEX IF NOT EXISTS idx_motorcycles_availability
  ON public.motorcycles (availability_status);

-- ----------------------------------------------------------------------------
-- 3. MOTORCYCLE IMAGES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.motorcycle_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  motorcycle_id UUID NOT NULL REFERENCES public.motorcycles(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_motorcycle_images_bike
  ON public.motorcycle_images (motorcycle_id, sort_order ASC);

-- ----------------------------------------------------------------------------
-- 4. SELLER SUBMISSIONS (Public can insert ONLY; never publishes a listing)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT UNIQUE NOT NULL,
  seller_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL CHECK (year >= 1990 AND year <= 2030),
  engine_cc INTEGER NOT NULL CHECK (engine_cc >= 100 AND engine_cc <= 3000),
  kilometres INTEGER NOT NULL CHECK (kilometres >= 0),
  owners INTEGER NOT NULL CHECK (owners >= 1 AND owners <= 15),
  expected_price BIGINT NOT NULL CHECK (expected_price >= 0),
  registration_details TEXT NOT NULL,
  condition TEXT NOT NULL,
  description TEXT NOT NULL,
  image_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'reviewing', 'contacted', 'inspection_scheduled', 'acquired', 'declined')),
  internal_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. CUSTOMER ENQUIRIES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  motorcycle_id UUID REFERENCES public.motorcycles(id) ON DELETE SET NULL,
  motorcycle_label TEXT NOT NULL DEFAULT 'General Showroom Enquiry',
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'bike_detail' CHECK (source IN ('bike_detail', 'contact_page')),
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'in_progress', 'closed')),
  internal_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. TEST RIDE REQUESTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.test_ride_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  motorcycle_id UUID REFERENCES public.motorcycles(id) ON DELETE SET NULL,
  motorcycle_label TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  preferred_date TEXT NOT NULL,
  preferred_time TEXT NOT NULL DEFAULT '',
  riding_experience TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  internal_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- AUTO-UPDATE updated_at TRIGGER
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_motorcycles_updated_at ON public.motorcycles;
CREATE TRIGGER trg_motorcycles_updated_at
  BEFORE UPDATE ON public.motorcycles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_seller_submissions_updated_at ON public.seller_submissions;
CREATE TRIGGER trg_seller_submissions_updated_at
  BEFORE UPDATE ON public.seller_submissions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_customer_enquiries_updated_at ON public.customer_enquiries;
CREATE TRIGGER trg_customer_enquiries_updated_at
  BEFORE UPDATE ON public.customer_enquiries
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_test_ride_requests_updated_at ON public.test_ride_requests;
CREATE TRIGGER trg_test_ride_requests_updated_at
  BEFORE UPDATE ON public.test_ride_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.motorcycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.motorcycle_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_ride_requests ENABLE ROW LEVEL SECURITY;

-- admin_users: only active admins can read own record / manage
CREATE POLICY "Admins can view admin_users"
  ON public.admin_users FOR SELECT
  USING (public.is_revco_admin());

-- motorcycles: public reads ONLY published motorcycles; admins have full CRUD
CREATE POLICY "Public can view published motorcycles"
  ON public.motorcycles FOR SELECT
  USING (is_published = true OR public.is_revco_admin());

CREATE POLICY "Admins can insert motorcycles"
  ON public.motorcycles FOR INSERT
  WITH CHECK (public.is_revco_admin());

CREATE POLICY "Admins can update motorcycles"
  ON public.motorcycles FOR UPDATE
  USING (public.is_revco_admin())
  WITH CHECK (public.is_revco_admin());

CREATE POLICY "Admins can delete motorcycles"
  ON public.motorcycles FOR DELETE
  USING (public.is_revco_admin());

-- motorcycle_images: public reads images of published bikes; admins manage all
CREATE POLICY "Public can view published motorcycle images"
  ON public.motorcycle_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.motorcycles m
      WHERE m.id = motorcycle_id AND (m.is_published = true OR public.is_revco_admin())
    )
  );

CREATE POLICY "Admins can manage motorcycle images"
  ON public.motorcycle_images FOR ALL
  USING (public.is_revco_admin())
  WITH CHECK (public.is_revco_admin());

-- seller_submissions: anyone can INSERT (submit); ONLY admins can SELECT/UPDATE/DELETE
CREATE POLICY "Public can submit seller requests"
  ON public.seller_submissions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can view seller submissions"
  ON public.seller_submissions FOR SELECT
  USING (public.is_revco_admin());

CREATE POLICY "Admins can update seller submissions"
  ON public.seller_submissions FOR UPDATE
  USING (public.is_revco_admin())
  WITH CHECK (public.is_revco_admin());

CREATE POLICY "Admins can delete seller submissions"
  ON public.seller_submissions FOR DELETE
  USING (public.is_revco_admin());

-- customer_enquiries: anyone can INSERT; ONLY admins can SELECT/UPDATE/DELETE
CREATE POLICY "Public can create customer enquiries"
  ON public.customer_enquiries FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can manage customer enquiries"
  ON public.customer_enquiries FOR ALL
  USING (public.is_revco_admin())
  WITH CHECK (public.is_revco_admin());

-- test_ride_requests: anyone can INSERT; ONLY admins can SELECT/UPDATE/DELETE
CREATE POLICY "Public can request test rides"
  ON public.test_ride_requests FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can manage test ride requests"
  ON public.test_ride_requests FOR ALL
  USING (public.is_revco_admin())
  WITH CHECK (public.is_revco_admin());

-- ----------------------------------------------------------------------------
-- SUPABASE STORAGE BUCKET & POLICIES
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'revco-media',
  'revco-media',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access to revco-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'revco-media');

CREATE POLICY "Admins can manage revco-media"
  ON storage.objects FOR ALL
  USING (bucket_id = 'revco-media' AND public.is_revco_admin())
  WITH CHECK (bucket_id = 'revco-media' AND public.is_revco_admin());
