import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, logAudit, notifyUser } from "@/lib/auth";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (user.role === "RECIPIENT") {
    const requests = await prisma.donationRequest.findMany({
      where: { recipientId: user.id },
      orderBy: { requestedAt: "desc" },
      include: {
        listing: {
          include: {
            donor: { select: { name: true, phone: true } },
          },
        },
        pickup: {
          select: {
            id: true,
            status: true,
            pickupWindow: true,
            collectedAt: true,
            deliveredAt: true,
            volunteer: { select: { name: true, phone: true } },
          },
        },
      },
    });

    const sanitized = requests.map((r) => ({
      ...r,
      listing: {
        ...r.listing,
        exactAddress:
          r.status === "ACCEPTED" || r.status === "COMPLETED" ? r.listing.exactAddress : null,
      },
    }));

    return NextResponse.json({ requests: sanitized });
  }

  if (user.role === "DONOR") {
    const requests = await prisma.donationRequest.findMany({
      where: { listing: { donorId: user.id } },
      orderBy: { requestedAt: "desc" },
      include: {
        listing: { select: { id: true, title: true, remainingPortions: true } },
        recipient: {
          select: {
            id: true,
            name: true,
            phone: true,
            organisation: { select: { organisationName: true, verificationStatus: true, areaName: true } },
          },
        },
        pickup: {
          select: {
            id: true,
            status: true,
            handoverOtpCode: true,
            volunteer: { select: { name: true, phone: true } },
          },
        },
      },
    });
    return NextResponse.json({ requests });
  }

  return NextResponse.json({ requests: [] });
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (user.role !== "RECIPIENT") {
    return NextResponse.json({ error: "Only NGO/Recipient accounts can request food." }, { status: 403 });
  }

  if (!user.organisation || user.organisation.verificationStatus !== "VERIFIED") {
    return NextResponse.json(
      { error: "Your organisation must be verified by an admin before requesting food." },
      { status: 403 }
    );
  }

  try {
    const { listingId, requestedPortions, pickupWindow, notes } = await req.json();
    const portions = Number(requestedPortions);

    if (!listingId || !portions || portions <= 0) {
      return NextResponse.json({ error: "Valid listing and portion count required." }, { status: 400 });
    }

    const listing = await prisma.foodListing.findUnique({ where: { id: listingId } });
    if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

    if (
      (listing.status !== "AVAILABLE" && listing.status !== "PARTIALLY_CLAIMED") ||
      listing.collectBefore <= new Date()
    ) {
      return NextResponse.json({ error: "This listing is no longer available." }, { status: 400 });
    }

    if (portions > listing.remainingPortions) {
      return NextResponse.json(
        { error: `Only ${listing.remainingPortions} portions remain available.` },
        { status: 400 }
      );
    }

    const existingPending = await prisma.donationRequest.findFirst({
      where: { listingId, recipientId: user.id, status: "PENDING" },
    });
    if (existingPending) {
      return NextResponse.json(
        { error: "You already have a pending request for this listing." },
        { status: 409 }
      );
    }

    const requestRecord = await prisma.donationRequest.create({
      data: {
        listingId,
        recipientId: user.id,
        requestedPortions: portions,
        pickupWindow: String(pickupWindow || "Within 1 hour"),
        notes: notes ? String(notes).trim() : null,
        status: "PENDING",
      },
    });

    await notifyUser(
      listing.donorId,
      "NEW_REQUEST",
      "New Food Donation Request",
      `${user.organisation.organisationName} requested ${portions} portions of "${listing.title}".`
    );

    await logAudit(
      user.id,
      "REQUEST_CREATED",
      "DONATION_REQUEST",
      requestRecord.id,
      `${portions} portions on ${listingId}`
    );

    return NextResponse.json({ request: requestRecord }, { status: 201 });
  } catch (err) {
    console.error("Create request error:", err);
    return NextResponse.json({ error: "Failed to submit request." }, { status: 500 });
  }
}
