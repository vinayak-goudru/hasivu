import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, logAudit } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { listingId, issueType, notes } = await req.json();
    if (!listingId || !issueType || !notes) {
      return NextResponse.json({ error: "Listing, issue type, and notes are required." }, { status: 400 });
    }

    const report = await prisma.report.create({
      data: {
        reporterId: user.id,
        listingId,
        issueType,
        notes: String(notes).trim(),
        resolutionStatus: "OPEN",
      },
    });

    const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          messageType: "SAFETY_REPORT",
          title: `Safety Report: ${issueType}`,
          body: `${user.name} reported an issue on listing ${listingId}.`,
        })),
      });
    }

    await logAudit(user.id, "REPORT_SUBMITTED", "REPORT", report.id, issueType);
    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    console.error("Report error:", err);
    return NextResponse.json({ error: "Failed to submit report." }, { status: 500 });
  }
}
