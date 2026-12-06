import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, hashPassword, logAudit, UserRole } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";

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

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    if (role === "RECIPIENT" && (!organisationName || !address || !areaName)) {
      return NextResponse.json(
        { error: "Recipient organisations must provide organisation name, area, and address." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        passwordHash,
        role,
        status: "ACTIVE",
        ...(organisationName
          ? {
              organisation: {
                create: {
                  organisationName: organisationName.trim(),
                  type: organisationType || (role === "RECIPIENT" ? "NGO" : "RESTAURANT"),
                  address: (address || "").trim(),
                  areaName: (areaName || "Bengaluru").trim(),
                  capacityPortions: Number(capacityPortions) || 50,
                  verificationStatus: role === "RECIPIENT" ? "PENDING" : "VERIFIED",
                  documentsRef: documentsRef?.trim() || null,
                },
              },
            }
          : {}),
      },
      include: { organisation: true },
    });

    await logAudit(user.id, "USER_REGISTERED", "USER", user.id, `Role: ${role}`);

    if (role === "RECIPIENT") {
      const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
      if (admins.length > 0) {
        await prisma.notification.createMany({
          data: admins.map((a) => ({
            userId: a.id,
            messageType: "VERIFICATION_PENDING",
            title: "New NGO Verification Required",
            body: `${organisationName} (${user.name}) registered and awaits document review.`,
          })),
        });
      }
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
        organisation: user.organisation,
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
