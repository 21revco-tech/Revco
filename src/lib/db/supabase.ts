import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AdminUser,
  AvailabilityStatus,
  CustomerEnquiry,
  DashboardMetrics,
  EnquiryStatus,
  Motorcycle,
  MotorcycleFilters,
  SellerSubmission,
  SubmissionStatus,
  TestRideRequest,
  TestRideStatus,
} from "@/types/revco";
import { slugifyBike } from "@/lib/constants";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

/**
 * Server-only Supabase admin client (never imported by client components).
 */
export function getSupabaseAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Supabase server credentials are not configured.");
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getSupabaseAnonClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase public credentials are not configured.");
  }
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const supabaseRepo = {
  async verifyAdminCredentials(email: string, password: string): Promise<AdminUser | null> {
    const anon = getSupabaseAnonClient();
    const { data, error } = await anon.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) return null;

    const admin = getSupabaseAdminClient();
    const { data: adminRow } = await admin
      .from("admin_users")
      .select("id, email, full_name, role, is_active")
      .eq("user_id", data.user.id)
      .eq("is_active", true)
      .single();

    if (!adminRow) return null;
    return {
      id: adminRow.id,
      email: adminRow.email,
      full_name: adminRow.full_name,
      role: adminRow.role,
    };
  },

  async getAdminById(id: string): Promise<AdminUser | null> {
    const admin = getSupabaseAdminClient();
    const { data } = await admin
      .from("admin_users")
      .select("id, email, full_name, role")
      .eq("id", id)
      .eq("is_active", true)
      .single();
    if (!data) return null;
    return data as AdminUser;
  },

  async countPublishedMotorcycles(): Promise<number> {
    const client = getSupabaseAnonClient();
    const { count } = await client
      .from("motorcycles")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true);
    return count || 0;
  },

  async listMotorcycles(filters: MotorcycleFilters = {}): Promise<Motorcycle[]> {
    const client = filters.includeUnpublished
      ? getSupabaseAdminClient()
      : getSupabaseAnonClient();

    let query = client.from("motorcycles").select("*, images:motorcycle_images(*)");

    if (!filters.includeUnpublished) query = query.eq("is_published", true);
    if (filters.featuredOnly) query = query.eq("is_featured", true);
    if (filters.brand && filters.brand !== "all") query = query.ilike("brand", filters.brand);
    if (typeof filters.minPrice === "number") query = query.gte("asking_price", filters.minPrice);
    if (typeof filters.maxPrice === "number") query = query.lte("asking_price", filters.maxPrice);
    if (typeof filters.minYear === "number") query = query.gte("year", filters.minYear);
    if (typeof filters.maxYear === "number") query = query.lte("year", filters.maxYear);
    if (typeof filters.minCc === "number") query = query.gte("engine_cc", filters.minCc);
    if (typeof filters.maxCc === "number") query = query.lte("engine_cc", filters.maxCc);
    if (typeof filters.maxKm === "number") query = query.lte("kilometres", filters.maxKm);
    if (filters.availability && filters.availability !== "all") {
      query = query.eq("availability_status", filters.availability);
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim();
      query = query.or(`brand.ilike.%${q}%,model.ilike.%${q}%,colour.ilike.%${q}%`);
    }

    if (filters.sort === "price_asc") {
      query = query.order("asking_price", { ascending: true });
    } else if (filters.sort === "price_desc") {
      query = query.order("asking_price", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((row) => ({
      ...row,
      images: (row.images || []).sort(
        (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
      ),
    })) as Motorcycle[];
  },

  async getMotorcycleBySlug(slug: string, includeUnpublished = false): Promise<Motorcycle | null> {
    const client = includeUnpublished ? getSupabaseAdminClient() : getSupabaseAnonClient();
    let query = client
      .from("motorcycles")
      .select("*, images:motorcycle_images(*)")
      .eq("slug", slug);
    if (!includeUnpublished) query = query.eq("is_published", true);
    const { data } = await query.maybeSingle();
    if (!data) return null;
    return {
      ...data,
      images: (data.images || []).sort(
        (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
      ),
    } as Motorcycle;
  },

  async getMotorcycleById(id: string): Promise<Motorcycle | null> {
    const admin = getSupabaseAdminClient();
    const { data } = await admin
      .from("motorcycles")
      .select("*, images:motorcycle_images(*)")
      .eq("id", id)
      .maybeSingle();
    if (!data) return null;
    return {
      ...data,
      images: (data.images || []).sort(
        (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
      ),
    } as Motorcycle;
  },

  async createMotorcycle(input: {
    brand: string;
    model: string;
    year: number;
    registration_year?: number | null;
    engine_cc: number;
    kilometres: number;
    fuel_type?: string;
    transmission?: string;
    owners: number;
    registration_number?: string;
    registration_state?: string;
    registration_location?: string;
    colour?: string;
    condition: string;
    asking_price: number;
    insurance_validity?: string;
    service_history?: string;
    additional_specifications?: string;
    description: string;
    primary_image?: string;
    inspection_status?: string;
    inspection_notes?: string;
    availability_status: AvailabilityStatus;
    status?: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
    is_published?: boolean;
    is_featured?: boolean;
    images: Array<{ url: string; alt_text?: string; sort_order?: number; is_primary?: boolean }>;
  }): Promise<Motorcycle> {
    const admin = getSupabaseAdminClient();
    const suffix = crypto.randomBytes(2).toString("hex");
    const slug = slugifyBike(input.year, input.brand, input.model, suffix);
    const {
      images,
      registration_year: _ry,
      fuel_type: _ft,
      transmission: _tr,
      registration_location,
      insurance_validity: _iv,
      service_history: _sh,
      additional_specifications: _as,
      primary_image: _pi,
      status,
      ...bikeFields
    } = input;
    const isPublished = status ? status === "PUBLISHED" : Boolean(input.is_published);

    const { data, error } = await admin
      .from("motorcycles")
      .insert({
        ...bikeFields,
        registration_state: registration_location || input.registration_state || "",
        is_published: isPublished,
        slug,
      })
      .select("*")
      .single();
    if (error || !data) throw error || new Error("Insert failed");

    if (images.length > 0) {
      await admin.from("motorcycle_images").insert(
        images.map((img, idx) => ({
          motorcycle_id: data.id,
          url: img.url,
          alt_text: img.alt_text || `${input.year} ${input.brand} ${input.model}`,
          sort_order: img.sort_order ?? idx,
          is_primary: img.is_primary || idx === 0,
        }))
      );
    }

    const created = await this.getMotorcycleById(data.id);
    if (!created) throw new Error("Motorcycle not found after creation");
    return created;
  },

  async updateMotorcycle(
    id: string,
    patch: Partial<{
      brand: string;
      model: string;
      year: number;
      engine_cc: number;
      kilometres: number;
      owners: number;
      registration_number: string;
      registration_state: string;
      colour: string;
      condition: string;
      asking_price: number;
      description: string;
      inspection_status: string;
      inspection_notes: string;
      availability_status: AvailabilityStatus;
      is_published: boolean;
      is_featured: boolean;
      images: Array<{ url: string; alt_text?: string; sort_order?: number; is_primary?: boolean }>;
    }>
  ): Promise<Motorcycle | null> {
    const admin = getSupabaseAdminClient();
    const { images, ...rest } = patch;
    if (Object.keys(rest).length > 0) {
      const { error } = await admin.from("motorcycles").update(rest).eq("id", id);
      if (error) throw error;
    }
    if (images !== undefined) {
      await admin.from("motorcycle_images").delete().eq("motorcycle_id", id);
      if (images.length > 0) {
        await admin.from("motorcycle_images").insert(
          images.map((img, idx) => ({
            motorcycle_id: id,
            url: img.url,
            alt_text: img.alt_text || "",
            sort_order: img.sort_order ?? idx,
            is_primary: img.is_primary || idx === 0,
          }))
        );
      }
    }
    return this.getMotorcycleById(id);
  },

  async deleteMotorcycle(id: string): Promise<boolean> {
    const admin = getSupabaseAdminClient();
    const { error } = await admin.from("motorcycles").delete().eq("id", id);
    return !error;
  },

  async createSellerSubmission(input: {
    seller_name: string;
    phone: string;
    alternate_number?: string;
    email: string;
    city?: string;
    state?: string;
    address?: string;
    preferred_contact_method?: string;
    best_time_to_contact?: string;
    brand: string;
    model: string;
    year: number;
    registration_year?: number | null;
    engine_cc: number;
    kilometres: number;
    fuel_type?: string;
    transmission?: string;
    owners: number;
    expected_price: number;
    registration_number?: string;
    registration_details?: string;
    insurance_validity?: string;
    condition: string;
    description?: string;
    image_urls?: string[];
  }): Promise<SellerSubmission> {
    const admin = getSupabaseAdminClient();
    const reference_code = `REV-${new Date().getFullYear()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;
    const { data, error } = await admin
      .from("seller_submissions")
      .insert({
        seller_name: input.seller_name,
        phone: input.phone,
        email: input.email,
        brand: input.brand,
        model: input.model,
        year: input.year,
        engine_cc: input.engine_cc,
        kilometres: input.kilometres,
        owners: input.owners,
        expected_price: input.expected_price,
        registration_details: input.registration_number || input.registration_details || "",
        condition: input.condition,
        description: input.description || "",
        image_urls: input.image_urls || [],
        reference_code,
      })
      .select("*")
      .single();
    if (error || !data) throw error || new Error("Submission failed");
    return data as SellerSubmission;
  },

  async listSellerSubmissions(): Promise<SellerSubmission[]> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("seller_submissions")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []) as SellerSubmission[];
  },

  async updateSellerSubmission(
    id: string,
    patch: { status?: SubmissionStatus; internal_notes?: string }
  ): Promise<SellerSubmission | null> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("seller_submissions")
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data as SellerSubmission | null;
  },

  async createCustomerEnquiry(input: {
    motorcycle_id: string | null;
    motorcycle_label: string;
    customer_name: string;
    phone: string;
    email: string;
    message: string;
    source: "bike_detail" | "contact_page";
  }): Promise<CustomerEnquiry> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("customer_enquiries")
      .insert(input)
      .select("*")
      .single();
    if (error || !data) throw error || new Error("Enquiry failed");
    return data as CustomerEnquiry;
  },

  async listCustomerEnquiries(): Promise<CustomerEnquiry[]> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("customer_enquiries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []) as CustomerEnquiry[];
  },

  async updateCustomerEnquiry(
    id: string,
    patch: { status?: EnquiryStatus; internal_notes?: string }
  ): Promise<CustomerEnquiry | null> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("customer_enquiries")
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data as CustomerEnquiry | null;
  },

  async createTestRideRequest(input: {
    motorcycle_id: string | null;
    motorcycle_label: string;
    customer_name: string;
    phone: string;
    email: string;
    preferred_date: string;
    preferred_time: string;
    riding_experience: string;
    notes: string;
  }): Promise<TestRideRequest> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("test_ride_requests")
      .insert(input)
      .select("*")
      .single();
    if (error || !data) throw error || new Error("Test ride request failed");
    return data as TestRideRequest;
  },

  async listTestRideRequests(): Promise<TestRideRequest[]> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("test_ride_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []) as TestRideRequest[];
  },

  async updateTestRideRequest(
    id: string,
    patch: { status?: TestRideStatus; internal_notes?: string }
  ): Promise<TestRideRequest | null> {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin
      .from("test_ride_requests")
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data as TestRideRequest | null;
  },

  async saveMediaAsset(): Promise<void> {
    // Handled via Supabase Storage bucket
  },

  async getMediaAsset(): Promise<{ contentType: string; data: Buffer } | null> {
    return null;
  },

  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const admin = getSupabaseAdminClient();
    const [bikes, subs, enqs, rides] = await Promise.all([
      admin.from("motorcycles").select("availability_status, is_published"),
      admin.from("seller_submissions").select("id", { count: "exact", head: true }),
      admin
        .from("customer_enquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "new"),
      admin
        .from("test_ride_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
    ]);

    const bikeList = bikes.data || [];
    const publishedCount = bikeList.filter((b) => b.is_published).length;
    return {
      totalMotorcycles: bikeList.length,
      publishedMotorcycles: publishedCount,
      draftMotorcycles: bikeList.length - publishedCount,
      unpublishedMotorcycles: 0,
      availableMotorcycles: bikeList.filter((b) => b.availability_status === "available").length,
      reservedMotorcycles: bikeList.filter((b) => b.availability_status === "reserved").length,
      soldMotorcycles: bikeList.filter((b) => b.availability_status === "sold").length,
      totalSellerSubmissions: subs.count || 0,
      newSellerSubmissions: subs.count || 0,
      newCustomerEnquiries: enqs.count || 0,
      pendingTestRideRequests: rides.count || 0,
    };
  },
};
