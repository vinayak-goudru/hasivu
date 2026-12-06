import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, logAudit, notifyUser } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import { createRecord, DbReport, DbUser, findByField } from "@/lib/firestore-db";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { listingId, issueType, notes } = await req.json();
    if (!listingId || !issueType || !notes) {
      return NextResponse.json(
        { error: "Listing, issue type, and notes are required." },
        { status: 400 }
      );
    }

    const report = await createRecord<DbReport>("reports", {
      reporterId: user.id,
      listingId,
      issueType,
      notes: String(notes).trim(),
      resolutionStatus: "OPEN",
      createdAt: new Date().toISOString(),
    });

    const admins = await findByField<DbUser>("users", "role", "==", "ADMIN");
    await Promise.all(
      admins.map((a) =>
        notifyUser(
          a.id,
          "SAFETY_REPORT",
          `Safety Report: ${issueType}`,
          `${user.name} reported an issue on listing ${listingId}.`
        )
      )
    );

    await logAudit(user.id, "REPORT_SUBMITTED", "REPORT", report.id, issueType);
    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    return safeServerError(
      "POST /api/reports",
      err,
      "Unable to submit report right now."
    );
  }
}
