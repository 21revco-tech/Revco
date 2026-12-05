import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { customerEnquirySchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const repo = getRepo();
    const enquiries = await repo.listCustomerEnquiries();
    return NextResponse.json({ enquiries });
  } catch (err) {
    console.error("List enquiries error:", err);
    return NextResponse.json({ error: "Failed to load enquiries." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = customerEnquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Please complete all required fields." },
        { status: 400 }
      );
    }

    const repo = getRepo();
    const enquiry = await repo.createCustomerEnquiry(parsed.data);
    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err) {
    console.error("Create enquiry error:", err);
    return NextResponse.json({ error: "Failed to send enquiry." }, { status: 500 });
  }
}
