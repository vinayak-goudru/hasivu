import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, query, where } from "firebase/firestore";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)="?(.*?)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

loadEnv();

const app = initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
});

const db = getFirestore(app);

async function seed() {
  const existing = await getDocs(
    query(collection(db, "users"), where("email", "==", "admin@hasivu.org"))
  );
  if (!existing.empty) {
    console.log("Firestore already has Hasuvu pilot seed data.");
    return;
  }

  const passwordHash = await bcrypt.hash("Pilot@2026", 10);
  const now = new Date().toISOString();

  const adminRef = await addDoc(collection(db, "users"), {
    name: "Meera Rao (Coordinator)",
    phone: "+91 98450 00001",
    email: "admin@hasivu.org",
    passwordHash,
    role: "ADMIN",
    status: "ACTIVE",
    createdAt: now,
  });

  const donorRef = await addDoc(collection(db, "users"), {
    name: "Hotel Annapurna Kitchen",
    phone: "+91 98450 11111",
    email: "donor@hasivu.org",
    passwordHash,
    role: "DONOR",
    status: "ACTIVE",
    createdAt: now,
  });

  await addDoc(collection(db, "organisations"), {
    userId: donorRef.id,
    organisationName: "Hotel Annapurna",
    type: "HOTEL",
    address: "42, MG Road, Bengaluru 560001",
    areaName: "MG Road, Bengaluru",
    capacityPortions: 200,
    verificationStatus: "VERIFIED",
    documentsRef: "FSSAI-KA-2026-001",
    verifiedBy: adminRef.id,
    verifiedAt: now,
    createdAt: now,
  });

  const ngoRef = await addDoc(collection(db, "users"), {
    name: "Sneha Shelter Trust",
    phone: "+91 98450 33333",
    email: "ngo@hasivu.org",
    passwordHash,
    role: "RECIPIENT",
    status: "ACTIVE",
    createdAt: now,
  });

  await addDoc(collection(db, "organisations"), {
    userId: ngoRef.id,
    organisationName: "Sneha Shelter & Community Kitchen",
    type: "NGO",
    address: "18, 2nd Cross, Indiranagar, Bengaluru 560038",
    areaName: "Indiranagar, Bengaluru",
    capacityPortions: 120,
    verificationStatus: "VERIFIED",
    documentsRef: "KA-NGO-2021-4491",
    verifiedBy: adminRef.id,
    verifiedAt: now,
    createdAt: now,
  });

  await addDoc(collection(db, "food_listings"), {
    donorId: donorRef.id,
    title: "Steamed Rice, Sambar & Vegetable Pulao",
    category: "COOKED_MEAL",
    dietaryType: "VEG",
    quantityKg: 18.5,
    totalPortions: 60,
    remainingPortions: 60,
    preparedAt: now,
    collectBefore: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
    storageCondition: "HOT",
    allergens: "Mustard, Dairy (Ghee)",
    dietaryNotes: "Pure vegetarian, packed in food-grade containers.",
    safetyChecklistConfirmed: true,
    photoUrl: "/images/donor-kitchen.jpg",
    areaName: "MG Road, Bengaluru",
    exactAddress: "42, MG Road, Service Gate 2, Bengaluru 560001",
    latitude: 12.9756,
    longitude: 77.6066,
    status: "AVAILABLE",
    createdAt: now,
  });

  console.log("Seeded Hasuvu Firestore pilot data successfully!");
}

seed()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("Seed failed:", e.message || e);
    process.exit(1);
  });
