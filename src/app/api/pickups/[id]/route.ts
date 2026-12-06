import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, logAudit, notifyUser, verifyOtp } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const { action, otp, issueNotes } = await req.json();

  const pickup = await prisma.pickup.findUnique({
    where: { id },
    include: {
      request: {
        include: {
          listing: true,
        },
      },
    },
  });

  if (!pickup) return NextResponse.json({ error: "Pickup not found." }, { status: 404 });

  if (action === "CLAIM") {
    if (user.role !== "VOLUNTEER" && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Only volunteers can claim pickups." }, { status: 403 });
    }
    if (pickup.volunteerId && pickup.volunteerId !== user.id) {
      return NextResponse.json({ error: "Pickup already claimed by another volunteer." }, { status: 409 });
    }
    const updated = await prisma.pickup.update({
      where: { id },
      data: { volunteerId: user.id },
    });
    await notifyUser(
      pickup.request.listing.donorId,
      "VOLUNTEER_ASSIGNED",
      "Volunteer Assigned",
      `${user.name} claimed pickup for "${pickup.request.listing.title}".`
    );
    await logAudit(user.id, "PICKUP_CLAIMED", "PICKUP", id);
    return NextResponse.json({ pickup: updated });
  }

  if (action === "VERIFY_OTP") {
    if (
      user.role !== "VOLUNTEER" &&
      user.role !== "RECIPIENT" &&
      user.role !== "ADMIN"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!otp || String(otp).trim().length < 4) {
      return NextResponse.json({ error: "Please enter the 6-digit handover OTP." }, { status: 400 });
    }
    const validOtp = await verifyOtp(String(otp).trim(), pickup.handoverOtpHash);
    if (!validOtp) {
      return NextResponse.json({ error: "Invalid handover OTP. Please check with the donor." }, { status: 400 });
    }

    const updated = await prisma.pickup.update({
      where: { id },
      data: {
        status: "PICKED_UP",
        collectedAt: new Date(),
        volunteerId: pickup.volunteerId || (user.role === "VOLUNTEER" ? user.id : null),
      },
    });

    await notifyUser(
      pickup.request.recipientId,
      "FOOD_PICKED_UP",
      "Food Collected — On the Way",
      `"${pickup.request.listing.title}" (${pickup.request.requestedPortions} portions) was collected.`
    );

    await logAudit(user.id, "PICKUP_COLLECTED", "PICKUP", id);
    return NextResponse.json({ pickup: updated });
  }

  if (action === "DELIVER") {
    if (
      user.role !== "VOLUNTEER" &&
      user.id !== pickup.request.recipientId &&
      user.role !== "ADMIN"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.pickup.update({
        where: { id },
        data: {
          status: "DELIVERED",
          deliveredAt: new Date(),
          collectedAt: pickup.collectedAt || new Date(),
        },
      });
      await tx.donationRequest.update({
        where: { id: pickup.requestId },
        data: { status: "COMPLETED" },
      });
      return p;
    });

    await notifyUser(
      pickup.request.listing.donorId,
      "DELIVERY_CONFIRMED",
      "Donation Delivered!",
      `${pickup.request.requestedPortions} portions of "${pickup.request.listing.title}" were safely delivered.`
    );

    await logAudit(user.id, "PICKUP_DELIVERED", "PICKUP", id);
    return NextResponse.json({ pickup: updated });
  }

  if (action === "FAIL") {
    const updated = await prisma.pickup.update({
      where: { id },
      data: { status: "FAILED", issueNotes: issueNotes ? String(issueNotes) : "Pickup failed" },
    });
    await logAudit(user.id, "PICKUP_FAILED", "PICKUP", id, issueNotes);
    return NextResponse.json({ pickup: updated });
  }

  return NextResponse.json({ error: "Invalid action." }, { status: 400 });
}
