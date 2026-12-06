import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateOtpCode,
  getAuthenticatedUser,
  hashOtp,
  logAudit,
  notifyUser,
} from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const { action } = await req.json(); // ACCEPT | REJECT | CANCEL

  const requestRecord = await prisma.donationRequest.findUnique({
    where: { id },
    include: { listing: true, recipient: true },
  });

  if (!requestRecord) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  if (action === "CANCEL") {
    if (requestRecord.recipientId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (requestRecord.status !== "PENDING") {
      return NextResponse.json({ error: "Only pending requests can be cancelled." }, { status: 400 });
    }
    const updated = await prisma.donationRequest.update({
      where: { id },
      data: { status: "CANCELLED", respondedAt: new Date() },
    });
    await logAudit(user.id, "REQUEST_CANCELLED", "DONATION_REQUEST", id);
    return NextResponse.json({ request: updated });
  }

  if (requestRecord.listing.donorId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only the listing donor can respond." }, { status: 403 });
  }

  if (requestRecord.status !== "PENDING") {
    return NextResponse.json({ error: "Request has already been processed." }, { status: 400 });
  }

  if (action === "REJECT") {
    const updated = await prisma.donationRequest.update({
      where: { id },
      data: { status: "REJECTED", respondedAt: new Date() },
    });
    await notifyUser(
      requestRecord.recipientId,
      "REQUEST_REJECTED",
      "Request Declined",
      `Your request for "${requestRecord.listing.title}" was declined by the donor.`
    );
    await logAudit(user.id, "REQUEST_REJECTED", "DONATION_REQUEST", id);
    return NextResponse.json({ request: updated });
  }

  if (action === "ACCEPT") {
    const otp = generateOtpCode();
    const otpHash = await hashOtp(otp);

    try {
      const result = await prisma.$transaction(async (tx) => {
        const freshListing = await tx.foodListing.findUnique({
          where: { id: requestRecord.listingId },
        });
        if (!freshListing || freshListing.remainingPortions < requestRecord.requestedPortions) {
          throw new Error("INSUFFICIENT_PORTIONS");
        }

        const newRemaining = freshListing.remainingPortions - requestRecord.requestedPortions;
        const newStatus = newRemaining === 0 ? "CLAIMED" : "PARTIALLY_CLAIMED";

        await tx.foodListing.update({
          where: { id: freshListing.id },
          data: { remainingPortions: newRemaining, status: newStatus },
        });

        const updatedReq = await tx.donationRequest.update({
          where: { id },
          data: { status: "ACCEPTED", respondedAt: new Date() },
        });

        const pickup = await tx.pickup.create({
          data: {
            requestId: id,
            pickupWindow: requestRecord.pickupWindow,
            handoverOtpHash: otpHash,
            handoverOtpCode: otp,
            status: "SCHEDULED",
          },
        });

        return { updatedReq, pickup };
      });

      await notifyUser(
        requestRecord.recipientId,
        "REQUEST_ACCEPTED",
        "Request Accepted — Pickup Scheduled",
        `Your request for ${requestRecord.requestedPortions} portions of "${requestRecord.listing.title}" is accepted! Exact pickup address is now unlocked.`
      );

      await logAudit(user.id, "REQUEST_ACCEPTED", "DONATION_REQUEST", id, `Pickup ${result.pickup.id}`);

      return NextResponse.json({ request: result.updatedReq, pickup: result.pickup });
    } catch (err) {
      if (err instanceof Error && err.message === "INSUFFICIENT_PORTIONS") {
        return NextResponse.json(
          { error: "Insufficient remaining portions on this listing." },
          { status: 409 }
        );
      }
      throw err;
    }
  }

  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}
