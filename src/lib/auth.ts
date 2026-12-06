import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import {
  createRecord,
  DbAuditLog,
  DbNotification,
  DbOrganisation,
  DbUser,
  findOne,
  getById,
} from "./firestore-db";

export type UserRole = "DONOR" | "RECIPIENT" | "VOLUNTEER" | "ADMIN";

const SESSION_COOKIE = "annadaana_session";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || "annadaana-mvp-local-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function hashOtp(otp: string): Promise<string> {
  return bcrypt.hash(otp, 8);
}

export async function verifyOtp(otp: string, hash: string): Promise<boolean> {
  return bcrypt.compare(otp, hash);
}

export function generateOtpCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export interface SessionPayload {
  userId: string;
  role: UserRole;
  email: string;
  name: string;
}

export async function createSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return {
      userId: String(payload.userId),
      role: payload.role as UserRole,
      email: String(payload.email),
      name: String(payload.name),
    };
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser() {
  const session = await getSession();
  if (!session) return null;

  const user = await getById<DbUser>("users", session.userId);
  if (!user || user.status === "SUSPENDED") {
    return null;
  }

  const organisation = await findOne<DbOrganisation>("organisations", "userId", user.id);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    organisation,
  };
}

export async function logAudit(
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  details?: string
) {
  await createRecord<DbAuditLog>("audit_logs", {
    actorId,
    action,
    entityType,
    entityId,
    details: details ?? null,
    timestamp: new Date().toISOString(),
  });
}

export async function notifyUser(
  userId: string,
  messageType: string,
  title: string,
  body: string
) {
  await createRecord<DbNotification>("notifications", {
    userId,
    messageType,
    title,
    body,
    channel: "IN_APP",
    isRead: false,
    deliveryStatus: "SENT",
    createdAt: new Date().toISOString(),
  });
}
