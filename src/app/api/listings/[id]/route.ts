import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, logAudit } from "@/lib/auth";
import { DbFoodListing, getById, updateRecord } from "@/lib/firestore-db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const listing = await getById<DbFoodListing>("food_listings", id);
  if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

  if (listing.donorId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { status } = await req.json();
  const allowed = user.role === "ADMIN" ? ["CANCELLED", "REJECTED", "AVAILABLE"] : ["CANCELLED"];
  if (!allowed.includes(status)) {
    return NextResponse.json({ error: "Invalid status transition." }, { status: 400 });
  }

  await updateRecord("food_listings", id, { status });
  await logAudit(user.id, `LISTING_${status}`, "FOOD_LISTING", id);
  return NextResponse.json({ listing: { ...listing, status } });
}
