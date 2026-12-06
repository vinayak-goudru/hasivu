import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, logAudit, notifyUser } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import {
  DbAuditLog,
  DbDonationRequest,
  DbFoodListing,
  DbOrganisation,
  DbPickup,
  DbReport,
  DbUser,
  getAll,
  getById,
  updateRecord,
} from "@/lib/firestore-db";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const exportType = searchParams.get("export");

    const [allOrgs, allUsers, allReports, allListings, allAuditLogs, allRequests, allPickups] =
      await Promise.all([
        getAll<DbOrganisation>("organisations"),
        getAll<DbUser>("users"),
        getAll<DbReport>("reports"),
        getAll<DbFoodListing>("food_listings"),
        getAll<DbAuditLog>("audit_logs"),
        exportType ? getAll<DbDonationRequest>("donation_requests") : Promise.resolve([]),
        exportType ? getAll<DbPickup>("pickups") : Promise.resolve([]),
      ]);

    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const listingMap = new Map(allListings.map((l) => [l.id, l]));
    const reqMap = new Map(allRequests.map((r) => [r.id, r]));

    if (exportType === "csv" || exportType === "html") {
      const sortedPickups = [...allPickups].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );

      if (exportType === "html") {
        const htmlRows = sortedPickups
          .map((p) => {
            const reqRecord = reqMap.get(p.requestId);
            const listing = reqRecord ? listingMap.get(reqRecord.listingId) : null;
            const recipient = reqRecord ? userMap.get(reqRecord.recipientId) : null;
            const volunteer = p.volunteerId ? userMap.get(p.volunteerId) : null;

            return `<tr>
              <td>${listing?.title || "—"}</td>
              <td>${listing?.category || "—"}</td>
              <td>${listing?.areaName || "—"}</td>
              <td>${reqRecord?.requestedPortions || 0}</td>
              <td>${p.status}</td>
              <td>${recipient?.name || "—"}</td>
              <td>${volunteer?.name || "Unassigned"}</td>
              <td>${p.deliveredAt ? new Date(p.deliveredAt).toLocaleString() : "—"}</td>
            </tr>`;
          })
          .join("");

        const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Hasuvu Impact Report</title>
<style>body{font-family:system-ui,sans-serif;padding:24px;color:#0f172a}h1{color:#065f46}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}</style>
</head>
<body>
<h1>Hasuvu — Printable Impact Report</h1>
<p>Generated: ${new Date().toLocaleString()}</p>
<table><thead><tr><th>Food</th><th>Category</th><th>Area</th><th>Portions</th><th>Status</th><th>Recipient</th><th>Volunteer</th><th>Delivered At</th></tr></thead><tbody>${htmlRows}</tbody></table>
</body></html>`;

        return new NextResponse(html, {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      }

      const header =
        "PickupID,FoodTitle,Category,Area,Portions,Status,Recipient,Volunteer,DeliveredAt\n";
      const rows = sortedPickups
        .map((p) => {
          const reqRecord = reqMap.get(p.requestId);
          const listing = reqRecord ? listingMap.get(reqRecord.listingId) : null;
          const recipient = reqRecord ? userMap.get(reqRecord.recipientId) : null;
          const volunteer = p.volunteerId ? userMap.get(p.volunteerId) : null;

          return [
            p.id,
            `"${(listing?.title || "").replace(/"/g, '""')}"`,
            listing?.category || "",
            `"${(listing?.areaName || "").replace(/"/g, '""')}"`,
            reqRecord?.requestedPortions || 0,
            p.status,
            `"${(recipient?.name || "").replace(/"/g, '""')}"`,
            `"${(volunteer?.name || "Unassigned").replace(/"/g, '""')}"`,
            p.deliveredAt || "",
          ].join(",");
        })
        .join("\n");

      return new NextResponse(header + rows, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="hasuvu-impact-report.csv"',
        },
      });
    }

    const organisations = allOrgs
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => {
        const u = userMap.get(o.userId);
        return {
          ...o,
          user: u
            ? { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, status: u.status }
            : null,
        };
      });

    const users = allUsers
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(({ id, name, email, phone, role, status, createdAt }) => ({
        id,
        name,
        email,
        phone,
        role,
        status,
        createdAt,
      }));

    const reports = allReports
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((rep) => {
        const reporter = userMap.get(rep.reporterId);
        const listing = listingMap.get(rep.listingId);
        return {
          ...rep,
          reporter: { name: reporter?.name || "User", email: reporter?.email || "" },
          listing: { id: rep.listingId, title: listing?.title || "Listing", status: listing?.status || "" },
        };
      });

    const listings = allListings
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30)
      .map((l) => ({
        ...l,
        donor: { name: userMap.get(l.donorId)?.name || "Donor" },
      }));

    const auditLogs = allAuditLogs
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 40)
      .map((a) => {
        const actor = userMap.get(a.actorId);
        return {
          ...a,
          actor: { name: actor?.name || "User", role: actor?.role || "" },
        };
      });

    return NextResponse.json({ organisations, users, reports, listings, auditLogs });
  } catch (err) {
    return safeServerError(
      "GET /api/admin",
      err,
      "Unable to load admin dashboard right now."
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const { type, targetId, status } = await req.json();

    if (type === "ORGANISATION") {
      const org = await getById<DbOrganisation>("organisations", targetId);
      if (!org) return NextResponse.json({ error: "Organisation not found." }, { status: 404 });

      const verifiedAt = new Date().toISOString();
      await updateRecord("organisations", targetId, {
        verificationStatus: status,
        verifiedBy: user.id,
        verifiedAt,
      });

      await notifyUser(
        org.userId,
        "ORG_VERIFICATION",
        `Organisation ${status}`,
        `Your organisation "${org.organisationName}" verification status is now ${status}.`
      );
      await logAudit(user.id, `ORG_${status}`, "ORGANISATION", targetId);
      return NextResponse.json({ organisation: { ...org, verificationStatus: status, verifiedAt } });
    }

    if (type === "USER_STATUS") {
      if (targetId === user.id) {
        return NextResponse.json(
          { error: "Cannot suspend your own admin account." },
          { status: 400 }
        );
      }
      await updateRecord("users", targetId, { status });
      await logAudit(user.id, `USER_${status}`, "USER", targetId);
      return NextResponse.json({ user: { id: targetId, status } });
    }

    if (type === "REPORT") {
      await updateRecord("reports", targetId, {
        resolutionStatus: status,
        resolvedBy: user.id,
      });
      await logAudit(user.id, `REPORT_${status}`, "REPORT", targetId);
      return NextResponse.json({ report: { id: targetId, resolutionStatus: status } });
    }

    return NextResponse.json({ error: "Invalid admin action." }, { status: 400 });
  } catch (err) {
    return safeServerError(
      "PATCH /api/admin",
      err,
      "Unable to update record right now."
    );
  }
}
