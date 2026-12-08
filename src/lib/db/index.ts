import { isPrismaConfigured, prismaRepo } from "./prisma";
import { sqliteRepo } from "./sqlite";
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
  return sqliteRepo;
}
