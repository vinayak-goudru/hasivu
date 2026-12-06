import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, logAudit, notifyUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const exportType = searchParams.get("export");

  if (exportType === "csv" || exportType === "html") {
    const pickups = await prisma.pickup.findMany({
      include: {
        request: {
          include: {
            listing: { select: { title: true, category: true, quantityKg: true, totalPortions: true, areaName: true } },
            recipient: { select: { name: true } },
          },
        },
        volunteer: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    if (exportType === "html") {
      const htmlRows = pickups
        .map(
          (p) => `<tr>
            <td>${p.request.listing.title}</td>
            <td>${p.request.listing.category}</td>
            <td>${p.request.listing.areaName}</td>
            <td>${p.request.requestedPortions}</td>
            <td>${p.status}</td>
            <td>${p.request.recipient.name}</td>
            <td>${p.volunteer?.name || "Unassigned"}</td>
            <td>${p.deliveredAt ? p.deliveredAt.toLocaleString() : "—"}</td>
          </tr>`
        )
        .join("");

      const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>AnnaDaana Impact Report</title>
<style>body{font-family:system-ui,sans-serif;padding:24px;color:#0f172a}h1{color:#065f46}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}</style>
</head>
<body>
<h1>AnnaDaana — Printable Impact Report</h1>
<p>Generated: ${new Date().toLocaleString()}</p>
<table><thead><tr><th>Food</th><th>Category</th><th>Area</th><th>Portions</th><th>Status</th><th>Recipient</th><th>Volunteer</th><th>Delivered At</th></tr></thead><tbody>${htmlRows}</tbody></table>
</body></html>`;

      return new NextResponse(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
      });
    }

    const header = "PickupID,FoodTitle,Category,Area,Portions,Status,Recipient,Volunteer,DeliveredAt\n";
    const rows = pickups
      .map((p) =>
        [
          p.id,
          `"${p.request.listing.title.replace(/"/g, '""')}"`,
          p.request.listing.category,
          `"${p.request.listing.areaName.replace(/"/g, '""')}"`,
          p.request.requestedPortions,
          p.status,
          `"${p.request.recipient.name.replace(/"/g, '""')}"`,
          `"${(p.volunteer?.name || "Unassigned").replace(/"/g, '""')}"`,
          p.deliveredAt ? p.deliveredAt.toISOString() : "",
        ].join(",")
      )
      .join("\n");

    return new NextResponse(header + rows, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="annadaana-impact-report.csv"',
      },
    });
  }

  const [organisations, users, reports, listings, auditLogs] = await Promise.all([
    prisma.organisation.findMany({
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true, email: true, phone: true, role: true, status: true } } },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, phone: true, role: true, status: true, createdAt: true },
    }),
    prisma.report.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        reporter: { select: { name: true, email: true } },
        listing: { select: { id: true, title: true, status: true } },
      },
    }),
    prisma.foodListing.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { donor: { select: { name: true } } },
    }),
    prisma.auditLog.findMany({
      orderBy: { timestamp: "desc" },
      take: 40,
      include: { actor: { select: { name: true, role: true } } },
    }),
  ]);

  return NextResponse.json({ organisations, users, reports, listings, auditLogs });
}

export async function PATCH(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { type, targetId, status } = await req.json();

  if (type === "ORGANISATION") {
    const org = await prisma.organisation.update({
      where: { id: targetId },
      data: {
        verificationStatus: status,
        verifiedBy: user.id,
        verifiedAt: new Date(),
      },
    });
    await notifyUser(
      org.userId,
      "ORG_VERIFICATION",
      `Organisation ${status}`,
      `Your organisation "${org.organisationName}" verification status is now ${status}.`
    );
    await logAudit(user.id, `ORG_${status}`, "ORGANISATION", targetId);
    return NextResponse.json({ organisation: org });
  }

  if (type === "USER_STATUS") {
    if (targetId === user.id) {
      return NextResponse.json({ error: "Cannot suspend your own admin account." }, { status: 400 });
    }
    const updatedUser = await prisma.user.update({
      where: { id: targetId },
      data: { status },
      select: { id: true, status: true },
    });
    await logAudit(user.id, `USER_${status}`, "USER", targetId);
    return NextResponse.json({ user: updatedUser });
  }

  if (type === "REPORT") {
    const report = await prisma.report.update({
      where: { id: targetId },
      data: { resolutionStatus: status, resolvedBy: user.id },
    });
    await logAudit(user.id, `REPORT_${status}`, "REPORT", targetId);
    return NextResponse.json({ report });
  }

  return NextResponse.json({ error: "Invalid admin action." }, { status: 400 });
}
