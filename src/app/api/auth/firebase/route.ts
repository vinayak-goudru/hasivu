import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie, hashPassword, logAudit, notifyUser, UserRole } from "@/lib/auth";
import { verifyFirebaseIdToken } from "@/lib/firebase/server";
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

    let user = await findOne<DbUser>("users", "email", firebaseUser.email);
    let organisation: (DbOrganisation & { id: string }) | null = null;

    if (user) {
      if (user.status === "SUSPENDED") {
        return NextResponse.json(
          { error: "This account is currently unavailable. Please contact support." },
          { status: 403 }
        );
      }
      organisation = await findOne<DbOrganisation>("organisations", "userId", user.id);
    } else {
      const allowedRoles: UserRole[] = ["DONOR", "RECIPIENT", "VOLUNTEER"];
      const safeRole: UserRole = allowedRoles.includes(role) ? role : "DONOR";

      if (safeRole === "RECIPIENT" && (!organisationName || !address || !areaName)) {
        return NextResponse.json(
          { error: "Recipient organisations must provide organisation name, area, and address." },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();
      const randomHash = await hashPassword(`${firebaseUser.uid}-${Date.now()}`);
      user = await createRecord<DbUser>(
        "users",
        {
          name: (name || firebaseUser.name || "Hasuvu User").trim(),
          email: firebaseUser.email,
          phone: (phone || "Not provided").trim(),
          passwordHash: randomHash,
          role: safeRole,
          status: "ACTIVE",
          createdAt: now,
        },
        firebaseUser.uid
      );

      if (organisationName) {
        organisation = await createRecord<DbOrganisation>("organisations", {
          userId: user.id,
          organisationName: String(organisationName).trim(),
          type: organisationType || (safeRole === "RECIPIENT" ? "NGO" : "RESTAURANT"),
          address: String(address || "").trim(),
          areaName: String(areaName || "Bengaluru").trim(),
          capacityPortions: 50,
          verificationStatus: safeRole === "RECIPIENT" ? "PENDING" : "VERIFIED",
          documentsRef: documentsRef ? String(documentsRef).trim() : null,
          createdAt: now,
        });
      }

      if (safeRole === "RECIPIENT") {
        const admins = await findByField<DbUser>("users", "role", "==", "ADMIN");
        await Promise.all(
          admins.map((a) =>
            notifyUser(
              a.id,
              "VERIFICATION_PENDING",
              "New NGO Verification Required",
              `${organisationName} (${user!.name}) registered and awaits document review.`
            )
          )
        );
      }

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
        organisation,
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
