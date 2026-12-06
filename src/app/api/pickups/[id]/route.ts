import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, logAudit, notifyUser, verifyOtp } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import {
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
    const { action, otp, issueNotes } = await req.json();

    const pickup = await getById<DbPickup>("pickups", id);
    if (!pickup) return NextResponse.json({ error: "Pickup not found." }, { status: 404 });

    const reqRecord = await getById<DbDonationRequest>("donation_requests", pickup.requestId);
    const listing = reqRecord
      ? await getById<DbFoodListing>("food_listings", reqRecord.listingId)
      : null;

    if (!reqRecord || !listing) {
      return NextResponse.json({ error: "Related donation not found." }, { status: 404 });
    }

    if (action === "CLAIM") {
      if (user.role !== "VOLUNTEER" && user.role !== "ADMIN") {
        return NextResponse.json({ error: "Only volunteers can claim pickups." }, { status: 403 });
      }
      if (pickup.volunteerId && pickup.volunteerId !== user.id) {
        return NextResponse.json(
          { error: "Pickup already claimed by another volunteer." },
          { status: 409 }
        );
      }
      await updateRecord("pickups", id, { volunteerId: user.id });
      await notifyUser(
        listing.donorId,
        "VOLUNTEER_ASSIGNED",
        "Volunteer Assigned",
        `${user.name} claimed pickup for "${listing.title}".`
      );
      await logAudit(user.id, "PICKUP_CLAIMED", "PICKUP", id);
      return NextResponse.json({ pickup: { ...pickup, volunteerId: user.id } });
    }

    if (action === "VERIFY_OTP") {
      if (user.role !== "VOLUNTEER" && user.role !== "RECIPIENT" && user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (!otp || String(otp).trim().length < 4) {
        return NextResponse.json(
          { error: "Please enter the 6-digit handover OTP." },
          { status: 400 }
        );
      }
      const validOtp = await verifyOtp(String(otp).trim(), pickup.handoverOtpHash);
      if (!validOtp) {
        return NextResponse.json(
          { error: "Invalid handover OTP. Please check with the donor." },
          { status: 400 }
        );
      }

      const collectedAt = new Date().toISOString();
      const volunteerId = pickup.volunteerId || (user.role === "VOLUNTEER" ? user.id : null);
      await updateRecord("pickups", id, {
        status: "PICKED_UP",
        collectedAt,
        volunteerId,
      });

      await notifyUser(
        reqRecord.recipientId,
        "FOOD_PICKED_UP",
        "Food Collected — On the Way",
        `"${listing.title}" (${reqRecord.requestedPortions} portions) was collected.`
      );

      await logAudit(user.id, "PICKUP_COLLECTED", "PICKUP", id);
      return NextResponse.json({
        pickup: { ...pickup, status: "PICKED_UP", collectedAt, volunteerId },
      });
    }

    if (action === "DELIVER") {
      if (
        user.role !== "VOLUNTEER" &&
        user.id !== reqRecord.recipientId &&
        user.role !== "ADMIN"
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const deliveredAt = new Date().toISOString();
      const collectedAt = pickup.collectedAt || deliveredAt;

      await updateRecord("pickups", id, {
        status: "DELIVERED",
        deliveredAt,
        collectedAt,
      });
      await updateRecord("donation_requests", pickup.requestId, {
        status: "COMPLETED",
      });

      await notifyUser(
        listing.donorId,
        "DELIVERY_CONFIRMED",
        "Donation Delivered!",
        `${reqRecord.requestedPortions} portions of "${listing.title}" were safely delivered.`
      );

      await logAudit(user.id, "PICKUP_DELIVERED", "PICKUP", id);
      return NextResponse.json({
        pickup: { ...pickup, status: "DELIVERED", deliveredAt, collectedAt },
      });
    }

    if (action === "FAIL") {
      const notes = issueNotes ? String(issueNotes) : "Pickup failed";
      await updateRecord("pickups", id, { status: "FAILED", issueNotes: notes });
      await logAudit(user.id, "PICKUP_FAILED", "PICKUP", id, notes);
      return NextResponse.json({ pickup: { ...pickup, status: "FAILED", issueNotes: notes } });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    return safeServerError(
      "PATCH /api/pickups/[id]",
      err,
      "Unable to update pickup right now."
    );
  }
}
