import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, logAudit } from "@/lib/auth";
import { haversineKm } from "@/lib/geo";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser();
  const { searchParams } = new URL(req.url);
  const mine = searchParams.get("mine") === "true";
  const category = searchParams.get("category");
  const dietaryType = searchParams.get("dietaryType");
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  // Auto-expire past-due listings
  await prisma.foodListing.updateMany({
    where: {
      status: { in: ["AVAILABLE", "PARTIALLY_CLAIMED"] },
      collectBefore: { lt: new Date() },
    },
    data: { status: "EXPIRED" },
  });

  const where: Record<string, unknown> = {};
  if (mine && user) {
    where.donorId = user.id;
  } else {
    where.status = { in: ["AVAILABLE", "PARTIALLY_CLAIMED"] };
    where.collectBefore = { gt: new Date() };
  }

  if (category && category !== "ALL") where.category = category;
  if (dietaryType && dietaryType !== "ALL") where.dietaryType = dietaryType;

  const listings = await prisma.foodListing.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      donor: {
        select: {
          id: true,
          name: true,
          organisation: {
            select: { organisationName: true, type: true, verificationStatus: true },
          },
        },
      },
      requests: user
        ? {
            where:
              user.role === "DONOR" || user.role === "ADMIN"
                ? undefined
                : { recipientId: user.id },
            include: {
              recipient: {
                select: {
                  id: true,
                  name: true,
                  phone: true,
                  organisation: { select: { organisationName: true, verificationStatus: true } },
                },
              },
              pickup: {
                select: {
                  id: true,
                  status: true,
                  pickupWindow: true,
                  volunteerId: true,
                  handoverOtpCode: user.role === "DONOR" || user.role === "ADMIN",
                },
              },
            },
            orderBy: { requestedAt: "desc" },
          }
        : false,
    },
  });

  const userLat = latParam ? parseFloat(latParam) : null;
  const userLng = lngParam ? parseFloat(lngParam) : null;

  const sanitized = listings.map((l) => {
    const isOwnerOrAdmin = user && (user.id === l.donorId || user.role === "ADMIN");
    const hasAcceptedRequest =
      user &&
      Array.isArray(l.requests) &&
      l.requests.some(
        (r: { recipientId: string; status: string }) =>
          r.recipientId === user.id && (r.status === "ACCEPTED" || r.status === "COMPLETED")
      );

    const distanceKm =
      userLat !== null && userLng !== null && !Number.isNaN(userLat) && !Number.isNaN(userLng)
        ? haversineKm(userLat, userLng, l.latitude, l.longitude)
        : null;

    return {
      ...l,
      exactAddress: isOwnerOrAdmin || hasAcceptedRequest ? l.exactAddress : null,
      distanceKm,
    };
  });

  return NextResponse.json({ listings: sanitized });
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

    if (!title || !category || !totalPortions || !quantityKg || !collectBefore || !areaName || !exactAddress) {
      return NextResponse.json({ error: "Please fill all required listing fields." }, { status: 400 });
    }

    const portionsNum = Number(totalPortions);
    const kgNum = Number(quantityKg);
    if (portionsNum <= 0 || kgNum <= 0) {
      return NextResponse.json({ error: "Quantity and portions must be positive numbers." }, { status: 400 });
    }

    const collectDate = new Date(collectBefore);
    if (Number.isNaN(collectDate.getTime()) || collectDate <= new Date()) {
      return NextResponse.json({ error: "Collection deadline must be in the future." }, { status: 400 });
    }

    const listing = await prisma.foodListing.create({
      data: {
        donorId: user.id,
        title: String(title).trim(),
        category: String(category),
        dietaryType: String(dietaryType || "VEG"),
        quantityKg: kgNum,
        totalPortions: portionsNum,
        remainingPortions: portionsNum,
        preparedAt: preparedAt ? new Date(preparedAt) : new Date(),
        collectBefore: collectDate,
        storageCondition: String(storageCondition || "HOT"),
        allergens: String(allergens || "None declared").trim(),
        dietaryNotes: dietaryNotes ? String(dietaryNotes).trim() : null,
        safetyChecklistConfirmed: true,
        areaName: String(areaName).trim(),
        exactAddress: String(exactAddress).trim(),
        latitude: Number(latitude) || 12.9716,
        longitude: Number(longitude) || 77.5946,
        status: "AVAILABLE",
      },
    });

    await logAudit(user.id, "LISTING_CREATED", "FOOD_LISTING", listing.id, `${portionsNum} portions`);

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err) {
    console.error("Create listing error:", err);
    return NextResponse.json({ error: "Failed to create listing." }, { status: 500 });
  }
}
