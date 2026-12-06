import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { safeServerError } from "@/lib/error-handler";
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
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (user.role !== "VOLUNTEER" && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [allPickups, allRequests, allListings, allUsers, allOrgs] = await Promise.all([
      getAll<DbPickup>("pickups"),
      getAll<DbDonationRequest>("donation_requests"),
      getAll<DbFoodListing>("food_listings"),
      getAll<DbUser>("users"),
      getAll<DbOrganisation>("organisations"),
    ]);

    const reqMap = new Map(allRequests.map((r) => [r.id, r]));
    const listingMap = new Map(allListings.map((l) => [l.id, l]));
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const orgByUser = new Map(allOrgs.map((o) => [o.userId, o]));

    const filtered = allPickups
      .filter((p) => {
        if (user.role === "ADMIN") return true;
        return p.volunteerId === user.id || (p.volunteerId === null && p.status === "SCHEDULED");
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const pickups = filtered.map((p) => {
      const reqRecord = reqMap.get(p.requestId);
      const listing = reqRecord ? listingMap.get(reqRecord.listingId) : null;
      const recipient = reqRecord ? userMap.get(reqRecord.recipientId) : null;
      const recOrg = reqRecord ? orgByUser.get(reqRecord.recipientId) : null;
      const donor = listing ? userMap.get(listing.donorId) : null;
      const volunteer = p.volunteerId ? userMap.get(p.volunteerId) : null;

      return {
        ...p,
        handoverOtpCode: user.role === "ADMIN" ? p.handoverOtpCode : undefined,
        volunteer: volunteer
          ? { id: volunteer.id, name: volunteer.name, phone: volunteer.phone }
          : null,
        request: reqRecord
          ? {
              ...reqRecord,
              recipient: recipient
                ? {
                    name: recipient.name,
                    phone: recipient.phone,
                    organisation: recOrg
                      ? {
                          organisationName: recOrg.organisationName,
                          address: recOrg.address,
                          areaName: recOrg.areaName,
                        }
                      : null,
                  }
                : null,
              listing: listing
                ? {
                    id: listing.id,
                    title: listing.title,
                    category: listing.category,
                    quantityKg: listing.quantityKg,
                    areaName: listing.areaName,
                    exactAddress: listing.exactAddress,
                    latitude: listing.latitude,
                    longitude: listing.longitude,
                    donor: { name: donor?.name || "Donor", phone: donor?.phone || "" },
                  }
                : null,
            }
          : null,
      };
    });

    return NextResponse.json({ pickups });
  } catch (err) {
    return safeServerError(
      "GET /api/pickups",
      err,
      "Unable to load pickups right now."
    );
  }
}
