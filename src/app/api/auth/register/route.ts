import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie, hashPassword, logAudit, notifyUser, UserRole } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import {
  createRecord,
  DbOrganisation,
  DbUser,
  findByField,
  findOne,
} from "@/lib/firestore-db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      email,
      phone,
      password,
      role,
      organisationName,
      organisationType,
      address,
      areaName,
      capacityPortions,
      documentsRef,
    } = body;

    if (!name || !email || !phone || !password || !role) {
      return NextResponse.json({ error: "All required fields must be filled." }, { status: 400 });
    }

    const allowedRoles: UserRole[] = ["DONOR", "RECIPIENT", "VOLUNTEER"];
    if (!allowedRoles.includes(role)) {
      return NextResponse.json({ error: "Invalid role selected." }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await findOne<DbUser>("users", "email", normalizedEmail);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    if (role === "RECIPIENT" && (!organisationName || !address || !areaName)) {
      return NextResponse.json(
        { error: "Recipient organisations must provide organisation name, area, and address." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const passwordHash = await hashPassword(password);

    const user = await createRecord<DbUser>("users", {
      name: String(name).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      passwordHash,
      role,
      status: "ACTIVE",
      createdAt: now,
    });

    let organisation: (DbOrganisation & { id: string }) | null = null;
    if (organisationName) {
      organisation = await createRecord<DbOrganisation>("organisations", {
        userId: user.id,
        organisationName: String(organisationName).trim(),
        type: organisationType || (role === "RECIPIENT" ? "NGO" : "RESTAURANT"),
        address: String(address || "").trim(),
        areaName: String(areaName || "Bengaluru").trim(),
        capacityPortions: Number(capacityPortions) || 50,
        verificationStatus: role === "RECIPIENT" ? "PENDING" : "VERIFIED",
        documentsRef: documentsRef ? String(documentsRef).trim() : null,
        createdAt: now,
      });
    }

    await logAudit(user.id, "USER_REGISTERED", "USER", user.id, `Role: ${role}`);

    if (role === "RECIPIENT") {
      const admins = await findByField<DbUser>("users", "role", "==", "ADMIN");
      await Promise.all(
        admins.map((a) =>
          notifyUser(
            a.id,
            "VERIFICATION_PENDING",
            "New NGO Verification Required",
            `${organisationName} (${user.name}) registered and awaits document review.`
          )
        )
      );
    }

    await createSessionCookie({
      userId: user.id,
      role: user.role as UserRole,
      email: user.email,
      name: user.name,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        organisation,
      },
    });
  } catch (err) {
    return safeServerError(
      "POST /api/auth/register",
      err,
      "Unable to create your account right now. Please try again."
    );
  }
}
