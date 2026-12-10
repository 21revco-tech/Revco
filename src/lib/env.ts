/**
 * Reads an environment variable and strips accidental leading/trailing quotes
 * or whitespace (common when pasting `.env` values into hosting dashboards like Vercel).
 */
export function readEnv(name: string): string | undefined {
  const raw = process.env[name];
  if (!raw) return undefined;
  let val = raw.trim();
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  return val.length > 0 ? val : undefined;
}

/**
 * Produces a concise, credential-free error summary safe for server logs and diagnostics.
 */
export function sanitizeDiagnosticError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || "Unknown error");
  const firstMeaningful =
    raw
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .pop() || "Unknown error";

  return firstMeaningful
    .replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, "postgresql://[redacted]")
    .replace(/cloudinary:\/\/[^\s'"]+/gi, "cloudinary://[redacted]")
    .slice(0, 220);
}
