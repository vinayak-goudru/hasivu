import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding AnnaDaana database...");

  const existingAdmin = await prisma.user.findUnique({
    where: { email: "admin@annadaana.org" },
  });
  if (existingAdmin) {
    console.log("Database already seeded.");
    return;
  }

  const passwordHash = await bcrypt.hash("Demo@123", 10);

  const admin = await prisma.user.create({
    data: {
      name: "Meera Rao (Coordinator)",
      phone: "+91 98450 00001",
      email: "admin@annadaana.org",
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  const donor1 = await prisma.user.create({
    data: {
      name: "Hotel Annapurna Kitchen",
      phone: "+91 98450 11111",
      email: "donor@annadaana.org",
      passwordHash,
      role: "DONOR",
      status: "ACTIVE",
      organisation: {
        create: {
          organisationName: "Hotel Annapurna",
          type: "HOTEL",
          address: "42, MG Road, Near Trinity Metro, Bengaluru 560001",
          areaName: "MG Road",
          capacityPortions: 200,
          verificationStatus: "VERIFIED",
          verifiedBy: admin.id,
          verifiedAt: new Date(),
        },
      },
    },
  });

  const donor2 = await prisma.user.create({
    data: {
      name: "RV College Hostel Mess",
      phone: "+91 98450 22222",
      email: "hostel@annadaana.org",
      passwordHash,
      role: "DONOR",
      status: "ACTIVE",
      organisation: {
        create: {
          organisationName: "RV Hostel Block B",
          type: "HOSTEL",
          address: "Mysore Road, Pattanagere, Bengaluru 560059",
          areaName: "Kengeri / Mysore Road",
          capacityPortions: 300,
          verificationStatus: "VERIFIED",
          verifiedBy: admin.id,
          verifiedAt: new Date(),
        },
      },
    },
  });

  const ngo1 = await prisma.user.create({
    data: {
      name: "Sneha Shelter Trust",
      phone: "+91 98450 33333",
      email: "ngo@annadaana.org",
      passwordHash,
      role: "RECIPIENT",
      status: "ACTIVE",
      organisation: {
        create: {
          organisationName: "Sneha Shelter & Community Kitchen",
          type: "NGO",
          address: "18, 2nd Cross, Indiranagar, Bengaluru 560038",
          areaName: "Indiranagar",
          capacityPortions: 120,
          verificationStatus: "VERIFIED",
          documentsRef: "KA-NGO-2021-4491 (Verified)",
          verifiedBy: admin.id,
          verifiedAt: new Date(),
        },
      },
    },
  });

  const pendingNgo = await prisma.user.create({
    data: {
      name: "Asha Care Home",
      phone: "+91 98450 44444",
      email: "pending-ngo@annadaana.org",
      passwordHash,
      role: "RECIPIENT",
      status: "ACTIVE",
      organisation: {
        create: {
          organisationName: "Asha Elderly & Youth Home",
          type: "SHELTER",
          address: "75, 4th Block, Jayanagar, Bengaluru 560011",
          areaName: "Jayanagar",
          capacityPortions: 80,
          verificationStatus: "PENDING",
          documentsRef: "REG-2025-8821-PDF",
        },
      },
    },
  });

  const volunteer = await prisma.user.create({
    data: {
      name: "Kiran Kumar (Volunteer)",
      phone: "+91 98450 55555",
      email: "volunteer@annadaana.org",
      passwordHash,
      role: "VOLUNTEER",
      status: "ACTIVE",
    },
  });

  const now = new Date();
  const in3Hours = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const in5Hours = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

  const listing1 = await prisma.foodListing.create({
    data: {
      donorId: donor1.id,
      title: "Steamed Rice, Sambar & Vegetable Pulao",
      category: "COOKED_MEAL",
      dietaryType: "VEG",
      quantityKg: 18.5,
      totalPortions: 60,
      remainingPortions: 60,
      preparedAt: twoHoursAgo,
      collectBefore: in3Hours,
      storageCondition: "HOT",
      allergens: "Contains Mustard, Ghee (Dairy)",
      dietaryNotes: "Pure vegetarian, packed in food-grade steel/foil containers.",
      safetyChecklistConfirmed: true,
      areaName: "MG Road, Bengaluru",
      exactAddress: "42, MG Road, Service Gate 2, Bengaluru 560001",
      latitude: 12.9756,
      longitude: 77.6066,
      status: "AVAILABLE",
    },
  });

  const listing2 = await prisma.foodListing.create({
    data: {
      donorId: donor2.id,
      title: "Fresh Chapati, Dal Tadka & Curd Rice",
      category: "COOKED_MEAL",
      dietaryType: "VEG",
      quantityKg: 25.0,
      totalPortions: 80,
      remainingPortions: 40,
      preparedAt: twoHoursAgo,
      collectBefore: in5Hours,
      storageCondition: "HOT",
      allergens: "Wheat (Gluten), Dairy",
      dietaryNotes: "Prepared for lunch; untouched surplus.",
      safetyChecklistConfirmed: true,
      areaName: "Kengeri / Mysore Road, Bengaluru",
      exactAddress: "RV Hostel Block B Dining Hall, Mysore Road, Bengaluru 560059",
      latitude: 12.9237,
      longitude: 77.4987,
      status: "PARTIALLY_CLAIMED",
    },
  });

  const listing3 = await prisma.foodListing.create({
    data: {
      donorId: donor1.id,
      title: "Assorted Whole-Wheat Bread & Fruit Buns",
      category: "BAKERY",
      dietaryType: "VEGAN",
      quantityKg: 8.0,
      totalPortions: 35,
      remainingPortions: 0,
      preparedAt: twoHoursAgo,
      collectBefore: in5Hours,
      storageCondition: "AMBIENT",
      allergens: "Wheat (Gluten)",
      dietaryNotes: "Sealed bakery packets from breakfast buffet.",
      safetyChecklistConfirmed: true,
      areaName: "MG Road, Bengaluru",
      exactAddress: "42, MG Road, Bakery Counter, Bengaluru 560001",
      latitude: 12.9756,
      longitude: 77.6066,
      status: "CLAIMED",
    },
  });

  // Accepted request on listing2 waiting for volunteer pickup
  const reqAccepted = await prisma.donationRequest.create({
    data: {
      listingId: listing2.id,
      recipientId: ngo1.id,
      requestedPortions: 40,
      pickupWindow: "Within 90 mins",
      notes: "Can send 1 volunteer on two-wheeler.",
      status: "ACCEPTED",
      respondedAt: now,
    },
  });

  const otp1 = "482910";
  await prisma.pickup.create({
    data: {
      requestId: reqAccepted.id,
      volunteerId: volunteer.id,
      pickupWindow: "Within 90 mins",
      handoverOtpHash: await bcrypt.hash(otp1, 8),
      handoverOtpCode: otp1,
      status: "SCHEDULED",
    },
  });

  // Completed delivery for impact metrics
  const reqDone = await prisma.donationRequest.create({
    data: {
      listingId: listing3.id,
      recipientId: ngo1.id,
      requestedPortions: 35,
      pickupWindow: "10:00 AM - 11:00 AM",
      status: "COMPLETED",
      respondedAt: twoHoursAgo,
    },
  });

  const otp2 = "915204";
  await prisma.pickup.create({
    data: {
      requestId: reqDone.id,
      volunteerId: volunteer.id,
      pickupWindow: "10:00 AM - 11:00 AM",
      handoverOtpHash: await bcrypt.hash(otp2, 8),
      handoverOtpCode: otp2,
      collectedAt: twoHoursAgo,
      deliveredAt: now,
      status: "DELIVERED",
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: ngo1.id,
        messageType: "REQUEST_ACCEPTED",
        title: "Donation Request Accepted",
        body: "RV College Hostel Mess accepted your request for 40 portions.",
      },
      {
        userId: admin.id,
        messageType: "VERIFICATION_PENDING",
        title: "New NGO Verification",
        body: `${pendingNgo.name} submitted registration proof for review.`,
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "SEED_INITIALIZED",
      entityType: "SYSTEM",
      entityId: listing1.id,
      details: "Initial pilot seed data created.",
    },
  });

  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
