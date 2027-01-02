import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  DbDonationRequest,
  DbFoodListing,
  DbOrganisation,
  DbPickup,
  DbUser,
  findOne,
  getById,
} from "@/lib/firestore-db";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const requestId = searchParams.get("requestId");
  if (!requestId) {
    return NextResponse.json({ error: "requestId is required." }, { status: 400 });
  }

  const reqRecord = await getById<DbDonationRequest>("donation_requests", requestId);
  if (!reqRecord) return NextResponse.json({ error: "Donation not found." }, { status: 404 });

  const listing = await getById<DbFoodListing>("food_listings", reqRecord.listingId);
  if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

  if (
    user.role !== "ADMIN" &&
    user.id !== listing.donorId &&
    user.id !== reqRecord.recipientId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [donor, donorOrg, recipient, recOrg, pickup] = await Promise.all([
    getById<DbUser>("users", listing.donorId),
    findOne<DbOrganisation>("organisations", "userId", listing.donorId),
    getById<DbUser>("users", reqRecord.recipientId),
    findOne<DbOrganisation>("organisations", "userId", reqRecord.recipientId),
    findOne<DbPickup>("pickups", "requestId", requestId),
  ]);

  const donorName = donorOrg?.organisationName || donor?.name || "Food Donor";
  const recipientName = recOrg?.organisationName || recipient?.name || "Verified NGO";
  const kgSaved =
    Math.round(listing.quantityKg * (reqRecord.requestedPortions / (listing.totalPortions || 1)) * 10) /
    10;
  const deliveredDate = pickup?.deliveredAt
    ? new Date(pickup.deliveredAt).toLocaleDateString()
    : new Date().toLocaleDateString();

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Hasuvu Donation Certificate</title>
  <style>
    body { font-family: Georgia, serif; background: #f8faf9; padding: 32px; color: #0f172a; }
    .cert { max-width: 780px; margin: 0 auto; background: #fff; border: 8px double #059669; padding: 48px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.08); }
    .badge { display: inline-block; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; padding: 6px 16px; border-radius: 999px; font-family: system-ui, sans-serif; font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
    h1 { font-size: 32px; color: #065f46; margin: 18px 0 8px; }
    .sub { font-family: system-ui, sans-serif; color: #475569; font-size: 14px; }
    .donor { font-size: 28px; font-weight: bold; color: #0f172a; margin: 24px 0 10px; border-bottom: 2px solid #f59e0b; display: inline-block; padding-bottom: 4px; }
    .stats { display: flex; justify-content: center; gap: 32px; margin: 28px 0; font-family: system-ui, sans-serif; }
    .stat { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 22px; }
    .stat strong { display: block; font-size: 20px; color: #059669; }
    .stat span { font-size: 12px; color: #64748b; }
    .meta { font-family: system-ui, sans-serif; font-size: 12px; color: #64748b; margin-top: 28px; }
    .print-btn { margin-top: 24px; padding: 10px 22px; background: #059669; color: #fff; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; font-family: system-ui, sans-serif; }
    @media print { .print-btn { display: none; } body { background: #fff; padding: 0; } }
  </style>
</head>
<body>
  <div class="cert">
    <span class="badge">Hasuvu • Share Food. Stop Hunger.</span>
    <h1>Certificate of Surplus Food Impact</h1>
    <p class="sub">This certificate proudly recognises the verified food donation made by</p>
    <div class="donor">${donorName}</div>
    <p class="sub">for safely redistributing <strong>${listing.title}</strong> to <strong>${recipientName}</strong>.</p>
    <div class="stats">
      <div class="stat"><strong>${reqRecord.requestedPortions}</strong><span>Portions Delivered</span></div>
      <div class="stat"><strong>${kgSaved} kg</strong><span>Food Waste Prevented</span></div>
      <div class="stat"><strong>${deliveredDate}</strong><span>Verified Handover Date</span></div>
    </div>
    <div class="meta">Verification Reference: ${requestId} • Status: ${pickup?.status || reqRecord.status}</div>
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
