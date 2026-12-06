import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { createRemoteJWKSet, jwtVerify } from "jose";

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

function initAdminIfPossible(): boolean {
  if (getApps().length > 0) return true;
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!serviceAccount) return false;
  try {
    const parsed = JSON.parse(serviceAccount);
    initializeApp({
      credential: cert(parsed),
    });
    return true;
  } catch {
    return false;
  }
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name?: string;
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseUser | null> {
  try {
    if (initAdminIfPossible()) {
      const decoded = await getAuth().verifyIdToken(idToken);
      if (!decoded.email) return null;
      return {
        uid: decoded.uid,
        email: decoded.email.toLowerCase(),
        name: decoded.name,
      };
    }

    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!projectId) return null;

    const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });

    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    const uid = typeof payload.sub === "string" ? payload.sub : "";
    if (!email || !uid) return null;

    return {
      uid,
      email,
      name: typeof payload.name === "string" ? payload.name : undefined,
    };
  } catch (err) {
    console.error("[Firebase Token Verification Error]", err);
    return null;
  }
}
