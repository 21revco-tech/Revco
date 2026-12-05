import { NextResponse } from "next/server";
import { getCurrentAdmin, requireAdminApi } from "@/lib/auth";
import { getRepo } from "@/lib/db";
import { motorcycleInputSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const admin = await getCurrentAdmin();
    const repo = getRepo();
    const bike = await repo.getMotorcycleBySlug(id, Boolean(admin));
    if (!bike) {
      return NextResponse.json({ error: "Motorcycle not found." }, { status: 404 });
    }
    return NextResponse.json({ motorcycle: bike });
  } catch (err) {
    console.error("Get motorcycle error:", err);
    return NextResponse.json({ error: "Failed to fetch motorcycle." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = motorcycleInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid update fields" },
        { status: 400 }
      );
    }

    const repo = getRepo();
    const updated = await repo.updateMotorcycle(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Motorcycle not found." }, { status: 404 });
    }
    return NextResponse.json({ motorcycle: updated });
  } catch (err) {
    console.error("Update motorcycle error:", err);
    return NextResponse.json({ error: "Failed to update motorcycle." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const repo = getRepo();
    const ok = await repo.deleteMotorcycle(id);
    if (!ok) {
      return NextResponse.json({ error: "Motorcycle not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("Delete motorcycle error:", err);
    return NextResponse.json({ error: "Failed to delete motorcycle." }, { status: 500 });
  }
}
