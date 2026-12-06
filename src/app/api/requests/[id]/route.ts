import { NextRequest, NextResponse } from "next/server";
import {
  generateOtpCode,
  getAuthenticatedUser,
  hashOtp,
  logAudit,
  notifyUser,
} from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import {
  createRecord,
  DbDonationRequest,
  DbFoodListing,
  DbPickup,
  getById,
  updateRecord,
} from "@/lib/firestore-db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await context.params;
    const { action } = await req.json();

    const requestRecord = await getById<DbDonationRequest>("donation_requests", id);
    if (!requestRecord) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }

    const listing = await getById<DbFoodListing>("food_listings", requestRecord.listingId);
    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    if (action === "CANCEL") {
      if (requestRecord.recipientId !== user.id && user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (requestRecord.status !== "PENDING") {
        return NextResponse.json(
          { error: "Only pending requests can be cancelled." },
          { status: 400 }
        );
      }
      const respondedAt = new Date().toISOString();
      await updateRecord("donation_requests", id, { status: "CANCELLED", respondedAt });
      await logAudit(user.id, "REQUEST_CANCELLED", "DONATION_REQUEST", id);
      return NextResponse.json({ request: { ...requestRecord, status: "CANCELLED", respondedAt } });
    }

    if (listing.donorId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Only the listing donor can respond." }, { status: 403 });
    }

    if (requestRecord.status !== "PENDING") {
      return NextResponse.json({ error: "Request has already been processed." }, { status: 400 });
    }

    if (action === "REJECT") {
      const respondedAt = new Date().toISOString();
      await updateRecord("donation_requests", id, { status: "REJECTED", respondedAt });
      await notifyUser(
        requestRecord.recipientId,
        "REQUEST_REJECTED",
        "Request Declined",
        `Your request for "${listing.title}" was declined by the donor.`
      );
      await logAudit(user.id, "REQUEST_REJECTED", "DONATION_REQUEST", id);
      return NextResponse.json({ request: { ...requestRecord, status: "REJECTED", respondedAt } });
    }

    if (action === "ACCEPT") {
      if (listing.remainingPortions < requestRecord.requestedPortions) {
        return NextResponse.json(
          { error: "Insufficient remaining portions on this listing." },
          { status: 409 }
        );
      }

      const otp = generateOtpCode();
      const otpHash = await hashOtp(otp);
      const now = new Date().toISOString();
      const newRemaining = listing.remainingPortions - requestRecord.requestedPortions;
      const newStatus = newRemaining === 0 ? "CLAIMED" : "PARTIALLY_CLAIMED";

      await updateRecord("food_listings", listing.id, {
        remainingPortions: newRemaining,
        status: newStatus,
      });

      await updateRecord("donation_requests", id, {
        status: "ACCEPTED",
        respondedAt: now,
      });

      const pickup = await createRecord<DbPickup>("pickups", {
        requestId: id,
        volunteerId: null,
        pickupWindow: requestRecord.pickupWindow,
        handoverOtpHash: otpHash,
        handoverOtpCode: otp,
        status: "SCHEDULED",
        createdAt: now,
      });

      await notifyUser(
        requestRecord.recipientId,
        "REQUEST_ACCEPTED",
        "Request Accepted — Pickup Scheduled",
        `Your request for ${requestRecord.requestedPortions} portions of "${listing.title}" is accepted! Exact pickup address is now unlocked.`
      );

      await logAudit(user.id, "REQUEST_ACCEPTED", "DONATION_REQUEST", id, `Pickup ${pickup.id}`);

      return NextResponse.json({
        request: { ...requestRecord, status: "ACCEPTED", respondedAt: now },
        pickup,
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    return safeServerError(
      "PATCH /api/requests/[id]",
      err,
      "Unable to update request right now."
    );
  }
}
