import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getDbBackend } from "@/lib/db";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ authenticated: false, admin: null }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    admin,
    backend: getDbBackend(),
  });
}
