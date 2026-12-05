import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { testRideSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const repo = getRepo();
    const requests = await repo.listTestRideRequests();
    return NextResponse.json({ requests });
  } catch (err) {
    console.error("List test rides error:", err);
    return NextResponse.json({ error: "Failed to load test ride requests." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = testRideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Please complete all required fields." },
        { status: 400 }
      );
    }

    const repo = getRepo();
    if (parsed.data.motorcycle_id) {
      const bike = await repo.getMotorcycleById(parsed.data.motorcycle_id);
      if (bike && bike.availability_status === "sold") {
        return NextResponse.json(
          { error: "This motorcycle has already been sold and is unavailable for test rides." },
          { status: 400 }
        );
      }
    }

    const testRide = await repo.createTestRideRequest(parsed.data);
    return NextResponse.json({ testRide }, { status: 201 });
  } catch (err) {
    console.error("Create test ride error:", err);
    return NextResponse.json({ error: "Failed to schedule test ride." }, { status: 500 });
  }
}
