import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { SERVICE_CATEGORIES, ServiceCategory } from "@/lib/constants";
import { getDb, getServices } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const category = String(body.category || "").trim() as ServiceCategory;
    const name = String(body.name || "").trim().slice(0, 120);
    const description = String(body.description || "").trim().slice(0, 300);
    const duration = Math.min(240, Math.max(15, Number(body.duration_minutes || 45)));
    const buffer = Math.min(60, Math.max(0, Number(body.buffer_minutes ?? 15)));
    const priceLabel = String(body.price_label || "Upon assessment").trim().slice(0, 80);

    if (!SERVICE_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: "Invalid service category." }, { status: 400 });
    }
    if (name.length < 2) {
      return NextResponse.json({ error: "Service name is required." }, { status: 400 });
    }

    const db = await getDb();
    const maxOrderRes = await db.execute("SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM services");
    const nextOrder = Number(maxOrderRes.rows[0]?.max_order ?? 0) + 1;

    await db.execute({
      sql: `
        INSERT INTO services (category, name, description, duration_minutes, buffer_minutes, price_label, is_active, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, 1, ?)
      `,
      args: [category, name, description, duration, buffer, priceLabel || "Upon assessment", nextOrder],
    });

    const services = await getServices(false, db);
    return NextResponse.json({ services }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/services error:", err);
    return NextResponse.json({ error: "Unable to create service." }, { status: 500 });
  }
}
