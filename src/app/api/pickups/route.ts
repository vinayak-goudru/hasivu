import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (user.role !== "VOLUNTEER" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const pickups = await prisma.pickup.findMany({
    where:
      user.role === "ADMIN"
        ? undefined
        : {
            OR: [{ volunteerId: user.id }, { volunteerId: null, status: "SCHEDULED" }],
          },
    orderBy: { createdAt: "desc" },
    include: {
      volunteer: { select: { id: true, name: true, phone: true } },
      request: {
        include: {
          recipient: {
            select: {
              name: true,
              phone: true,
              organisation: { select: { organisationName: true, address: true, areaName: true } },
            },
          },
          listing: {
            select: {
              id: true,
              title: true,
              category: true,
              quantityKg: true,
              areaName: true,
              exactAddress: true,
              latitude: true,
              longitude: true,
              donor: { select: { name: true, phone: true } },
            },
          },
        },
      },
    },
  });

  // Never expose handoverOtpCode to volunteers (donor tells volunteer on-site)
  const sanitized = pickups.map((p) => ({
    ...p,
    handoverOtpCode: user.role === "ADMIN" ? p.handoverOtpCode : undefined,
  }));

  return NextResponse.json({ pickups: sanitized });
}
