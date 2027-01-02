import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, logAudit } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import { DbDonationRequest, getById, updateRecord } from "@/lib/firestore-db";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { requestId, rating, feedback } = await req.json();
    const numRating = Number(rating);

    if (!requestId || Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
      return NextResponse.json(
        { error: "Please provide a rating between 1 and 5 stars." },
        { status: 400 }
      );
    }

    const reqRecord = await getById<DbDonationRequest>("donation_requests", requestId);
    if (!reqRecord) {
      return NextResponse.json({ error: "Donation request not found." }, { status: 404 });
    }

    if (reqRecord.recipientId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await updateRecord("donation_requests", requestId, {
      rating: numRating,
      feedback: feedback ? String(feedback).trim() : null,
    });

    await logAudit(user.id, "FEEDBACK_SUBMITTED", "DONATION_REQUEST", requestId, `${numRating} stars`);
    return NextResponse.json({ ok: true, rating: numRating });
  } catch (err) {
    return safeServerError("POST /api/feedback", err, "Unable to save feedback right now.");
  }
}
