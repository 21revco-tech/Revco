import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { sellerSubmissionSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const repo = getRepo();
    const submissions = await repo.listSellerSubmissions();
    return NextResponse.json({ submissions });
  } catch (err) {
    console.error("List submissions error:", err);
    return NextResponse.json({ error: "Failed to load seller submissions." }, { status: 500 });
  }
}

/**
 * Public seller consignment / sell-your-bike request endpoint.
 * STRICT BUSINESS RULE: This ONLY creates a seller_submissions record for admin review.
 * Sellers can NEVER publish a listing directly to the public inventory.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = sellerSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Please review the highlighted fields." },
        { status: 400 }
      );
    }

    const repo = getRepo();
    const submission = await repo.createSellerSubmission(parsed.data);
    return NextResponse.json(
      {
        submission,
        reference_code: submission.reference_code,
        message: "Your motorcycle valuation & acquisition request has been received by REVCO.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create submission error:", err);
    return NextResponse.json({ error: "Failed to submit motorcycle request." }, { status: 500 });
  }
}
