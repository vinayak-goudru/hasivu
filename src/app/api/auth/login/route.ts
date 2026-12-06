import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie, UserRole, verifyPassword } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import { DbOrganisation, DbUser, findOne } from "@/lib/firestore-db";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const user = await findOne<DbUser>("users", "email", String(email).toLowerCase().trim());

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (user.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "This account is currently unavailable. Please contact support." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(String(password), user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const organisation = await findOne<DbOrganisation>("organisations", "userId", user.id);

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
      "POST /api/auth/login",
      err,
      "Unable to sign in right now. Please try again."
    );
  }
}
