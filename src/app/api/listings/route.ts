import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, logAudit } from "@/lib/auth";
import { haversineKm } from "@/lib/geo";
import { safeServerError } from "@/lib/error-handler";
import {
  createRecord,
  DbDonationRequest,
  DbFoodListing,
  DbOrganisation,
  DbPickup,
  DbUser,
  getAll,
  updateRecord,
} from "@/lib/firestore-db";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    const { searchParams } = new URL(req.url);
    const mine = searchParams.get("mine") === "true";
    const category = searchParams.get("category");
    const dietaryType = searchParams.get("dietaryType");
    const latParam = searchParams.get("lat");
    const lngParam = searchParams.get("lng");

    const nowIso = new Date().toISOString();
    const [allListings, allUsers, allOrgs, allRequests, allPickups] = await Promise.all([
      getAll<DbFoodListing>("food_listings"),
      getAll<DbUser>("users"),
      getAll<DbOrganisation>("organisations"),
      user ? getAll<DbDonationRequest>("donation_requests") : Promise.resolve([]),
      user ? getAll<DbPickup>("pickups") : Promise.resolve([]),
    ]);

    // Auto-expire past-due listings
    const toExpire = allListings.filter(
      (l) =>
        (l.status === "AVAILABLE" || l.status === "PARTIALLY_CLAIMED") &&
        l.collectBefore < nowIso
    );
    await Promise.all(
      toExpire.map((l) => {
        l.status = "EXPIRED";
        return updateRecord("food_listings", l.id, { status: "EXPIRED" });
      })
    );

    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const orgByUser = new Map(allOrgs.map((o) => [o.userId, o]));
    const pickupByReq = new Map(allPickups.map((p) => [p.requestId, p]));

    let filtered = allListings.filter((l) => {
      if (mine && user) return l.donorId === user.id;
      return (
        (l.status === "AVAILABLE" || l.status === "PARTIALLY_CLAIMED") &&
        l.collectBefore > nowIso
      );
    });

    if (category && category !== "ALL") {
      filtered = filtered.filter((l) => l.category === category);
    }
    if (dietaryType && dietaryType !== "ALL") {
      filtered = filtered.filter((l) => l.dietaryType === dietaryType);
    }

    filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const userLat = latParam ? parseFloat(latParam) : null;
    const userLng = lngParam ? parseFloat(lngParam) : null;

    const sanitized = filtered.map((l) => {
      const donor = userMap.get(l.donorId);
      const donorOrg = orgByUser.get(l.donorId);

      const listingRequests = user
        ? allRequests
            .filter(
              (r) =>
                r.listingId === l.id &&
                (user.role === "DONOR" || user.role === "ADMIN" || r.recipientId === user.id)
            )
            .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
            .map((r) => {
              const rec = userMap.get(r.recipientId);
              const recOrg = orgByUser.get(r.recipientId);
              const p = pickupByReq.get(r.id);
              return {
                ...r,
                recipient: rec
                  ? {
                      id: rec.id,
                      name: rec.name,
                      phone: rec.phone,
                      organisation: recOrg
                        ? {
                            organisationName: recOrg.organisationName,
                            verificationStatus: recOrg.verificationStatus,
                          }
                        : null,
                    }
                  : null,
                pickup: p
                  ? {
                      id: p.id,
                      status: p.status,
                      pickupWindow: p.pickupWindow,
                      volunteerId: p.volunteerId,
                      handoverOtpCode:
                        user.role === "DONOR" || user.role === "ADMIN"
                          ? p.handoverOtpCode
                          : undefined,
                    }
                  : null,
              };
            })
        : [];

      const isOwnerOrAdmin = user && (user.id === l.donorId || user.role === "ADMIN");
      const hasAcceptedRequest =
        user &&
        listingRequests.some(
          (r) => r.recipientId === user.id && (r.status === "ACCEPTED" || r.status === "COMPLETED")
        );

      const distanceKm =
        userLat !== null && userLng !== null && !Number.isNaN(userLat) && !Number.isNaN(userLng)
          ? haversineKm(userLat, userLng, l.latitude, l.longitude)
          : null;

      return {
        ...l,
        exactAddress: isOwnerOrAdmin || hasAcceptedRequest ? l.exactAddress : null,
        distanceKm,
        donor: {
          id: l.donorId,
          name: donor?.name || "Food Donor",
          organisation: donorOrg
            ? {
                organisationName: donorOrg.organisationName,
                type: donorOrg.type,
                verificationStatus: donorOrg.verificationStatus,
              }
            : null,
        },
        requests: listingRequests,
      };
    });

    return NextResponse.json({ listings: sanitized });
  } catch (err) {
    return safeServerError(
      "GET /api/listings",
      err,
      "Unable to load food listings right now."
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (user.role !== "DONOR" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only Donors can create food listings." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const {
      title,
      category,
      dietaryType,
      quantityKg,
      totalPortions,
      preparedAt,
      collectBefore,
      storageCondition,
      allergens,
      dietaryNotes,
      safetyChecklistConfirmed,
      photoUrl,
      areaName,
      exactAddress,
      latitude,
      longitude,
    } = body;

    if (!safetyChecklistConfirmed) {
      return NextResponse.json(
        { error: "You must confirm all items in the Food-Safety Screening checklist." },
        { status: 400 }
      );
    }

    if (
      !title ||
      !category ||
      !totalPortions ||
      !quantityKg ||
      !collectBefore ||
      !areaName ||
      !exactAddress
    ) {
      return NextResponse.json(
        { error: "Please fill all required listing fields." },
        { status: 400 }
      );
    }

    const portionsNum = Number(totalPortions);
    const kgNum = Number(quantityKg);
    if (portionsNum <= 0 || kgNum <= 0) {
      return NextResponse.json(
        { error: "Quantity and portions must be positive numbers." },
        { status: 400 }
      );
    }

    const collectDate = new Date(collectBefore);
    if (Number.isNaN(collectDate.getTime()) || collectDate <= new Date()) {
      return NextResponse.json(
        { error: "Collection deadline must be in the future." },
        { status: 400 }
      );
    }

    const safePhotoUrl =
      typeof photoUrl === "string" &&
      (photoUrl.startsWith("data:image/") || photoUrl.startsWith("https://")) &&
      photoUrl.length <= 450000
        ? photoUrl
        : null;

    const now = new Date().toISOString();
    const listing = await createRecord<DbFoodListing>("food_listings", {
      donorId: user.id,
      title: String(title).trim(),
      category: String(category),
      dietaryType: String(dietaryType || "VEG"),
      quantityKg: kgNum,
      totalPortions: portionsNum,
      remainingPortions: portionsNum,
      preparedAt: preparedAt ? new Date(preparedAt).toISOString() : now,
      collectBefore: collectDate.toISOString(),
      storageCondition: String(storageCondition || "HOT"),
      allergens: String(allergens || "None declared").trim(),
      dietaryNotes: dietaryNotes ? String(dietaryNotes).trim() : null,
      safetyChecklistConfirmed: true,
      photoUrl: safePhotoUrl,
      areaName: String(areaName).trim(),
      exactAddress: String(exactAddress).trim(),
      latitude: Number(latitude) || 12.9716,
      longitude: Number(longitude) || 77.5946,
      status: "AVAILABLE",
      createdAt: now,
    });

    await logAudit(user.id, "LISTING_CREATED", "FOOD_LISTING", listing.id, `${portionsNum} portions`);

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err) {
    return safeServerError(
      "POST /api/listings",
      err,
      "Unable to publish listing right now. Please try again."
    );
  }
}
