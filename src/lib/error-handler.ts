import { NextResponse } from "next/server";

/**
 * Maps internal or Firebase error codes to safe, non-technical user messages.
 * Never exposes raw stack traces, database errors, or internal provider codes.
 */
export function getSafeAuthMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";

  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/user-disabled":
      return "This account is currently unavailable. Please contact support.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Invalid email or password. Please try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Please sign in instead.";
    case "auth/weak-password":
      return "Please choose a stronger password (at least 6 characters).";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/popup-closed-by-user":
      return "Sign-in was cancelled before completion.";
    case "auth/popup-blocked":
      return "Pop-up was blocked by your browser. Please allow pop-ups and try again.";
    case "auth/unauthorized-domain":
      return "This website domain is not yet authorized for sign-in.";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled yet.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email using a different sign-in method.";
    case "auth/network-request-failed":
      return "Network connection issue. Please check your internet and try again.";
    default:
      return "Unable to complete authentication right now. Please try again.";
  }
}

/**
 * Logs full error details on the server and returns a generic safe JSON response to the client.
 */
export function safeServerError(
  context: string,
  error: unknown,
  userMessage = "Something went wrong. Please try again.",
  status = 500
) {
  console.error(`[${context}]`, error);
  return NextResponse.json({ error: userMessage }, { status });
}
