import crypto from "crypto";
import dns from "dns";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient, type BikeStatus as PrismaBikeStatus, type SellEnquiryStatus } from "@prisma/client";
import type {
  AdminUser,
  AvailabilityStatus,
  BikeStatus,
  CustomerEnquiry,
  DashboardMetrics,
  EnquirySource,
  EnquiryStatus,
  Motorcycle,
  MotorcycleFilters,
  PreferredContactMethod,
  SellerSubmission,
  SubmissionStatus,
} from "@/types/revco";
import { slugifyBike } from "@/lib/constants";
import { readEnv, sanitizeDiagnosticError } from "@/lib/env";
import { hashPassword, verifyPassword } from "@/lib/password";

const globalForPrisma = globalThis as unknown as {
  __revcoPrisma?: PrismaClient;
  __revcoPrismaUrl?: string;
  __revcoPrismaMode?: string;
  __revcoAdminBootstrapped?: boolean;
  __revcoNeonWs?: unknown;
};

let publicDnsResolver: dns.Resolver | null = null;
function getPublicDnsResolver(): dns.Resolver {
  if (!publicDnsResolver) {
    publicDnsResolver = new dns.Resolver();
    publicDnsResolver.setServers(["8.8.8.8", "1.1.1.1", "8.8.4.4"]);
  }
  return publicDnsResolver;
}

function resilientDnsLookup(
  hostname: string,
  options: dns.LookupOptions | ((err: NodeJS.ErrnoException | null, address: string, family: number) => void),
  callback?: (
    err: NodeJS.ErrnoException | null,
    address: string | dns.LookupAddress[],
    family?: number
  ) => void
) {
  let opts: dns.LookupOptions;
  let cb: (
    err: NodeJS.ErrnoException | null,
    address: string | dns.LookupAddress[],
    family?: number
  ) => void;

  if (typeof options === "function") {
    opts = {};
    cb = options as typeof cb;
  } else {
    opts = options || {};
    cb = callback!;
  }

  dns.lookup(hostname, opts, (err, address, family) => {
    if (!err) {
      cb(null, address, family);
      return;
    }

    // Fallback to public DNS when ISP/local DNS fails to resolve *.aws.neon.tech (ENOTFOUND)
    getPublicDnsResolver().resolve4(hostname, (resolveErr, addresses) => {
      if (resolveErr || !addresses || addresses.length === 0) {
        cb(err, "");
        return;
      }
      if (opts.all) {
        cb(
          null,
          addresses.map((addr) => ({ address: addr, family: 4 }))
        );
      } else {
        cb(null, addresses[0], 4);
      }
    });
  });
}

function getResilientNeonWebSocket() {
  if (globalForPrisma.__revcoNeonWs) {
    return globalForPrisma.__revcoNeonWs;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const BaseWS = require("ws");
  class ResilientNeonWebSocket extends BaseWS {
    constructor(address: unknown, protocols?: unknown, options?: Record<string, unknown>) {
      if (protocols && typeof protocols === "object" && !Array.isArray(protocols)) {
        super(address, { ...(protocols as Record<string, unknown>), lookup: resilientDnsLookup });
      } else {
        super(address, protocols, { ...(options || {}), lookup: resilientDnsLookup });
      }
    }
  }
  globalForPrisma.__revcoNeonWs = ResilientNeonWebSocket;
  return ResilientNeonWebSocket;
}

export function getDatabaseUrl(): string | undefined {
  const raw = readEnv("DATABASE_URL");
  if (!raw || raw.includes("USER:PASSWORD@HOST")) return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.hostname.includes("neon.tech")) {
      parsed.searchParams.delete("channel_binding");
    }
    if (!parsed.searchParams.has("connect_timeout")) {
      parsed.searchParams.set("connect_timeout", "30");
    }
    if (!parsed.searchParams.has("pool_timeout")) {
      parsed.searchParams.set("pool_timeout", "30");
    }
    return parsed.toString();
  } catch {
    return raw;
  }
}

export function getPrismaClient(): PrismaClient {
  const dbUrl = getDatabaseUrl();
  const desiredMode = dbUrl && dbUrl.includes("neon.tech") ? "neon-ws-v3" : "standard";
  if (
    !globalForPrisma.__revcoPrisma ||
    globalForPrisma.__revcoPrismaUrl !== dbUrl ||
    globalForPrisma.__revcoPrismaMode !== desiredMode
  ) {
    const log =
      process.env.NODE_ENV === "development"
        ? (["error", "warn"] as const)
        : (["error"] as const);

    if (desiredMode === "neon-ws-v3" && dbUrl) {
      // Connect to Neon over WebSockets (port 443) with automatic public DNS fallback
      // so both Vercel and local ISP/Wi-Fi networks resolve *.aws.neon.tech reliably.
      neonConfig.webSocketConstructor = getResilientNeonWebSocket() as typeof WebSocket;
      const adapter = new PrismaNeon(
        {
          connectionString: dbUrl,
          connectionTimeoutMillis: 20000,
          max: 5,
          idleTimeoutMillis: 10000,
        },
        {
          onPoolError: () => {
            globalForPrisma.__revcoPrisma = undefined;
          },
        }
      );
      globalForPrisma.__revcoPrisma = new PrismaClient({
        adapter,
        log: [...log],
      });
    } else {
      globalForPrisma.__revcoPrisma = new PrismaClient({
        ...(dbUrl ? { datasources: { db: { url: dbUrl } } } : {}),
        log: [...log],
      });
    }
    globalForPrisma.__revcoPrismaUrl = dbUrl;
    globalForPrisma.__revcoPrismaMode = desiredMode;
  }
  return globalForPrisma.__revcoPrisma;
}

export function isPrismaConfigured(): boolean {
  return Boolean(getDatabaseUrl());
}

async function withNeonRetry<T>(fn: (prisma: PrismaClient) => Promise<T>): Promise<T> {
  const delays = [900, 1800];
  let lastError: unknown;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    const prisma = getPrismaClient();
    try {
      return await fn(prisma);
    } catch (err) {
      lastError = err;
      const msg = sanitizeDiagnosticError(err);
      const isTransient =
        msg.includes("Can't reach database server") ||
        msg.includes("Please make sure your database server is running") ||
        msg.includes("P1001") ||
        msg.includes("P1002") ||
        msg.includes("P1008") ||
        msg.includes("P1017") ||
        msg.includes("Connection terminated") ||
        msg.includes("Server has closed the connection") ||
        msg.includes("Timed out fetching a new connection") ||
        msg.includes("Closed") ||
        msg.includes("type=error") ||
        msg.includes("ECONNRESET") ||
        msg.includes("ECONNREFUSED") ||
        msg.includes("ENOTFOUND") ||
        msg.includes("ETIMEDOUT") ||
        msg.includes("timed out");
      if (!isTransient || attempt === delays.length) {
        throw err;
      }
      const stale = globalForPrisma.__revcoPrisma;
      globalForPrisma.__revcoPrisma = undefined;
      if (stale) {
        await stale.$disconnect().catch(() => {});
      }
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }
  throw lastError;
}

async function ensureAdminBootstrapped(prisma: PrismaClient): Promise<void> {
  if (globalForPrisma.__revcoAdminBootstrapped) return;

  const envEmail = readEnv("REVCO_ADMIN_EMAIL")?.toLowerCase();
  const envPassword = readEnv("REVCO_ADMIN_PASSWORD");

  if (envEmail && envPassword) {
    const existing = await prisma.admin.findFirst({
      where: { email: { equals: envEmail, mode: "insensitive" } },
    });
    if (!existing) {
      await prisma.admin.create({
        data: {
          email: envEmail,
          full_name: "REVCO Concierge Admin",
          password_hash: hashPassword(envPassword),
          role: "super_admin",
          is_active: true,
        },
      });
    } else if (!verifyPassword(envPassword, existing.password_hash) || !existing.is_active) {
      await prisma.admin.update({
        where: { id: existing.id },
        data: {
          password_hash: hashPassword(envPassword),
          is_active: true,
        },
      });
    }
    globalForPrisma.__revcoAdminBootstrapped = true;
    return;
  }

  const count = await prisma.admin.count();
  if (count === 0) {
    await prisma.admin.create({
      data: {
        email: "admin@revco.in",
        full_name: "REVCO Concierge Admin",
        password_hash: hashPassword("RevcoAdmin#2026"),
        role: "super_admin",
        is_active: true,
      },
    });
  }

  globalForPrisma.__revcoAdminBootstrapped = true;
}

type PrismaBikeWithImages = Awaited<ReturnType<typeof fetchBikeWithImages>>;

async function fetchBikeWithImages(prisma: PrismaClient, id: string) {
  return prisma.bike.findUnique({
    where: { id },
    include: { images: { orderBy: [{ sort_order: "asc" }, { created_at: "asc" }] } },
  });
}

function mapPrismaBike(row: NonNullable<PrismaBikeWithImages>): Motorcycle {
  const images = (row.images || []).map((img) => ({
    id: img.id,
    motorcycle_id: img.bike_id,
    url: img.image_url,
    alt_text: img.alt_text,
    sort_order: img.sort_order,
    is_primary: img.is_primary,
    created_at: img.created_at.toISOString(),
  }));

  const primaryImage =
    row.primary_image ||
    images.find((i) => i.is_primary)?.url ||
    images[0]?.url ||
    "";

  return {
    id: row.id,
    slug: row.slug,
    brand: row.brand,
    model: row.model,
    year: row.manufacturing_year,
    registration_year: row.registration_year,
    engine_cc: row.engine_capacity,
    kilometres: row.kilometres_driven,
    fuel_type: row.fuel_type,
    transmission: row.transmission,
    owners: row.previous_owners,
    registration_number: row.registration_number,
    registration_state: row.registration_location,
    registration_location: row.registration_location,
    colour: row.colour,
    condition: row.condition,
    asking_price: row.asking_price,
    insurance_validity: row.insurance_validity,
    service_history: row.service_history,
    additional_specifications: row.additional_specifications,
    description: row.description,
    primary_image: primaryImage,
    inspection_status: "REVCO Verified Dossier",
    inspection_notes: row.service_history || row.additional_specifications || "",
    availability_status: row.availability_status as AvailabilityStatus,
    status: row.status as BikeStatus,
    is_published: row.status === "PUBLISHED",
    is_featured: row.is_featured,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
    images,
  };
}

function mapPrismaSubmission(row: {
  id: string;
  reference_code: string;
  customer_name: string;
  email: string;
  mobile_number: string;
  alternate_number: string;
  city: string;
  state: string;
  address: string;
  preferred_contact_method: string;
  best_time_to_contact: string;
  brand: string;
  model: string;
  manufacturing_year: number;
  registration_year: number | null;
  engine_capacity: number;
  kilometres_driven: number;
  fuel_type: string;
  transmission: string;
  previous_owners: number;
  registration_number: string;
  expected_price: number;
  insurance_validity: string;
  condition: string;
  description: string;
  status: SellEnquiryStatus;
  internal_notes: string;
  created_at: Date;
  updated_at: Date;
  images: Array<{ image_url: string }>;
}): SellerSubmission {
  return {
    id: row.id,
    reference_code: row.reference_code,
    seller_name: row.customer_name,
    phone: row.mobile_number,
    alternate_number: row.alternate_number,
    email: row.email,
    city: row.city,
    state: row.state,
    address: row.address,
    preferred_contact_method: (row.preferred_contact_method || "Phone Call") as PreferredContactMethod,
    best_time_to_contact: row.best_time_to_contact,
    brand: row.brand,
    model: row.model,
    year: row.manufacturing_year,
    registration_year: row.registration_year,
    engine_cc: row.engine_capacity,
    kilometres: row.kilometres_driven,
    fuel_type: row.fuel_type,
    transmission: row.transmission,
    owners: row.previous_owners,
    expected_price: row.expected_price,
    registration_number: row.registration_number,
    registration_details: row.registration_number || [row.city, row.state].filter(Boolean).join(", "),
    insurance_validity: row.insurance_validity,
    condition: row.condition,
    description: row.description,
    image_urls: (row.images || []).map((i) => i.image_url),
    status: row.status as SubmissionStatus,
    internal_notes: row.internal_notes,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

function resolveBikeStatus(input: { status?: BikeStatus; is_published?: boolean }): PrismaBikeStatus {
  if (input.status === "DRAFT" || input.status === "PUBLISHED" || input.status === "UNPUBLISHED") {
    return input.status;
  }
  if (input.is_published === true) return "PUBLISHED";
  if (input.is_published === false) return "UNPUBLISHED";
  return "DRAFT";
}

export const prismaRepo = {
  // ---------------- AUTH ----------------
  async verifyAdminCredentials(email: string, password: string): Promise<AdminUser | null> {
    return withNeonRetry(async (prisma) => {
      await ensureAdminBootstrapped(prisma);
      const row = await prisma.admin.findFirst({
        where: {
          email: { equals: email.trim(), mode: "insensitive" },
          is_active: true,
        },
      });
      if (!row) return null;
      if (!verifyPassword(password, row.password_hash)) return null;
      return {
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        role: row.role as "super_admin" | "admin",
      };
    });
  },

  async getAdminById(id: string): Promise<AdminUser | null> {
    return withNeonRetry(async (prisma) => {
      const row = await prisma.admin.findFirst({
        where: { id, is_active: true },
      });
      if (!row) return null;
      return {
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        role: row.role as "super_admin" | "admin",
      };
    });
  },

  // ---------------- MOTORCYCLES ----------------
  async countPublishedMotorcycles(): Promise<number> {
    return withNeonRetry((prisma) => prisma.bike.count({ where: { status: "PUBLISHED" } }));
  },

  async listMotorcycles(filters: MotorcycleFilters = {}): Promise<Motorcycle[]> {
    return withNeonRetry(async (prisma) => {
      const where: Record<string, unknown> = {};

      if (!filters.includeUnpublished) {
        where.status = "PUBLISHED";
      }
      if (filters.featuredOnly) {
        where.is_featured = true;
      }
      if (filters.brand && filters.brand !== "all") {
        where.brand = { equals: filters.brand, mode: "insensitive" };
      }
      if (typeof filters.minPrice === "number" || typeof filters.maxPrice === "number") {
        where.asking_price = {
          ...(typeof filters.minPrice === "number" ? { gte: filters.minPrice } : {}),
          ...(typeof filters.maxPrice === "number" ? { lte: filters.maxPrice } : {}),
        };
      }
      if (typeof filters.minYear === "number" || typeof filters.maxYear === "number") {
        where.manufacturing_year = {
          ...(typeof filters.minYear === "number" ? { gte: filters.minYear } : {}),
          ...(typeof filters.maxYear === "number" ? { lte: filters.maxYear } : {}),
        };
      }
      if (typeof filters.minCc === "number" || typeof filters.maxCc === "number") {
        where.engine_capacity = {
          ...(typeof filters.minCc === "number" ? { gte: filters.minCc } : {}),
          ...(typeof filters.maxCc === "number" ? { lte: filters.maxCc } : {}),
        };
      }
      if (typeof filters.maxKm === "number") {
        where.kilometres_driven = { lte: filters.maxKm };
      }
      if (filters.availability && filters.availability !== "all") {
        where.availability_status = filters.availability;
      }
      if (filters.search && filters.search.trim()) {
        const q = filters.search.trim();
        where.OR = [
          { brand: { contains: q, mode: "insensitive" } },
          { model: { contains: q, mode: "insensitive" } },
          { colour: { contains: q, mode: "insensitive" } },
          { registration_location: { contains: q, mode: "insensitive" } },
        ];
      }

      let orderBy: Record<string, "asc" | "desc"> = { created_at: "desc" };
      if (filters.sort === "price_asc") orderBy = { asking_price: "asc" };
      if (filters.sort === "price_desc") orderBy = { asking_price: "desc" };

      const rows = await prisma.bike.findMany({
        where,
        orderBy,
        include: { images: { orderBy: [{ sort_order: "asc" }, { created_at: "asc" }] } },
      });

      return rows.map(mapPrismaBike);
    });
  },

  async getMotorcycleBySlug(slug: string, includeUnpublished = false): Promise<Motorcycle | null> {
    return withNeonRetry(async (prisma) => {
      const row = await prisma.bike.findFirst({
        where: {
          OR: [{ slug }, { id: slug }],
          ...(includeUnpublished ? {} : { status: "PUBLISHED" }),
        },
        include: { images: { orderBy: [{ sort_order: "asc" }, { created_at: "asc" }] } },
      });
      return row ? mapPrismaBike(row) : null;
    });
  },

  async getMotorcycleById(id: string): Promise<Motorcycle | null> {
    return withNeonRetry(async (prisma) => {
      const row = await fetchBikeWithImages(prisma, id);
      return row ? mapPrismaBike(row) : null;
    });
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
    status?: BikeStatus;
    is_published?: boolean;
    is_featured?: boolean;
    images: Array<{ url: string; alt_text?: string; sort_order?: number; is_primary?: boolean }>;
  }): Promise<Motorcycle> {
    const prisma = getPrismaClient();
    const suffix = crypto.randomBytes(2).toString("hex");
    const slug = slugifyBike(input.year, input.brand, input.model, suffix);
    const status = resolveBikeStatus(input);
    const images = input.images || [];
    const primaryImage =
      input.primary_image ||
      images.find((i) => i.is_primary)?.url ||
      images[0]?.url ||
      "";

    const createdBike = await prisma.bike.create({
      data: {
        slug,
        brand: input.brand,
        model: input.model,
        manufacturing_year: input.year,
        registration_year: input.registration_year ?? null,
        engine_capacity: input.engine_cc,
        kilometres_driven: input.kilometres,
        fuel_type: input.fuel_type || "Petrol",
        transmission: input.transmission || "6-Speed Manual",
        previous_owners: input.owners,
        registration_location: input.registration_location || input.registration_state || "",
        registration_number: input.registration_number || "",
        colour: input.colour || "",
        asking_price: input.asking_price,
        insurance_validity: input.insurance_validity || "",
        condition: input.condition,
        service_history: input.service_history || input.inspection_notes || "",
        additional_specifications: input.additional_specifications || "",
        description: input.description,
        primary_image: primaryImage,
        status,
        availability_status: input.availability_status,
        is_featured: Boolean(input.is_featured),
      },
    });

    if (images.length > 0) {
      await prisma.bikeImage.createMany({
        data: images.map((img, idx) => ({
          bike_id: createdBike.id,
          image_url: img.url,
          alt_text: img.alt_text || `${input.year} ${input.brand} ${input.model}`,
          sort_order: img.sort_order ?? idx,
          is_primary: img.is_primary || idx === 0,
        })),
      });
    }

    const created = await fetchBikeWithImages(prisma, createdBike.id);
    if (!created) {
      throw new Error("Created motorcycle record could not be reloaded.");
    }
    return mapPrismaBike(created);
  },

  async updateMotorcycle(
    id: string,
    patch: Partial<{
      brand: string;
      model: string;
      year: number;
      registration_year: number | null;
      engine_cc: number;
      kilometres: number;
      fuel_type: string;
      transmission: string;
      owners: number;
      registration_number: string;
      registration_state: string;
      registration_location: string;
      colour: string;
      condition: string;
      asking_price: number;
      insurance_validity: string;
      service_history: string;
      additional_specifications: string;
      description: string;
      primary_image: string;
      inspection_status: string;
      inspection_notes: string;
      availability_status: AvailabilityStatus;
      status: BikeStatus;
      is_published: boolean;
      is_featured: boolean;
      images: Array<{ url: string; alt_text?: string; sort_order?: number; is_primary?: boolean }>;
    }>
  ): Promise<Motorcycle | null> {
    const prisma = getPrismaClient();
    const existing = await prisma.bike.findUnique({ where: { id } });
    if (!existing) return null;

    const data: Record<string, unknown> = {};
    if (patch.brand !== undefined) data.brand = patch.brand;
    if (patch.model !== undefined) data.model = patch.model;
    if (patch.year !== undefined) data.manufacturing_year = patch.year;
    if (patch.registration_year !== undefined) data.registration_year = patch.registration_year;
    if (patch.engine_cc !== undefined) data.engine_capacity = patch.engine_cc;
    if (patch.kilometres !== undefined) data.kilometres_driven = patch.kilometres;
    if (patch.fuel_type !== undefined) data.fuel_type = patch.fuel_type;
    if (patch.transmission !== undefined) data.transmission = patch.transmission;
    if (patch.owners !== undefined) data.previous_owners = patch.owners;
    if (patch.registration_number !== undefined) data.registration_number = patch.registration_number;
    if (patch.registration_location !== undefined || patch.registration_state !== undefined) {
      data.registration_location = patch.registration_location ?? patch.registration_state;
    }
    if (patch.colour !== undefined) data.colour = patch.colour;
    if (patch.condition !== undefined) data.condition = patch.condition;
    if (patch.asking_price !== undefined) data.asking_price = patch.asking_price;
    if (patch.insurance_validity !== undefined) data.insurance_validity = patch.insurance_validity;
    if (patch.service_history !== undefined) data.service_history = patch.service_history;
    if (patch.additional_specifications !== undefined) {
      data.additional_specifications = patch.additional_specifications;
    }
    if (patch.description !== undefined) data.description = patch.description;
    if (patch.availability_status !== undefined) data.availability_status = patch.availability_status;
    if (patch.is_featured !== undefined) data.is_featured = patch.is_featured;

    if (patch.status !== undefined || patch.is_published !== undefined) {
      data.status = resolveBikeStatus({
        status: patch.status,
        is_published: patch.is_published,
      });
    }

    if (patch.images !== undefined) {
      const primaryImg =
        patch.primary_image ||
        patch.images.find((i) => i.is_primary)?.url ||
        patch.images[0]?.url ||
        "";
      data.primary_image = primaryImg;

      await prisma.bikeImage.deleteMany({ where: { bike_id: id } });
      if (patch.images.length > 0) {
        await prisma.bikeImage.createMany({
          data: patch.images.map((img, idx) => ({
            bike_id: id,
            image_url: img.url,
            alt_text:
              img.alt_text ||
              `${patch.year ?? existing.manufacturing_year} ${patch.brand ?? existing.brand} ${patch.model ?? existing.model}`,
            sort_order: img.sort_order ?? idx,
            is_primary: img.is_primary || idx === 0,
          })),
        });
      }
    } else if (patch.primary_image !== undefined) {
      data.primary_image = patch.primary_image;
    }

    const updated = await prisma.bike.update({
      where: { id },
      data,
      include: { images: { orderBy: [{ sort_order: "asc" }, { created_at: "asc" }] } },
    });

    return mapPrismaBike(updated);
  },

  async deleteMotorcycle(id: string): Promise<boolean> {
    const prisma = getPrismaClient();
    const existing = await prisma.bike.findUnique({ where: { id } });
    if (!existing) return false;
    await prisma.bike.delete({ where: { id } });
    return true;
  },

  // ---------------- SELLER SUBMISSIONS (SELL BIKE ENQUIRIES) ----------------
  async createSellerSubmission(input: {
    seller_name: string;
    email: string;
    phone: string;
    alternate_number?: string;
    city: string;
    state?: string;
    address?: string;
    preferred_contact_method?: PreferredContactMethod;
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
    registration_number?: string;
    registration_details?: string;
    expected_price: number;
    insurance_validity?: string;
    condition: string;
    description?: string;
    image_urls?: string[];
  }): Promise<SellerSubmission> {
    const prisma = getPrismaClient();
    const reference_code = `REV-${new Date().getFullYear()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const createdRow = await prisma.sellBikeEnquiry.create({
      data: {
        reference_code,
        customer_name: input.seller_name,
        email: input.email,
        mobile_number: input.phone,
        alternate_number: input.alternate_number || "",
        city: input.city,
        state: input.state || "",
        address: input.address || "",
        preferred_contact_method: input.preferred_contact_method || "Phone Call",
        best_time_to_contact: input.best_time_to_contact || "",
        brand: input.brand,
        model: input.model,
        manufacturing_year: input.year,
        registration_year: input.registration_year ?? null,
        engine_capacity: input.engine_cc,
        kilometres_driven: input.kilometres,
        fuel_type: input.fuel_type || "Petrol",
        transmission: input.transmission || "6-Speed Manual",
        previous_owners: input.owners,
        registration_number: input.registration_number || input.registration_details || "",
        expected_price: input.expected_price,
        insurance_validity: input.insurance_validity || "",
        condition: input.condition,
        description: input.description || "",
        status: "NEW",
      },
    });

    const imageUrls = input.image_urls || [];
    if (imageUrls.length > 0) {
      await prisma.enquiryImage.createMany({
        data: imageUrls.map((url) => ({
          enquiry_id: createdRow.id,
          image_url: url,
        })),
      });
    }

    const created = await prisma.sellBikeEnquiry.findUnique({
      where: { id: createdRow.id },
      include: { images: { orderBy: { created_at: "asc" } } },
    });
    if (!created) {
      throw new Error("Created enquiry record could not be reloaded.");
    }
    return mapPrismaSubmission(created);
  },

  async listSellerSubmissions(): Promise<SellerSubmission[]> {
    return withNeonRetry(async (prisma) => {
      const rows = await prisma.sellBikeEnquiry.findMany({
        orderBy: { created_at: "desc" },
        include: { images: { orderBy: { created_at: "asc" } } },
      });
      return rows.map(mapPrismaSubmission);
    });
  },

  async updateSellerSubmission(
    id: string,
    patch: { status?: SubmissionStatus; internal_notes?: string }
  ): Promise<SellerSubmission | null> {
    const prisma = getPrismaClient();
    const existing = await prisma.sellBikeEnquiry.findUnique({ where: { id } });
    if (!existing) return null;

    const updated = await prisma.sellBikeEnquiry.update({
      where: { id },
      data: {
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.internal_notes !== undefined ? { internal_notes: patch.internal_notes } : {}),
      },
      include: { images: { orderBy: { created_at: "asc" } } },
    });
    return mapPrismaSubmission(updated);
  },

  // ---------------- CUSTOMER ENQUIRIES ----------------
  async createCustomerEnquiry(input: {
    motorcycle_id: string | null;
    motorcycle_label: string;
    customer_name: string;
    phone: string;
    email: string;
    message: string;
    source: EnquirySource;
  }): Promise<CustomerEnquiry> {
    const prisma = getPrismaClient();
    const row = await prisma.customerEnquiry.create({
      data: {
        motorcycle_id: input.motorcycle_id,
        motorcycle_label: input.motorcycle_label,
        customer_name: input.customer_name,
        phone: input.phone,
        email: input.email,
        message: input.message,
        source: input.source,
        status: "new",
      },
    });
    return {
      ...row,
      source: row.source as EnquirySource,
      status: row.status as EnquiryStatus,
      created_at: row.created_at.toISOString(),
      updated_at: row.updated_at.toISOString(),
    };
  },

  async listCustomerEnquiries(): Promise<CustomerEnquiry[]> {
    return withNeonRetry(async (prisma) => {
      const rows = await prisma.customerEnquiry.findMany({ orderBy: { created_at: "desc" } });
      return rows.map((row) => ({
        ...row,
        source: row.source as EnquirySource,
        status: row.status as EnquiryStatus,
        created_at: row.created_at.toISOString(),
        updated_at: row.updated_at.toISOString(),
      }));
    });
  },

  async updateCustomerEnquiry(
    id: string,
    patch: { status?: EnquiryStatus; internal_notes?: string }
  ): Promise<CustomerEnquiry | null> {
    const prisma = getPrismaClient();
    const existing = await prisma.customerEnquiry.findUnique({ where: { id } });
    if (!existing) return null;
    const row = await prisma.customerEnquiry.update({
      where: { id },
      data: {
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.internal_notes !== undefined ? { internal_notes: patch.internal_notes } : {}),
      },
    });
    return {
      ...row,
      source: row.source as EnquirySource,
      status: row.status as EnquiryStatus,
      created_at: row.created_at.toISOString(),
      updated_at: row.updated_at.toISOString(),
    };
  },

  // ---------------- DASHBOARD METRICS ----------------
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    return withNeonRetry(async (prisma) => {
      const [
        totalMotorcycles,
        publishedMotorcycles,
        draftMotorcycles,
        unpublishedMotorcycles,
        availableMotorcycles,
        reservedMotorcycles,
        soldMotorcycles,
        totalSellerSubmissions,
        newSellerSubmissions,
        newCustomerEnquiries,
      ] = await Promise.all([
        prisma.bike.count(),
        prisma.bike.count({ where: { status: "PUBLISHED" } }),
        prisma.bike.count({ where: { status: "DRAFT" } }),
        prisma.bike.count({ where: { status: "UNPUBLISHED" } }),
        prisma.bike.count({ where: { availability_status: "available" } }),
        prisma.bike.count({ where: { availability_status: "reserved" } }),
        prisma.bike.count({ where: { availability_status: "sold" } }),
        prisma.sellBikeEnquiry.count(),
        prisma.sellBikeEnquiry.count({ where: { status: "NEW" } }),
        prisma.customerEnquiry.count({ where: { status: "new" } }),
      ]);

      return {
        totalMotorcycles,
        publishedMotorcycles,
        draftMotorcycles,
        unpublishedMotorcycles,
        availableMotorcycles,
        reservedMotorcycles,
        soldMotorcycles,
        totalSellerSubmissions,
        newSellerSubmissions,
        newCustomerEnquiries,
      };
    });
  },
};
