import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAllBlockedSlots, getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const slotId = Number(id);
    if (!Number.isInteger(slotId) || slotId <= 0) {
      return NextResponse.json({ error: "Invalid blocked slot ID." }, { status: 400 });
    }

    const db = await getDb();
    await db.execute({
      sql: "DELETE FROM blocked_slots WHERE id = ?",
      args: [slotId],
    });
    const blockedSlots = await getAllBlockedSlots(db);
    return NextResponse.json({ blockedSlots });
  } catch (err) {
    console.error("DELETE /api/admin/blocked-slots/[id] error:", err);
    return NextResponse.json(
      { error: "Unable to delete blocked slot." },
      { status: 500 }
    );
  }
}
