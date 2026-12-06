import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [deliveredPickups, totalAcceptedOrDone, verifiedOrgs, activeListingsCount] =
    await Promise.all([
      prisma.pickup.findMany({
        where: { status: "DELIVERED" },
        include: {
          request: {
            include: {
              listing: {
                select: { totalPortions: true, quantityKg: true },
              },
            },
          },
        },
      }),
      prisma.donationRequest.count({
        where: { status: { in: ["ACCEPTED", "COMPLETED"] } },
      }),
      prisma.organisation.count({
        where: { verificationStatus: "VERIFIED" },
      }),
      prisma.foodListing.count({
        where: {
          status: { in: ["AVAILABLE", "PARTIALLY_CLAIMED"] },
          collectBefore: { gt: new Date() },
        },
      }),
    ]);

  let portionsDelivered = 0;
  let foodSavedKg = 0;

  for (const p of deliveredPickups) {
    const portions = p.request.requestedPortions;
    portionsDelivered += portions;
    const totalP = p.request.listing.totalPortions || 1;
    const ratio = portions / totalP;
    foodSavedKg += p.request.listing.quantityKg * ratio;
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
    verifiedPartners: verifiedOrgs,
    activeListingsCount,
  });
}
