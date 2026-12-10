import { NextResponse } from "next/server";
import { getDbBackend, getRepo } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const backend = getDbBackend();
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());
  const hasCloudinary = Boolean(
    process.env.CLOUDINARY_URL?.trim() ||
      (process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET)
  );
  const hasAdminEnv = Boolean(
    process.env.REVCO_ADMIN_EMAIL?.trim() && process.env.REVCO_ADMIN_PASSWORD?.trim()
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
    const message = err instanceof Error ? err.message : "Database check failed";
    return NextResponse.json(
      {
        ok: false,
        backend,
        hasDatabaseUrl,
        hasCloudinary,
        hasAdminEnv,
        error: message.split("\n")[0],
      },
      { status: 500 }
    );
  }
}
