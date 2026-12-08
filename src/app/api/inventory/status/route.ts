import { NextResponse } from "next/server";
import { getRepo } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const repo = getRepo();
    const publishedCount = await repo.countPublishedMotorcycles();
    return NextResponse.json({
      publishedCount,
      hasPublishedBikes: publishedCount > 0,
    });
  } catch (err) {
    console.error("Inventory status check error:", err);
    return NextResponse.json(
      { publishedCount: 0, hasPublishedBikes: false, error: "Database check failed" },
      { status: 500 }
    );
  }
}
