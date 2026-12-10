import { isPrismaConfigured, prismaRepo } from "./prisma";
import { isSupabaseConfigured, supabaseRepo } from "./supabase";

export type DbBackend = "prisma" | "supabase" | "sqlite";

export function getDbBackend(): DbBackend {
  if (isPrismaConfigured()) return "prisma";
  if (isSupabaseConfigured()) return "supabase";
  return "sqlite";
}

export function getRepo() {
  if (isPrismaConfigured()) return prismaRepo;
  if (isSupabaseConfigured()) return supabaseRepo;
  // Lazy-load SQLite only for local fallback so serverless Node runtimes with DATABASE_URL never load node:sqlite
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { sqliteRepo } = require("./sqlite") as typeof import("./sqlite");
  return sqliteRepo;
}
