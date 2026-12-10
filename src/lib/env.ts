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
function extractRawErrorText(err: unknown): string {
  if (err instanceof Error) {
    const causeMsg =
      err.cause && err.cause !== err ? ` (${extractRawErrorText(err.cause)})` : "";
    return `${err.message || err.name}${causeMsg}`;
  }
  if (typeof err === "object" && err !== null) {
    const rec = err as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof rec.message === "string" && rec.message) parts.push(rec.message);
    if (rec.error) parts.push(extractRawErrorText(rec.error));
    if (rec.sourceError) parts.push(extractRawErrorText(rec.sourceError));
    if (typeof rec.code === "string" && rec.code) parts.push(`code=${rec.code}`);
    if (typeof rec.type === "string" && rec.type) parts.push(`type=${rec.type}`);
    if (typeof rec.reason === "string" && rec.reason) parts.push(`reason=${rec.reason}`);
    if (parts.length > 0) return parts.join(" | ");
    try {
      return JSON.stringify(rec);
    } catch {
      return "Unexpected error object";
    }
  }
  return String(err || "Unknown error");
}

export function sanitizeDiagnosticError(err: unknown): string {
  const raw = extractRawErrorText(err);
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
