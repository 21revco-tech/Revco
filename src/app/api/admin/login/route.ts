import { NextResponse } from "next/server";
import { createAdminSession } from "@/lib/auth";
import { getDbBackend, getRepo } from "@/lib/db";
import { sanitizeDiagnosticError } from "@/lib/env";
import { adminLoginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    if (process.env.VERCEL && getDbBackend() === "sqlite") {
      return NextResponse.json(
        {
          error:
            "Database not configured on Vercel. Add DATABASE_URL, REVCO_ADMIN_EMAIL, REVCO_ADMIN_PASSWORD, REVCO_SESSION_SECRET, and CLOUDINARY_URL in Vercel Environment Variables and redeploy.",
        },
        { status: 500 }
      );
    }

    const body = await request.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid credentials format" },
        { status: 400 }
      );
    }

    const repo = getRepo();
    const admin = await repo.verifyAdminCredentials(parsed.data.email, parsed.data.password);

    if (!admin) {
      return NextResponse.json(
        { error: "Invalid email or password, or account not authorized." },
        { status: 401 }
      );
    }

    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto === "https" || request.url.startsWith("https://");

    await createAdminSession(admin, isHttps);

    return NextResponse.json({ admin });
  } catch (err) {
    console.error("Admin login error:", err);
    const detail = sanitizeDiagnosticError(err);
    return NextResponse.json(
      { error: `Authentication failed: ${detail}` },
      { status: 500 }
    );
  }
}
