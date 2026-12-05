import crypto from "crypto";
import fs from "fs";
import path from "path";
import type {
  AdminUser,
  AvailabilityStatus,
  CustomerEnquiry,
  DashboardMetrics,
  EnquiryStatus,
  Motorcycle,
  MotorcycleFilters,
  MotorcycleImage,
  SellerSubmission,
  SubmissionStatus,
  TestRideRequest,
  TestRideStatus,
} from "@/types/revco";
import { slugifyBike } from "@/lib/constants";
import { INITIAL_SEED_MOTORCYCLES } from "./seed-data";

// Use Node 24 native built-in SQLite (zero native compilation required)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");

type SqliteDb = InstanceType<typeof DatabaseSync>;

let dbInstance: SqliteDb | null = null;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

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
  seedIfNeeded(db);

  dbInstance = db;
  return db;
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
      engine_cc INTEGER NOT NULL,
      kilometres INTEGER NOT NULL,
      owners INTEGER NOT NULL,
      registration_number TEXT NOT NULL DEFAULT '',
      registration_state TEXT NOT NULL DEFAULT '',
      colour TEXT NOT NULL,
      condition TEXT NOT NULL,
      asking_price INTEGER NOT NULL,
      description TEXT NOT NULL,
      inspection_status TEXT NOT NULL DEFAULT 'Pending Admin Record',
      inspection_notes TEXT NOT NULL DEFAULT '',
      availability_status TEXT NOT NULL DEFAULT 'available',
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
      email TEXT NOT NULL,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      engine_cc INTEGER NOT NULL,
      kilometres INTEGER NOT NULL,
      owners INTEGER NOT NULL,
      expected_price INTEGER NOT NULL,
      registration_details TEXT NOT NULL,
      condition TEXT NOT NULL,
      description TEXT NOT NULL,
      image_urls TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'new',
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
  `);
}

function seedIfNeeded(db: SqliteDb) {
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

  const bikeCount = db.prepare("SELECT COUNT(*) as c FROM motorcycles").get() as { c: number };
  if (bikeCount.c === 0) {
    const insertBike = db.prepare(
      `INSERT INTO motorcycles (
        id, slug, brand, model, year, engine_cc, kilometres, owners,
        registration_number, registration_state, colour, condition, asking_price,
        description, inspection_status, inspection_notes, availability_status,
        is_published, is_featured, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertImg = db.prepare(
      `INSERT INTO motorcycle_images (id, motorcycle_id, url, alt_text, sort_order, is_primary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    const baseTime = Date.now();
    INITIAL_SEED_MOTORCYCLES.forEach((bike, index) => {
      const id = crypto.randomUUID();
      const ts = new Date(baseTime - index * 3600 * 1000 * 12).toISOString();
      insertBike.run(
        id,
        bike.slug,
        bike.brand,
        bike.model,
        bike.year,
        bike.engine_cc,
        bike.kilometres,
        bike.owners,
        bike.registration_number,
        bike.registration_state,
        bike.colour,
        bike.condition,
        bike.asking_price,
        bike.description,
        bike.inspection_status,
        bike.inspection_notes,
        bike.availability_status,
        bike.is_published ? 1 : 0,
        bike.is_featured ? 1 : 0,
        ts,
        ts
      );
      bike.images.forEach((img, imgIdx) => {
        insertImg.run(
          crypto.randomUUID(),
          id,
          img.url,
          img.alt_text,
          imgIdx,
          img.is_primary || imgIdx === 0 ? 1 : 0,
          ts
        );
      });
    });
  }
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

  return rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    brand: String(r.brand),
    model: String(r.model),
    year: Number(r.year),
    engine_cc: Number(r.engine_cc),
    kilometres: Number(r.kilometres),
    owners: Number(r.owners),
    registration_number: String(r.registration_number || ""),
    registration_state: String(r.registration_state || ""),
    colour: String(r.colour),
    condition: String(r.condition),
    asking_price: Number(r.asking_price),
    description: String(r.description),
    inspection_status: String(r.inspection_status || "Pending Admin Record"),
    inspection_notes: String(r.inspection_notes || ""),
    availability_status: String(r.availability_status) as AvailabilityStatus,
    is_published: Boolean(r.is_published),
    is_featured: Boolean(r.is_featured),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    images: byBike.get(String(r.id)) || [],
  }));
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
  async listMotorcycles(filters: MotorcycleFilters = {}): Promise<Motorcycle[]> {
    const db = getDb();
    const clauses: string[] = [];
    const params: (string | number)[] = [];

    if (!filters.includeUnpublished) {
      clauses.push("is_published = 1");
    }
    if (filters.featuredOnly) {
      clauses.push("is_featured = 1");
    }
    if (filters.search && filters.search.trim()) {
      const q = `%${filters.search.trim().toLowerCase()}%`;
      clauses.push("(lower(brand) LIKE ? OR lower(model) LIKE ? OR lower(colour) LIKE ?)");
      params.push(q, q, q);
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
      : "SELECT * FROM motorcycles WHERE (slug = ? OR id = ?) AND is_published = 1";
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
  }): Promise<Motorcycle> {
    const db = getDb();
    const id = crypto.randomUUID();
    const suffix = crypto.randomBytes(2).toString("hex");
    const slug = slugifyBike(input.year, input.brand, input.model, suffix);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO motorcycles (
        id, slug, brand, model, year, engine_cc, kilometres, owners,
        registration_number, registration_state, colour, condition, asking_price,
        description, inspection_status, inspection_notes, availability_status,
        is_published, is_featured, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      input.brand,
      input.model,
      input.year,
      input.engine_cc,
      input.kilometres,
      input.owners,
      input.registration_number || "",
      input.registration_state || "",
      input.colour,
      input.condition,
      input.asking_price,
      input.description,
      input.inspection_status || "Pending Admin Record",
      input.inspection_notes || "",
      input.availability_status,
      input.is_published ? 1 : 0,
      input.is_featured ? 1 : 0,
      now,
      now
    );

    const insertImg = db.prepare(
      `INSERT INTO motorcycle_images (id, motorcycle_id, url, alt_text, sort_order, is_primary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    input.images.forEach((img, idx) => {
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
    const db = getDb();
    const existing = await this.getMotorcycleById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const fields: string[] = [];
    const values: (string | number)[] = [];

    const mapField = (key: string, val: unknown, isBool = false) => {
      if (val !== undefined) {
        fields.push(`${key} = ?`);
        values.push(isBool ? (val ? 1 : 0) : (val as string | number));
      }
    };

    mapField("brand", patch.brand);
    mapField("model", patch.model);
    mapField("year", patch.year);
    mapField("engine_cc", patch.engine_cc);
    mapField("kilometres", patch.kilometres);
    mapField("owners", patch.owners);
    mapField("registration_number", patch.registration_number);
    mapField("registration_state", patch.registration_state);
    mapField("colour", patch.colour);
    mapField("condition", patch.condition);
    mapField("asking_price", patch.asking_price);
    mapField("description", patch.description);
    mapField("inspection_status", patch.inspection_status);
    mapField("inspection_notes", patch.inspection_notes);
    mapField("availability_status", patch.availability_status);
    mapField("is_published", patch.is_published, true);
    mapField("is_featured", patch.is_featured, true);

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
          img.alt_text || `${patch.year ?? existing.year} ${patch.brand ?? existing.brand} ${patch.model ?? existing.model}`,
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
    phone: string;
    email: string;
    brand: string;
    model: string;
    year: number;
    engine_cc: number;
    kilometres: number;
    owners: number;
    expected_price: number;
    registration_details: string;
    condition: string;
    description: string;
    image_urls: string[];
  }): Promise<SellerSubmission> {
    const db = getDb();
    const id = crypto.randomUUID();
    const reference_code = `REV-${new Date().getFullYear()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO seller_submissions (
        id, reference_code, seller_name, phone, email, brand, model, year,
        engine_cc, kilometres, owners, expected_price, registration_details,
        condition, description, image_urls, status, internal_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?, ?)`
    ).run(
      id,
      reference_code,
      input.seller_name,
      input.phone,
      input.email,
      input.brand,
      input.model,
      input.year,
      input.engine_cc,
      input.kilometres,
      input.owners,
      input.expected_price,
      input.registration_details,
      input.condition,
      input.description,
      JSON.stringify(input.image_urls || []),
      now,
      now
    );

    return {
      id,
      reference_code,
      ...input,
      status: "new",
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
      email: String(r.email),
      brand: String(r.brand),
      model: String(r.model),
      year: Number(r.year),
      engine_cc: Number(r.engine_cc),
      kilometres: Number(r.kilometres),
      owners: Number(r.owners),
      expected_price: Number(r.expected_price),
      registration_details: String(r.registration_details),
      condition: String(r.condition),
      description: String(r.description),
      image_urls: JSON.parse(String(r.image_urls || "[]")) as string[],
      status: String(r.status) as SubmissionStatus,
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

  // ---------------- DASHBOARD METRICS ----------------
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const db = getDb();
    const totalMotorcycles = (
      db.prepare("SELECT COUNT(*) as c FROM motorcycles").get() as { c: number }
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
      availableMotorcycles,
      reservedMotorcycles,
      soldMotorcycles,
      totalSellerSubmissions,
      newCustomerEnquiries,
      pendingTestRideRequests,
    };
  },
};
