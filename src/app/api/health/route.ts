import { NextResponse } from "next/server";
import { getDbBackend, getRepo } from "@/lib/db";
import { readEnv, sanitizeDiagnosticError } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const backend = getDbBackend();
  const hasDatabaseUrl = Boolean(readEnv("DATABASE_URL"));
  const hasCloudinary = Boolean(
    readEnv("CLOUDINARY_URL") ||
      (readEnv("CLOUDINARY_CLOUD_NAME") &&
        readEnv("CLOUDINARY_API_KEY") &&
        readEnv("CLOUDINARY_API_SECRET"))
  );
  const hasAdminEnv = Boolean(
    readEnv("REVCO_ADMIN_EMAIL") && readEnv("REVCO_ADMIN_PASSWORD")
  );

  try {
    const repo = getRepo();
    const publishedCount = await repo.countPublishedMotorcycles();
    return NextResponse.json({
      ok: true,
      backend,
      hasDatabaseUrl,
      hasCloudinary,
      hasAdminEnv,
      publishedCount,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        backend,
        hasDatabaseUrl,
        hasCloudinary,
        hasAdminEnv,
        error: sanitizeDiagnosticError(err),
      },
      { status: 500 }
    );
  }
}
