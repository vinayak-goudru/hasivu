import { NextResponse } from "next/server";
import {
  DbDonationRequest,
  DbFoodListing,
  DbOrganisation,
  DbPickup,
  getAll,
} from "@/lib/firestore-db";

export async function GET() {
  try {
    const [allPickups, allRequests, allListings, allOrgs] = await Promise.all([
      getAll<DbPickup>("pickups"),
      getAll<DbDonationRequest>("donation_requests"),
      getAll<DbFoodListing>("food_listings"),
      getAll<DbOrganisation>("organisations"),
    ]);

    const reqMap = new Map(allRequests.map((r) => [r.id, r]));
    const listingMap = new Map(allListings.map((l) => [l.id, l]));

    const deliveredPickups = allPickups.filter((p) => p.status === "DELIVERED");
    const totalAcceptedOrDone = allRequests.filter(
      (r) => r.status === "ACCEPTED" || r.status === "COMPLETED"
    ).length;
    const verifiedPartners = allOrgs.filter((o) => o.verificationStatus === "VERIFIED").length;
    const nowIso = new Date().toISOString();
    const activeListingsCount = allListings.filter(
      (l) =>
        (l.status === "AVAILABLE" || l.status === "PARTIALLY_CLAIMED") &&
        l.collectBefore > nowIso
    ).length;

    let portionsDelivered = 0;
    let foodSavedKg = 0;

    for (const p of deliveredPickups) {
      const req = reqMap.get(p.requestId);
      const listing = req ? listingMap.get(req.listingId) : null;
      if (!req || !listing) continue;
      portionsDelivered += req.requestedPortions;
      const totalP = listing.totalPortions || 1;
      foodSavedKg += listing.quantityKg * (req.requestedPortions / totalP);
    }

    const successfulPickupRate =
      totalAcceptedOrDone > 0
        ? Math.round((deliveredPickups.length / totalAcceptedOrDone) * 100)
        : 100;

    return NextResponse.json({
      portionsDelivered,
      foodSavedKg: Math.round(foodSavedKg * 10) / 10,
      completedPickups: deliveredPickups.length,
      successfulPickupRate,
      verifiedPartners,
      activeListingsCount,
    });
  } catch (err) {
    console.error("[GET /api/impact]", err);
    return NextResponse.json({
      portionsDelivered: 0,
      foodSavedKg: 0,
      completedPickups: 0,
      successfulPickupRate: 100,
      verifiedPartners: 0,
      activeListingsCount: 0,
    });
  }
}
