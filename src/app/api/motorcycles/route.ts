import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { motorcycleInputSchema } from "@/lib/validation";
import type { AvailabilityStatus, MotorcycleFilters } from "@/types/revco";

function parseNumberParam(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope");

    let includeUnpublished = false;
    if (scope === "admin") {
      const auth = await requireAdminApi();
      if (auth.errorResponse) return auth.errorResponse;
      includeUnpublished = true;
    }

    const availabilityParam = searchParams.get("availability");
    const availability =
      availabilityParam === "available" ||
      availabilityParam === "reserved" ||
      availabilityParam === "sold"
        ? (availabilityParam as AvailabilityStatus)
        : "all";

    const sortParam = searchParams.get("sort");
    const sort =
      sortParam === "price_asc" || sortParam === "price_desc" ? sortParam : "newest";

    const filters: MotorcycleFilters = {
      search: searchParams.get("search") || undefined,
      brand: searchParams.get("brand") || undefined,
      minPrice: parseNumberParam(searchParams.get("minPrice")),
      maxPrice: parseNumberParam(searchParams.get("maxPrice")),
      minYear: parseNumberParam(searchParams.get("minYear")),
      maxYear: parseNumberParam(searchParams.get("maxYear")),
      minCc: parseNumberParam(searchParams.get("minCc")),
      maxCc: parseNumberParam(searchParams.get("maxCc")),
      maxKm: parseNumberParam(searchParams.get("maxKm")),
      availability,
      sort,
      includeUnpublished,
      featuredOnly: searchParams.get("featured") === "true",
    };

    const repo = getRepo();
    const motorcycles = await repo.listMotorcycles(filters);
    return NextResponse.json({ motorcycles });
  } catch (err) {
    console.error("List motorcycles error:", err);
    return NextResponse.json({ error: "Failed to load inventory." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = motorcycleInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid motorcycle data", issues: parsed.error.errors },
        { status: 400 }
      );
    }

    const repo = getRepo();
    const motorcycle = await repo.createMotorcycle(parsed.data);
    return NextResponse.json({ motorcycle }, { status: 201 });
  } catch (err) {
    console.error("Create motorcycle error:", err);
    return NextResponse.json({ error: "Failed to publish motorcycle." }, { status: 500 });
  }
}
