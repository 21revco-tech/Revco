import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getDbBackend, getRepo } from "@/lib/db";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const repo = getRepo();
    const metrics = await repo.getDashboardMetrics();
    return NextResponse.json({
      metrics,
      backend: getDbBackend(),
      admin: auth.admin,
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    return NextResponse.json({ error: "Failed to load dashboard metrics." }, { status: 500 });
  }
}
