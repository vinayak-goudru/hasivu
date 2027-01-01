import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, logAudit } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import { DbOrganisation, findOne, updateRecord } from "@/lib/firestore-db";

export async function PATCH(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { name, phone, organisationName, areaName, address, capacityPortions } = body;

    if (!name || !phone) {
      return NextResponse.json({ error: "Name and phone are required." }, { status: 400 });
    }

    await updateRecord("users", user.id, {
      name: String(name).trim(),
      phone: String(phone).trim(),
    });

    const org = await findOne<DbOrganisation>("organisations", "userId", user.id);
    if (org && organisationName) {
      await updateRecord("organisations", org.id, {
        organisationName: String(organisationName).trim(),
        areaName: String(areaName || org.areaName).trim(),
        address: String(address || org.address).trim(),
        capacityPortions: Number(capacityPortions) || org.capacityPortions,
      });
    }

    await logAudit(user.id, "PROFILE_UPDATED", "USER", user.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return safeServerError("PATCH /api/profile", err, "Unable to update profile right now.");
  }
}
