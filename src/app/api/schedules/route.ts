import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, logAudit } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import {
  createRecord,
  DbRecurringSchedule,
  findByField,
  getById,
  updateRecord,
} from "@/lib/firestore-db";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const all = await findByField<DbRecurringSchedule>(
      "recurring_schedules",
      "donorId",
      "==",
      user.id
    );
    const schedules = all
      .filter((s) => s.active)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return NextResponse.json({ schedules });
  } catch (err) {
    return safeServerError("GET /api/schedules", err, "Unable to load recurring schedules.");
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "DONOR" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only Donors can create recurring slots." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const {
      title,
      category,
      dietaryType,
      quantityKg,
      totalPortions,
      storageCondition,
      allergens,
      areaName,
      exactAddress,
      frequency,
      pickupTimeLabel,
    } = body;

    if (!title || !totalPortions || !quantityKg || !areaName || !exactAddress) {
      return NextResponse.json(
        { error: "Please fill all required schedule fields." },
        { status: 400 }
      );
    }

    const schedule = await createRecord<DbRecurringSchedule>("recurring_schedules", {
      donorId: user.id,
      title: String(title).trim(),
      category: String(category || "COOKED_MEAL"),
      dietaryType: String(dietaryType || "VEG"),
      quantityKg: Number(quantityKg),
      totalPortions: Number(totalPortions),
      storageCondition: String(storageCondition || "HOT"),
      allergens: String(allergens || "None declared").trim(),
      areaName: String(areaName).trim(),
      exactAddress: String(exactAddress).trim(),
      frequency: frequency || "DAILY",
      pickupTimeLabel: String(pickupTimeLabel || "8:30 PM").trim(),
      active: true,
      createdAt: new Date().toISOString(),
    });

    await logAudit(user.id, "SCHEDULE_CREATED", "RECURRING_SCHEDULE", schedule.id);
    return NextResponse.json({ schedule }, { status: 201 });
  } catch (err) {
    return safeServerError("POST /api/schedules", err, "Unable to save recurring schedule.");
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Schedule ID required." }, { status: 400 });

    const existing = await getById<DbRecurringSchedule>("recurring_schedules", id);
    if (!existing || (existing.donorId !== user.id && user.role !== "ADMIN")) {
      return NextResponse.json({ error: "Schedule not found." }, { status: 404 });
    }

    await updateRecord("recurring_schedules", id, { active: false });
    await logAudit(user.id, "SCHEDULE_REMOVED", "RECURRING_SCHEDULE", id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return safeServerError("DELETE /api/schedules", err, "Unable to remove schedule.");
  }
}
