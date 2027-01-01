import { NextResponse } from "next/server";
import {
  DbDonationRequest,
  DbFoodListing,
  DbOrganisation,
  DbPickup,
  DbUser,
  getAll,
} from "@/lib/firestore-db";

export async function GET() {
  try {
    const [allPickups, allRequests, allListings, allOrgs, allUsers] = await Promise.all([
      getAll<DbPickup>("pickups"),
      getAll<DbDonationRequest>("donation_requests"),
      getAll<DbFoodListing>("food_listings"),
      getAll<DbOrganisation>("organisations"),
      getAll<DbUser>("users"),
    ]);

    const reqMap = new Map(allRequests.map((r) => [r.id, r]));
    const listingMap = new Map(allListings.map((l) => [l.id, l]));
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const orgByUser = new Map(allOrgs.map((o) => [o.userId, o]));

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
    const donorTotals = new Map<string, { name: string; portions: number; kg: number }>();
    const categoryTotals = new Map<string, number>();

    for (const p of deliveredPickups) {
      const req = reqMap.get(p.requestId);
      const listing = req ? listingMap.get(req.listingId) : null;
      if (!req || !listing) continue;
      const portions = req.requestedPortions;
      const kg = listing.quantityKg * (portions / (listing.totalPortions || 1));

      portionsDelivered += portions;
      foodSavedKg += kg;

      categoryTotals.set(
        listing.category,
        (categoryTotals.get(listing.category) || 0) + portions
      );

      const donorName =
        orgByUser.get(listing.donorId)?.organisationName ||
        userMap.get(listing.donorId)?.name ||
        "Community Donor";
      const prev = donorTotals.get(listing.donorId) || { name: donorName, portions: 0, kg: 0 };
      prev.portions += portions;
      prev.kg += kg;
      donorTotals.set(listing.donorId, prev);
    }

    const successfulPickupRate =
      totalAcceptedOrDone > 0
        ? Math.round((deliveredPickups.length / totalAcceptedOrDone) * 100)
        : 100;

    const topDonors = Array.from(donorTotals.values())
      .map((d) => ({ ...d, kg: Math.round(d.kg * 10) / 10 }))
      .sort((a, b) => b.portions - a.portions)
      .slice(0, 5);

    const categoryBreakdown = Array.from(categoryTotals.entries()).map(([category, portions]) => ({
      category,
      portions,
    }));

    return NextResponse.json({
      portionsDelivered,
      foodSavedKg: Math.round(foodSavedKg * 10) / 10,
      completedPickups: deliveredPickups.length,
      successfulPickupRate,
      verifiedPartners,
      activeListingsCount,
      topDonors,
      categoryBreakdown,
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
      topDonors: [],
      categoryBreakdown: [],
    });
  }
}
