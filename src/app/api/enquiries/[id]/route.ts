import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { sanitizeText } from "@/lib/validation";

const patchSchema = z.object({
  status: z.enum(["new", "contacted", "in_progress", "closed"]).optional(),
  internal_notes: z.string().max(3000).transform(sanitizeText).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    const repo = getRepo();
    const updated = await repo.updateCustomerEnquiry(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return NextResponse.json({ enquiry: updated });
  } catch (err) {
    console.error("Update enquiry error:", err);
    return NextResponse.json({ error: "Failed to update enquiry." }, { status: 500 });
  }
}
