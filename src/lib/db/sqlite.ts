import crypto from "crypto";
import fs from "fs";
import path from "path";
import type {
  AdminUser,
  AvailabilityStatus,
  BikeStatus,
  CustomerEnquiry,
  DashboardMetrics,
  EnquiryStatus,
  Motorcycle,
  MotorcycleFilters,
  MotorcycleImage,
  PreferredContactMethod,
  SellerSubmission,
  SubmissionStatus,
  TestRideRequest,
  TestRideStatus,
} from "@/types/revco";
import { slugifyBike } from "@/lib/constants";
import { hashPassword, verifyPassword } from "@/lib/password";

// Use Node native built-in SQLite (zero native compilation required)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");

type SqliteDb = InstanceType<typeof DatabaseSync>;

let dbInstance: SqliteDb | null = null;

function getDb(): SqliteDb {
  if (dbInstance) return dbInstance;

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, "revco.db");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");

  initSchema(db);
  seedAdminIfNeeded(db);

  dbInstance = db;
  return db;
}

function addColumnIfMissing(db: SqliteDb, table: string, colDef: string) {
  const colName = colDef.split(/\s+/)[0];
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === colName)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${colDef};`);
  }
}

function initSchema(db: SqliteDb) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS motorcycles (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      registration_year INTEGER,
      engine_cc INTEGER NOT NULL,
      kilometres INTEGER NOT NULL,
      fuel_type TEXT NOT NULL DEFAULT 'Petrol',
      transmission TEXT NOT NULL DEFAULT '6-Speed Manual',
      owners INTEGER NOT NULL,
      registration_number TEXT NOT NULL DEFAULT '',
      registration_state TEXT NOT NULL DEFAULT '',
      registration_location TEXT NOT NULL DEFAULT '',
      colour TEXT NOT NULL DEFAULT '',
      condition TEXT NOT NULL,
      asking_price INTEGER NOT NULL,
      insurance_validity TEXT NOT NULL DEFAULT '',
      service_history TEXT NOT NULL DEFAULT '',
      additional_specifications TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      primary_image TEXT NOT NULL DEFAULT '',
      inspection_status TEXT NOT NULL DEFAULT 'Pending Admin Record',
      inspection_notes TEXT NOT NULL DEFAULT '',
      availability_status TEXT NOT NULL DEFAULT 'available',
      status TEXT NOT NULL DEFAULT 'DRAFT',
      is_published INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS motorcycle_images (
      id TEXT PRIMARY KEY,
      motorcycle_id TEXT NOT NULL REFERENCES motorcycles(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_primary INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS seller_submissions (
      id TEXT PRIMARY KEY,
      reference_code TEXT UNIQUE NOT NULL,
      seller_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      alternate_number TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      preferred_contact_method TEXT NOT NULL DEFAULT 'Phone Call',
      best_time_to_contact TEXT NOT NULL DEFAULT '',
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      registration_year INTEGER,
      engine_cc INTEGER NOT NULL,
      kilometres INTEGER NOT NULL,
      fuel_type TEXT NOT NULL DEFAULT 'Petrol',
      transmission TEXT NOT NULL DEFAULT '6-Speed Manual',
      owners INTEGER NOT NULL,
      expected_price INTEGER NOT NULL,
      registration_number TEXT NOT NULL DEFAULT '',
      registration_details TEXT NOT NULL DEFAULT '',
      insurance_validity TEXT NOT NULL DEFAULT '',
      condition TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      image_urls TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'NEW',
      internal_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_enquiries (
      id TEXT PRIMARY KEY,
      motorcycle_id TEXT REFERENCES motorcycles(id) ON DELETE SET NULL,
      motorcycle_label TEXT NOT NULL DEFAULT 'General Showroom Enquiry',
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'bike_detail',
      status TEXT NOT NULL DEFAULT 'new',
      internal_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS test_ride_requests (
      id TEXT PRIMARY KEY,
      motorcycle_id TEXT REFERENCES motorcycles(id) ON DELETE SET NULL,
      motorcycle_label TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      preferred_time TEXT NOT NULL DEFAULT '',
      riding_experience TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      internal_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      filename TEXT UNIQUE NOT NULL,
      content_type TEXT NOT NULL,
      data BLOB NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Safe migrations for any existing local SQLite file
  addColumnIfMissing(db, "motorcycles", "registration_year INTEGER");
  addColumnIfMissing(db, "motorcycles", "fuel_type TEXT NOT NULL DEFAULT 'Petrol'");
  addColumnIfMissing(db, "motorcycles", "transmission TEXT NOT NULL DEFAULT '6-Speed Manual'");
  addColumnIfMissing(db, "motorcycles", "registration_location TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "motorcycles", "insurance_validity TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "motorcycles", "service_history TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "motorcycles", "additional_specifications TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "motorcycles", "primary_image TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "motorcycles", "status TEXT NOT NULL DEFAULT 'DRAFT'");

  addColumnIfMissing(db, "seller_submissions", "alternate_number TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "seller_submissions", "city TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "seller_submissions", "state TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "seller_submissions", "address TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "seller_submissions", "preferred_contact_method TEXT NOT NULL DEFAULT 'Phone Call'");
  addColumnIfMissing(db, "seller_submissions", "best_time_to_contact TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "seller_submissions", "registration_year INTEGER");
  addColumnIfMissing(db, "seller_submissions", "fuel_type TEXT NOT NULL DEFAULT 'Petrol'");
  addColumnIfMissing(db, "seller_submissions", "transmission TEXT NOT NULL DEFAULT '6-Speed Manual'");
  addColumnIfMissing(db, "seller_submissions", "registration_number TEXT NOT NULL DEFAULT ''");
  addColumnIfMissing(db, "seller_submissions", "insurance_validity TEXT NOT NULL DEFAULT ''");
}

function seedAdminIfNeeded(db: SqliteDb) {
  const adminCount = db.prepare("SELECT COUNT(*) as c FROM admin_users").get() as { c: number };
  if (adminCount.c === 0) {
    const email = (process.env.REVCO_ADMIN_EMAIL || "admin@revco.in").toLowerCase().trim();
    const password = process.env.REVCO_ADMIN_PASSWORD || "RevcoAdmin#2026";
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO admin_users (id, email, full_name, password_hash, role, is_active, created_at)
       VALUES (?, ?, ?, ?, 'super_admin', 1, ?)`
    ).run(crypto.randomUUID(), email, "REVCO Concierge Admin", hashPassword(password), now);
  }
}

function resolveStatus(input: { status?: BikeStatus; is_published?: boolean }): {
  status: BikeStatus;
  isPublished: boolean;
} {
  if (input.status === "DRAFT" || input.status === "PUBLISHED" || input.status === "UNPUBLISHED") {
    return { status: input.status, isPublished: input.status === "PUBLISHED" };
  }
  if (input.is_published === true) return { status: "PUBLISHED", isPublished: true };
  if (input.is_published === false) return { status: "UNPUBLISHED", isPublished: false };
  return { status: "DRAFT", isPublished: false };
}

function hydrateMotorcycles(db: SqliteDb, rows: Record<string, unknown>[]): Motorcycle[] {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => String(r.id));
  const placeholders = ids.map(() => "?").join(",");
  const imgRows = db
    .prepare(
      `SELECT * FROM motorcycle_images WHERE motorcycle_id IN (${placeholders}) ORDER BY sort_order ASC, created_at ASC`
    )
    .all(...ids) as Record<string, unknown>[];

  const byBike = new Map<string, MotorcycleImage[]>();
  for (const img of imgRows) {
    const bikeId = String(img.motorcycle_id);
    const list = byBike.get(bikeId) || [];
    list.push({
      id: String(img.id),
      motorcycle_id: bikeId,
      url: String(img.url),
      alt_text: String(img.alt_text || ""),
      sort_order: Number(img.sort_order || 0),
      is_primary: Boolean(img.is_primary),
      created_at: String(img.created_at),
    });
    byBike.set(bikeId, list);
  }

  return rows.map((r) => {
    const images = byBike.get(String(r.id)) || [];
    const statusRaw = String(r.status || (r.is_published ? "PUBLISHED" : "DRAFT")).toUpperCase();
    const status: BikeStatus =
      statusRaw === "PUBLISHED" || statusRaw === "UNPUBLISHED" || statusRaw === "DRAFT"
        ? (statusRaw as BikeStatus)
        : Boolean(r.is_published)
          ? "PUBLISHED"
          : "DRAFT";
    const primaryImage =
      String(r.primary_image || "") ||
      images.find((i) => i.is_primary)?.url ||
      images[0]?.url ||
      "";
    const regLoc = String(r.registration_location || r.registration_state || "");

    return {
      id: String(r.id),
      slug: String(r.slug),
      brand: String(r.brand),
      model: String(r.model),
      year: Number(r.year),
      registration_year: r.registration_year != null ? Number(r.registration_year) : null,
      engine_cc: Number(r.engine_cc),
      kilometres: Number(r.kilometres),
      fuel_type: String(r.fuel_type || "Petrol"),
      transmission: String(r.transmission || "6-Speed Manual"),
      owners: Number(r.owners),
      registration_number: String(r.registration_number || ""),
      registration_state: regLoc,
      registration_location: regLoc,
      colour: String(r.colour || ""),
      condition: String(r.condition),
      asking_price: Number(r.asking_price),
      insurance_validity: String(r.insurance_validity || ""),
      service_history: String(r.service_history || ""),
      additional_specifications: String(r.additional_specifications || ""),
      description: String(r.description),
      primary_image: primaryImage,
      inspection_status: String(r.inspection_status || "Pending Admin Record"),
      inspection_notes: String(r.inspection_notes || ""),
      availability_status: String(r.availability_status) as AvailabilityStatus,
      status,
      is_published: status === "PUBLISHED",
      is_featured: Boolean(r.is_featured),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
      images,
    };
  });
}

function normalizeSubmissionStatus(raw: string): SubmissionStatus {
  const upper = raw.toUpperCase();
  if (
    upper === "NEW" ||
    upper === "UNDER_REVIEW" ||
    upper === "CONTACTED" ||
    upper === "ACCEPTED" ||
    upper === "REJECTED"
  ) {
    return upper as SubmissionStatus;
  }
  if (upper === "REVIEWING" || upper === "INSPECTION_SCHEDULED") return "UNDER_REVIEW";
  if (upper === "ACQUIRED") return "ACCEPTED";
  if (upper === "DECLINED") return "REJECTED";
  return "NEW";
}

export const sqliteRepo = {
  // ---------------- AUTH ----------------
  async verifyAdminCredentials(email: string, password: string): Promise<AdminUser | null> {
    const db = getDb();
    const row = db
      .prepare("SELECT * FROM admin_users WHERE lower(email) = lower(?) AND is_active = 1")
      .get(email.trim()) as Record<string, unknown> | undefined;
    if (!row) return null;
    if (!verifyPassword(password, String(row.password_hash))) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      full_name: String(row.full_name),
      role: String(row.role) as "super_admin" | "admin",
    };
  },

  async getAdminById(id: string): Promise<AdminUser | null> {
    const db = getDb();
    const row = db
      .prepare("SELECT id, email, full_name, role FROM admin_users WHERE id = ? AND is_active = 1")
      .get(id) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      full_name: String(row.full_name),
      role: String(row.role) as "super_admin" | "admin",
    };
  },

  // ---------------- MOTORCYCLES ----------------
  async countPublishedMotorcycles(): Promise<number> {
    const db = getDb();
    const row = db
      .prepare("SELECT COUNT(*) as c FROM motorcycles WHERE status = 'PUBLISHED'")
      .get() as { c: number };
    return row.c;
  },

  async listMotorcycles(filters: MotorcycleFilters = {}): Promise<Motorcycle[]> {
    const db = getDb();
    const clauses: string[] = [];
    const params: (string | number)[] = [];

    if (!filters.includeUnpublished) {
      clauses.push("status = 'PUBLISHED'");
    }
    if (filters.featuredOnly) {
      clauses.push("is_featured = 1");
    }
    if (filters.search && filters.search.trim()) {
      const q = `%${filters.search.trim().toLowerCase()}%`;
      clauses.push(
        "(lower(brand) LIKE ? OR lower(model) LIKE ? OR lower(colour) LIKE ? OR lower(registration_location) LIKE ?)"
      );
      params.push(q, q, q, q);
    }
    if (filters.brand && filters.brand !== "all") {
      clauses.push("lower(brand) = lower(?)");
      params.push(filters.brand);
    }
    if (typeof filters.minPrice === "number") {
      clauses.push("asking_price >= ?");
      params.push(filters.minPrice);
    }
    if (typeof filters.maxPrice === "number") {
      clauses.push("asking_price <= ?");
      params.push(filters.maxPrice);
    }
    if (typeof filters.minYear === "number") {
      clauses.push("year >= ?");
      params.push(filters.minYear);
    }
    if (typeof filters.maxYear === "number") {
      clauses.push("year <= ?");
      params.push(filters.maxYear);
    }
    if (typeof filters.minCc === "number") {
      clauses.push("engine_cc >= ?");
      params.push(filters.minCc);
    }
    if (typeof filters.maxCc === "number") {
      clauses.push("engine_cc <= ?");
      params.push(filters.maxCc);
    }
    if (typeof filters.maxKm === "number") {
      clauses.push("kilometres <= ?");
      params.push(filters.maxKm);
    }
    if (filters.availability && filters.availability !== "all") {
      clauses.push("availability_status = ?");
      params.push(filters.availability);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    let orderBy = "ORDER BY created_at DESC";
    if (filters.sort === "price_asc") orderBy = "ORDER BY asking_price ASC";
    if (filters.sort === "price_desc") orderBy = "ORDER BY asking_price DESC";

    const rows = db
      .prepare(`SELECT * FROM motorcycles ${where} ${orderBy}`)
      .all(...params) as Record<string, unknown>[];

    return hydrateMotorcycles(db, rows);
  },

  async getMotorcycleBySlug(slug: string, includeUnpublished = false): Promise<Motorcycle | null> {
    const db = getDb();
    const sql = includeUnpublished
      ? "SELECT * FROM motorcycles WHERE slug = ? OR id = ?"
      : "SELECT * FROM motorcycles WHERE (slug = ? OR id = ?) AND status = 'PUBLISHED'";
    const row = db.prepare(sql).get(slug, slug) as Record<string, unknown> | undefined;
    if (!row) return null;
    return hydrateMotorcycles(db, [row])[0] || null;
  },

  async getMotorcycleById(id: string): Promise<Motorcycle | null> {
    const db = getDb();
    const row = db.prepare("SELECT * FROM motorcycles WHERE id = ?").get(id) as
      | Record<string, unknown>
      | undefined;
    if (!row) return null;
    return hydrateMotorcycles(db, [row])[0] || null;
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
    const db = getDb();
    const id = crypto.randomUUID();
    const suffix = crypto.randomBytes(2).toString("hex");
    const slug = slugifyBike(input.year, input.brand, input.model, suffix);
    const now = new Date().toISOString();
    const { status, isPublished } = resolveStatus(input);
    const images = input.images || [];
    const primaryImage =
      input.primary_image ||
      images.find((i) => i.is_primary)?.url ||
      images[0]?.url ||
      "";
    const regLoc = input.registration_location || input.registration_state || "";

    db.prepare(
      `INSERT INTO motorcycles (
        id, slug, brand, model, year, registration_year, engine_cc, kilometres,
        fuel_type, transmission, owners, registration_number, registration_state,
        registration_location, colour, condition, asking_price, insurance_validity,
        service_history, additional_specifications, description, primary_image,
        inspection_status, inspection_notes, availability_status, status,
        is_published, is_featured, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      input.brand,
      input.model,
      input.year,
      input.registration_year ?? null,
      input.engine_cc,
      input.kilometres,
      input.fuel_type || "Petrol",
      input.transmission || "6-Speed Manual",
      input.owners,
      input.registration_number || "",
      regLoc,
      regLoc,
      input.colour || "",
      input.condition,
      input.asking_price,
      input.insurance_validity || "",
      input.service_history || "",
      input.additional_specifications || "",
      input.description,
      primaryImage,
      input.inspection_status || "Pending Admin Record",
      input.inspection_notes || "",
      input.availability_status,
      status,
      isPublished ? 1 : 0,
      input.is_featured ? 1 : 0,
      now,
      now
    );

    const insertImg = db.prepare(
      `INSERT INTO motorcycle_images (id, motorcycle_id, url, alt_text, sort_order, is_primary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    images.forEach((img, idx) => {
      insertImg.run(
        crypto.randomUUID(),
        id,
        img.url,
        img.alt_text || `${input.year} ${input.brand} ${input.model}`,
        img.sort_order ?? idx,
        img.is_primary || idx === 0 ? 1 : 0,
        now
      );
    });

    const created = await this.getMotorcycleById(id);
    if (!created) throw new Error("Failed to create motorcycle");
    return created;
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
    const db = getDb();
    const existing = await this.getMotorcycleById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const fields: string[] = [];
    const values: (string | number | null)[] = [];

    const mapField = (key: string, val: unknown, isBool = false) => {
      if (val !== undefined) {
        fields.push(`${key} = ?`);
        values.push(isBool ? (val ? 1 : 0) : (val as string | number | null));
      }
    };

    mapField("brand", patch.brand);
    mapField("model", patch.model);
    mapField("year", patch.year);
    mapField("registration_year", patch.registration_year);
    mapField("engine_cc", patch.engine_cc);
    mapField("kilometres", patch.kilometres);
    mapField("fuel_type", patch.fuel_type);
    mapField("transmission", patch.transmission);
    mapField("owners", patch.owners);
    mapField("registration_number", patch.registration_number);
    if (patch.registration_location !== undefined || patch.registration_state !== undefined) {
      const loc = patch.registration_location ?? patch.registration_state ?? "";
      mapField("registration_location", loc);
      mapField("registration_state", loc);
    }
    mapField("colour", patch.colour);
    mapField("condition", patch.condition);
    mapField("asking_price", patch.asking_price);
    mapField("insurance_validity", patch.insurance_validity);
    mapField("service_history", patch.service_history);
    mapField("additional_specifications", patch.additional_specifications);
    mapField("description", patch.description);
    mapField("inspection_status", patch.inspection_status);
    mapField("inspection_notes", patch.inspection_notes);
    mapField("availability_status", patch.availability_status);
    mapField("is_featured", patch.is_featured, true);

    if (patch.status !== undefined || patch.is_published !== undefined) {
      const { status, isPublished } = resolveStatus({
        status: patch.status,
        is_published: patch.is_published,
      });
      mapField("status", status);
      mapField("is_published", isPublished, true);
    }

    if (patch.images !== undefined) {
      const primaryImg =
        patch.primary_image ||
        patch.images.find((i) => i.is_primary)?.url ||
        patch.images[0]?.url ||
        "";
      mapField("primary_image", primaryImg);
    } else if (patch.primary_image !== undefined) {
      mapField("primary_image", patch.primary_image);
    }

    fields.push("updated_at = ?");
    values.push(now);
    values.push(id);

    db.prepare(`UPDATE motorcycles SET ${fields.join(", ")} WHERE id = ?`).run(...values);

    if (patch.images !== undefined) {
      db.prepare("DELETE FROM motorcycle_images WHERE motorcycle_id = ?").run(id);
      const insertImg = db.prepare(
        `INSERT INTO motorcycle_images (id, motorcycle_id, url, alt_text, sort_order, is_primary, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      patch.images.forEach((img, idx) => {
        insertImg.run(
          crypto.randomUUID(),
          id,
          img.url,
          img.alt_text ||
            `${patch.year ?? existing.year} ${patch.brand ?? existing.brand} ${patch.model ?? existing.model}`,
          img.sort_order ?? idx,
          img.is_primary || idx === 0 ? 1 : 0,
          now
        );
      });
    }

    return this.getMotorcycleById(id);
  },

  async deleteMotorcycle(id: string): Promise<boolean> {
    const db = getDb();
    const res = db.prepare("DELETE FROM motorcycles WHERE id = ?").run(id);
    return Number(res.changes) > 0;
  },

  // ---------------- SELLER SUBMISSIONS ----------------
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
    const db = getDb();
    const id = crypto.randomUUID();
    const reference_code = `REV-${new Date().getFullYear()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;
    const now = new Date().toISOString();
    const regNum = input.registration_number || input.registration_details || "";
    const regDetails = regNum || [input.city, input.state].filter(Boolean).join(", ");

    db.prepare(
      `INSERT INTO seller_submissions (
        id, reference_code, seller_name, phone, alternate_number, email, city, state, address,
        preferred_contact_method, best_time_to_contact, brand, model, year, registration_year,
        engine_cc, kilometres, fuel_type, transmission, owners, expected_price,
        registration_number, registration_details, insurance_validity, condition, description,
        image_urls, status, internal_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW', '', ?, ?)`
    ).run(
      id,
      reference_code,
      input.seller_name,
      input.phone,
      input.alternate_number || "",
      input.email,
      input.city,
      input.state || "",
      input.address || "",
      input.preferred_contact_method || "Phone Call",
      input.best_time_to_contact || "",
      input.brand,
      input.model,
      input.year,
      input.registration_year ?? null,
      input.engine_cc,
      input.kilometres,
      input.fuel_type || "Petrol",
      input.transmission || "6-Speed Manual",
      input.owners,
      input.expected_price,
      regNum,
      regDetails,
      input.insurance_validity || "",
      input.condition,
      input.description || "",
      JSON.stringify(input.image_urls || []),
      now,
      now
    );

    return {
      id,
      reference_code,
      seller_name: input.seller_name,
      phone: input.phone,
      alternate_number: input.alternate_number || "",
      email: input.email,
      city: input.city,
      state: input.state || "",
      address: input.address || "",
      preferred_contact_method: input.preferred_contact_method || "Phone Call",
      best_time_to_contact: input.best_time_to_contact || "",
      brand: input.brand,
      model: input.model,
      year: input.year,
      registration_year: input.registration_year ?? null,
      engine_cc: input.engine_cc,
      kilometres: input.kilometres,
      fuel_type: input.fuel_type || "Petrol",
      transmission: input.transmission || "6-Speed Manual",
      owners: input.owners,
      expected_price: input.expected_price,
      registration_number: regNum,
      registration_details: regDetails,
      insurance_validity: input.insurance_validity || "",
      condition: input.condition,
      description: input.description || "",
      image_urls: input.image_urls || [],
      status: "NEW",
      internal_notes: "",
      created_at: now,
      updated_at: now,
    };
  },

  async listSellerSubmissions(): Promise<SellerSubmission[]> {
    const db = getDb();
    const rows = db
      .prepare("SELECT * FROM seller_submissions ORDER BY created_at DESC")
      .all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      reference_code: String(r.reference_code),
      seller_name: String(r.seller_name),
      phone: String(r.phone),
      alternate_number: String(r.alternate_number || ""),
      email: String(r.email),
      city: String(r.city || ""),
      state: String(r.state || ""),
      address: String(r.address || ""),
      preferred_contact_method: (String(r.preferred_contact_method || "Phone Call") as PreferredContactMethod),
      best_time_to_contact: String(r.best_time_to_contact || ""),
      brand: String(r.brand),
      model: String(r.model),
      year: Number(r.year),
      registration_year: r.registration_year != null ? Number(r.registration_year) : null,
      engine_cc: Number(r.engine_cc),
      kilometres: Number(r.kilometres),
      fuel_type: String(r.fuel_type || "Petrol"),
      transmission: String(r.transmission || "6-Speed Manual"),
      owners: Number(r.owners),
      expected_price: Number(r.expected_price),
      registration_number: String(r.registration_number || r.registration_details || ""),
      registration_details: String(r.registration_details || r.registration_number || ""),
      insurance_validity: String(r.insurance_validity || ""),
      condition: String(r.condition),
      description: String(r.description || ""),
      image_urls: JSON.parse(String(r.image_urls || "[]")) as string[],
      status: normalizeSubmissionStatus(String(r.status || "NEW")),
      internal_notes: String(r.internal_notes || ""),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  },

  async updateSellerSubmission(
    id: string,
    patch: { status?: SubmissionStatus; internal_notes?: string }
  ): Promise<SellerSubmission | null> {
    const db = getDb();
    const now = new Date().toISOString();
    const fields: string[] = [];
    const values: string[] = [];
    if (patch.status !== undefined) {
      fields.push("status = ?");
      values.push(patch.status);
    }
    if (patch.internal_notes !== undefined) {
      fields.push("internal_notes = ?");
      values.push(patch.internal_notes);
    }
    fields.push("updated_at = ?");
    values.push(now, id);

    db.prepare(`UPDATE seller_submissions SET ${fields.join(", ")} WHERE id = ?`).run(...values);
    const all = await this.listSellerSubmissions();
    return all.find((s) => s.id === id) || null;
  },

  // ---------------- CUSTOMER ENQUIRIES ----------------
  async createCustomerEnquiry(input: {
    motorcycle_id: string | null;
    motorcycle_label: string;
    customer_name: string;
    phone: string;
    email: string;
    message: string;
    source: "bike_detail" | "contact_page";
  }): Promise<CustomerEnquiry> {
    const db = getDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO customer_enquiries (
        id, motorcycle_id, motorcycle_label, customer_name, phone, email,
        message, source, status, internal_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?, ?)`
    ).run(
      id,
      input.motorcycle_id,
      input.motorcycle_label,
      input.customer_name,
      input.phone,
      input.email,
      input.message,
      input.source,
      now,
      now
    );

    return {
      id,
      ...input,
      status: "new",
      internal_notes: "",
      created_at: now,
      updated_at: now,
    };
  },

  async listCustomerEnquiries(): Promise<CustomerEnquiry[]> {
    const db = getDb();
    const rows = db
      .prepare("SELECT * FROM customer_enquiries ORDER BY created_at DESC")
      .all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      motorcycle_id: r.motorcycle_id ? String(r.motorcycle_id) : null,
      motorcycle_label: String(r.motorcycle_label || "General Showroom Enquiry"),
      customer_name: String(r.customer_name),
      phone: String(r.phone),
      email: String(r.email),
      message: String(r.message),
      source: String(r.source) as "bike_detail" | "contact_page",
      status: String(r.status) as EnquiryStatus,
      internal_notes: String(r.internal_notes || ""),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  },

  async updateCustomerEnquiry(
    id: string,
    patch: { status?: EnquiryStatus; internal_notes?: string }
  ): Promise<CustomerEnquiry | null> {
    const db = getDb();
    const now = new Date().toISOString();
    const fields: string[] = [];
    const values: string[] = [];
    if (patch.status !== undefined) {
      fields.push("status = ?");
      values.push(patch.status);
    }
    if (patch.internal_notes !== undefined) {
      fields.push("internal_notes = ?");
      values.push(patch.internal_notes);
    }
    fields.push("updated_at = ?");
    values.push(now, id);

    db.prepare(`UPDATE customer_enquiries SET ${fields.join(", ")} WHERE id = ?`).run(...values);
    const all = await this.listCustomerEnquiries();
    return all.find((e) => e.id === id) || null;
  },

  // ---------------- TEST RIDE REQUESTS ----------------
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
    const db = getDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO test_ride_requests (
        id, motorcycle_id, motorcycle_label, customer_name, phone, email,
        preferred_date, preferred_time, riding_experience, notes,
        status, internal_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', ?, ?)`
    ).run(
      id,
      input.motorcycle_id,
      input.motorcycle_label,
      input.customer_name,
      input.phone,
      input.email,
      input.preferred_date,
      input.preferred_time,
      input.riding_experience,
      input.notes,
      now,
      now
    );

    return {
      id,
      ...input,
      status: "pending",
      internal_notes: "",
      created_at: now,
      updated_at: now,
    };
  },

  async listTestRideRequests(): Promise<TestRideRequest[]> {
    const db = getDb();
    const rows = db
      .prepare("SELECT * FROM test_ride_requests ORDER BY created_at DESC")
      .all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      motorcycle_id: r.motorcycle_id ? String(r.motorcycle_id) : null,
      motorcycle_label: String(r.motorcycle_label),
      customer_name: String(r.customer_name),
      phone: String(r.phone),
      email: String(r.email),
      preferred_date: String(r.preferred_date),
      preferred_time: String(r.preferred_time || ""),
      riding_experience: String(r.riding_experience || ""),
      notes: String(r.notes || ""),
      status: String(r.status) as TestRideStatus,
      internal_notes: String(r.internal_notes || ""),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  },

  async updateTestRideRequest(
    id: string,
    patch: { status?: TestRideStatus; internal_notes?: string }
  ): Promise<TestRideRequest | null> {
    const db = getDb();
    const now = new Date().toISOString();
    const fields: string[] = [];
    const values: string[] = [];
    if (patch.status !== undefined) {
      fields.push("status = ?");
      values.push(patch.status);
    }
    if (patch.internal_notes !== undefined) {
      fields.push("internal_notes = ?");
      values.push(patch.internal_notes);
    }
    fields.push("updated_at = ?");
    values.push(now, id);

    db.prepare(`UPDATE test_ride_requests SET ${fields.join(", ")} WHERE id = ?`).run(...values);
    const all = await this.listTestRideRequests();
    return all.find((t) => t.id === id) || null;
  },

  // ---------------- MEDIA ASSETS ----------------
  async saveMediaAsset(filename: string, contentType: string, data: Buffer): Promise<void> {
    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO media_assets (id, filename, content_type, data, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(filename) DO UPDATE SET content_type = excluded.content_type, data = excluded.data`
    ).run(crypto.randomUUID(), filename, contentType, data, now);
  },

  async getMediaAsset(filename: string): Promise<{ contentType: string; data: Buffer } | null> {
    const db = getDb();
    const row = db
      .prepare("SELECT content_type, data FROM media_assets WHERE filename = ?")
      .get(filename) as { content_type: string; data: Uint8Array } | undefined;
    if (!row) return null;
    return { contentType: row.content_type, data: Buffer.from(row.data) };
  },

  // ---------------- DASHBOARD METRICS ----------------
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const db = getDb();
    const totalMotorcycles = (
      db.prepare("SELECT COUNT(*) as c FROM motorcycles").get() as { c: number }
    ).c;
    const publishedMotorcycles = (
      db.prepare("SELECT COUNT(*) as c FROM motorcycles WHERE status = 'PUBLISHED'").get() as { c: number }
    ).c;
    const draftMotorcycles = (
      db.prepare("SELECT COUNT(*) as c FROM motorcycles WHERE status = 'DRAFT'").get() as { c: number }
    ).c;
    const unpublishedMotorcycles = (
      db.prepare("SELECT COUNT(*) as c FROM motorcycles WHERE status = 'UNPUBLISHED'").get() as { c: number }
    ).c;
    const availableMotorcycles = (
      db
        .prepare("SELECT COUNT(*) as c FROM motorcycles WHERE availability_status = 'available'")
        .get() as { c: number }
    ).c;
    const reservedMotorcycles = (
      db
        .prepare("SELECT COUNT(*) as c FROM motorcycles WHERE availability_status = 'reserved'")
        .get() as { c: number }
    ).c;
    const soldMotorcycles = (
      db
        .prepare("SELECT COUNT(*) as c FROM motorcycles WHERE availability_status = 'sold'")
        .get() as { c: number }
    ).c;
    const totalSellerSubmissions = (
      db.prepare("SELECT COUNT(*) as c FROM seller_submissions").get() as { c: number }
    ).c;
    const newSellerSubmissions = (
      db
        .prepare("SELECT COUNT(*) as c FROM seller_submissions WHERE upper(status) = 'NEW'")
        .get() as { c: number }
    ).c;
    const newCustomerEnquiries = (
      db
        .prepare("SELECT COUNT(*) as c FROM customer_enquiries WHERE status = 'new'")
        .get() as { c: number }
    ).c;
    const pendingTestRideRequests = (
      db
        .prepare("SELECT COUNT(*) as c FROM test_ride_requests WHERE status = 'pending'")
        .get() as { c: number }
    ).c;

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
      pendingTestRideRequests,
    };
  },
};
