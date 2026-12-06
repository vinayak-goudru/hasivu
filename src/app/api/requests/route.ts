import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, logAudit, notifyUser } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
import {
  createRecord,
  DbDonationRequest,
  DbFoodListing,
  DbOrganisation,
  DbPickup,
  DbUser,
  findByField,
  getAll,
  getById,
} from "@/lib/firestore-db";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [allRequests, allListings, allUsers, allOrgs, allPickups] = await Promise.all([
      getAll<DbDonationRequest>("donation_requests"),
      getAll<DbFoodListing>("food_listings"),
      getAll<DbUser>("users"),
      getAll<DbOrganisation>("organisations"),
      getAll<DbPickup>("pickups"),
    ]);

    const listingMap = new Map(allListings.map((l) => [l.id, l]));
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const orgByUser = new Map(allOrgs.map((o) => [o.userId, o]));
    const pickupByReq = new Map(allPickups.map((p) => [p.requestId, p]));

    if (user.role === "RECIPIENT") {
      const requests = allRequests
        .filter((r) => r.recipientId === user.id)
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
        .map((r) => {
          const listing = listingMap.get(r.listingId);
          const donor = listing ? userMap.get(listing.donorId) : null;
          const p = pickupByReq.get(r.id);
          const vol = p?.volunteerId ? userMap.get(p.volunteerId) : null;

          return {
            ...r,
            listing: listing
              ? {
                  ...listing,
                  exactAddress:
                    r.status === "ACCEPTED" || r.status === "COMPLETED"
                      ? listing.exactAddress
                      : null,
                  donor: { name: donor?.name || "Food Donor", phone: donor?.phone || "" },
                }
              : null,
            pickup: p
              ? {
                  id: p.id,
                  status: p.status,
                  pickupWindow: p.pickupWindow,
                  collectedAt: p.collectedAt,
                  deliveredAt: p.deliveredAt,
                  volunteer: vol ? { name: vol.name, phone: vol.phone } : null,
                }
              : null,
          };
        });

      return NextResponse.json({ requests });
    }

    if (user.role === "DONOR") {
      const requests = allRequests
        .filter((r) => listingMap.get(r.listingId)?.donorId === user.id)
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
        .map((r) => {
          const listing = listingMap.get(r.listingId);
          const rec = userMap.get(r.recipientId);
          const recOrg = orgByUser.get(r.recipientId);
          const p = pickupByReq.get(r.id);
          const vol = p?.volunteerId ? userMap.get(p.volunteerId) : null;

          return {
            ...r,
            listing: listing
              ? {
                  id: listing.id,
                  title: listing.title,
                  remainingPortions: listing.remainingPortions,
                }
              : null,
            recipient: rec
              ? {
                  id: rec.id,
                  name: rec.name,
                  phone: rec.phone,
                  organisation: recOrg
                    ? {
                        organisationName: recOrg.organisationName,
                        verificationStatus: recOrg.verificationStatus,
                        areaName: recOrg.areaName,
                      }
                    : null,
                }
              : null,
            pickup: p
              ? {
                  id: p.id,
                  status: p.status,
                  handoverOtpCode: p.handoverOtpCode,
                  volunteer: vol ? { name: vol.name, phone: vol.phone } : null,
                }
              : null,
          };
        });

      return NextResponse.json({ requests });
    }

    return NextResponse.json({ requests: [] });
  } catch (err) {
    return safeServerError(
      "GET /api/requests",
      err,
      "Unable to load requests right now."
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (user.role !== "RECIPIENT") {
    return NextResponse.json(
      { error: "Only NGO/Recipient accounts can request food." },
      { status: 403 }
    );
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
      return NextResponse.json(
        { error: "Valid listing and portion count required." },
        { status: 400 }
      );
    }

    const listing = await getById<DbFoodListing>("food_listings", listingId);
    if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

    if (
      (listing.status !== "AVAILABLE" && listing.status !== "PARTIALLY_CLAIMED") ||
      listing.collectBefore <= new Date().toISOString()
    ) {
      return NextResponse.json({ error: "This listing is no longer available." }, { status: 400 });
    }

    if (portions > listing.remainingPortions) {
      return NextResponse.json(
        { error: `Only ${listing.remainingPortions} portions remain available.` },
        { status: 400 }
      );
    }

    const existingForListing = await findByField<DbDonationRequest>(
      "donation_requests",
      "listingId",
      "==",
      listingId
    );
    const hasPending = existingForListing.some(
      (r) => r.recipientId === user.id && r.status === "PENDING"
    );
    if (hasPending) {
      return NextResponse.json(
        { error: "You already have a pending request for this listing." },
        { status: 409 }
      );
    }

    const requestRecord = await createRecord<DbDonationRequest>("donation_requests", {
      listingId,
      recipientId: user.id,
      requestedPortions: portions,
      pickupWindow: String(pickupWindow || "Within 1 hour"),
      notes: notes ? String(notes).trim() : null,
      status: "PENDING",
      requestedAt: new Date().toISOString(),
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
    return safeServerError(
      "POST /api/requests",
      err,
      "Unable to submit request right now. Please try again."
    );
  }
}
