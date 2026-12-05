import { sqliteRepo } from "./sqlite";
import { isSupabaseConfigured, supabaseRepo } from "./supabase";

export function getDbBackend(): "supabase" | "sqlite" {
  return isSupabaseConfigured() ? "supabase" : "sqlite";
}

export function getRepo() {
  return isSupabaseConfigured() ? supabaseRepo : sqliteRepo;
}
