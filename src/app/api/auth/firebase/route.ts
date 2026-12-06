import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, hashPassword, logAudit, UserRole } from "@/lib/auth";
import { verifyFirebaseIdToken } from "@/lib/firebase/server";
import { safeServerError } from "@/lib/error-handler";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      idToken,
      name,
      phone,
      role,
      organisationName,
      organisationType,
      address,
      areaName,
      documentsRef,
    } = body;

    if (!idToken) {
      return NextResponse.json(
        { error: "Authentication could not be verified. Please try again." },
        { status: 400 }
      );
    }

    const firebaseUser = await verifyFirebaseIdToken(String(idToken));
    if (!firebaseUser) {
      return NextResponse.json(
        { error: "Authentication session expired or invalid. Please sign in again." },
        { status: 401 }
      );
    }

    let user = await prisma.user.findUnique({
      where: { email: firebaseUser.email },
      include: { organisation: true },
    });

    if (user && user.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "This account is currently unavailable. Please contact support." },
        { status: 403 }
      );
    }

    if (!user) {
      const allowedRoles: UserRole[] = ["DONOR", "RECIPIENT", "VOLUNTEER"];
      const safeRole: UserRole = allowedRoles.includes(role) ? role : "DONOR";

      if (safeRole === "RECIPIENT" && (!organisationName || !address || !areaName)) {
        return NextResponse.json(
          { error: "Recipient organisations must provide organisation name, area, and address." },
          { status: 400 }
        );
      }

      const randomHash = await hashPassword(`${firebaseUser.uid}-${Date.now()}`);
      user = await prisma.user.create({
        data: {
          name: (name || firebaseUser.name || "Hasuvu User").trim(),
          email: firebaseUser.email,
          phone: (phone || "Not provided").trim(),
          passwordHash: randomHash,
          role: safeRole,
          status: "ACTIVE",
          ...(organisationName
            ? {
                organisation: {
                  create: {
                    organisationName: String(organisationName).trim(),
                    type: organisationType || (safeRole === "RECIPIENT" ? "NGO" : "RESTAURANT"),
                    address: String(address || "").trim(),
                    areaName: String(areaName || "Bengaluru").trim(),
                    verificationStatus: safeRole === "RECIPIENT" ? "PENDING" : "VERIFIED",
                    documentsRef: documentsRef ? String(documentsRef).trim() : null,
                  },
                },
              }
            : {}),
        },
        include: { organisation: true },
      });

      await logAudit(user.id, "FIREBASE_USER_REGISTERED", "USER", user.id, `Role: ${safeRole}`);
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
      "POST /api/auth/firebase",
      err,
      "Unable to complete sign-in right now. Please try again."
    );
  }
}
