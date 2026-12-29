import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { SERVICE_CATEGORIES, ServiceCategory } from "@/lib/constants";
import { getDb, getServiceById, getServices } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const serviceId = Number(id);
    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json({ error: "Invalid service ID." }, { status: 400 });
    }

    const db = await getDb();
    const existing = await getServiceById(serviceId, db);
    if (!existing) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const category =
      typeof body.category === "string" &&
      SERVICE_CATEGORIES.includes(body.category as ServiceCategory)
        ? (body.category as ServiceCategory)
        : existing.category;
    const name =
      typeof body.name === "string" && body.name.trim().length >= 2
        ? body.name.trim().slice(0, 120)
        : existing.name;
    const description =
      typeof body.description === "string"
        ? body.description.trim().slice(0, 300)
        : existing.description;
    const duration =
      body.duration_minutes !== undefined
        ? Math.min(240, Math.max(15, Number(body.duration_minutes)))
        : existing.duration_minutes;
    const buffer =
      body.buffer_minutes !== undefined
        ? Math.min(60, Math.max(0, Number(body.buffer_minutes)))
        : existing.buffer_minutes;
    const priceLabel =
      typeof body.price_label === "string"
        ? body.price_label.trim().slice(0, 80) || "Upon assessment"
        : existing.price_label;
    const isActive =
      typeof body.is_active === "boolean" ? body.is_active : existing.is_active;

    await db.execute({
      sql: `
        UPDATE services
        SET category = ?, name = ?, description = ?, duration_minutes = ?, buffer_minutes = ?, price_label = ?, is_active = ?
        WHERE id = ?
      `,
      args: [
        category,
        name,
        description,
        duration,
        buffer,
        priceLabel,
        isActive ? 1 : 0,
        serviceId,
      ],
    });

    const services = await getServices(false, db);
    return NextResponse.json({ services });
  } catch (err) {
    console.error("PATCH /api/admin/services/[id] error:", err);
    return NextResponse.json({ error: "Unable to update service." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const serviceId = Number(id);
    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json({ error: "Invalid service ID." }, { status: 400 });
    }

    const db = await getDb();
    await db.execute({
      sql: "DELETE FROM services WHERE id = ?",
      args: [serviceId],
    });

    const services = await getServices(false, db);
    return NextResponse.json({ services });
  } catch (err) {
    console.error("DELETE /api/admin/services/[id] error:", err);
    return NextResponse.json({ error: "Unable to delete service." }, { status: 500 });
  }
}
