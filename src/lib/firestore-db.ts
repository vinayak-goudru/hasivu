import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getFirestore,
  Firestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  WhereFilterOp,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

function getAppInstance(): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

export function getDb(): Firestore {
  return getFirestore(getAppInstance());
}

export async function getById<T>(colName: string, id: string): Promise<(T & { id: string }) | null> {
  const db = getDb();
  const snap = await getDoc(doc(db, colName, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as T) };
}

export async function getAll<T>(colName: string): Promise<(T & { id: string })[]> {
  const db = getDb();
  const snap = await getDocs(collection(db, colName));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
}

export async function findByField<T>(
  colName: string,
  field: string,
  op: WhereFilterOp,
  value: unknown
): Promise<(T & { id: string })[]> {
  const db = getDb();
  const q = query(collection(db, colName), where(field, op, value));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
}

export async function findOne<T>(
  colName: string,
  field: string,
  value: unknown
): Promise<(T & { id: string }) | null> {
  const list = await findByField<T>(colName, field, "==", value);
  return list[0] ?? null;
}

export async function createRecord<T extends object>(
  colName: string,
  data: T,
  customId?: string
): Promise<T & { id: string }> {
  const db = getDb();
  const payload = data as Record<string, unknown>;
  if (customId) {
    await setDoc(doc(db, colName, customId), payload);
    return { id: customId, ...data };
  }
  const ref = await addDoc(collection(db, colName), payload);
  return { id: ref.id, ...data };
}

export async function updateRecord(
  colName: string,
  id: string,
  data: Record<string, unknown>
): Promise<void> {
  const db = getDb();
  await updateDoc(doc(db, colName, id), data);
}

// Domain types stored in Firestore
export interface DbUser {
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  role: "DONOR" | "RECIPIENT" | "VOLUNTEER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
  createdAt: string;
}

export interface DbOrganisation {
  userId: string;
  organisationName: string;
  type: string;
  address: string;
  areaName: string;
  capacityPortions: number;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  documentsRef: string | null;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  createdAt: string;
}

export interface DbFoodListing {
  donorId: string;
  title: string;
  category: string;
  dietaryType: string;
  quantityKg: number;
  totalPortions: number;
  remainingPortions: number;
  preparedAt: string;
  collectBefore: string;
  storageCondition: string;
  allergens: string;
  dietaryNotes: string | null;
  safetyChecklistConfirmed: boolean;
  photoUrl?: string | null;
  areaName: string;
  exactAddress: string;
  latitude: number;
  longitude: number;
  status: string;
  createdAt: string;
}

export interface DbDonationRequest {
  listingId: string;
  recipientId: string;
  requestedPortions: number;
  pickupWindow: string;
  notes: string | null;
  status: string;
  rating?: number | null;
  feedback?: string | null;
  requestedAt: string;
  respondedAt?: string | null;
}

export interface DbPickup {
  requestId: string;
  volunteerId: string | null;
  pickupWindow: string;
  handoverOtpHash: string;
  handoverOtpCode: string;
  collectedAt?: string | null;
  deliveredAt?: string | null;
  status: string;
  issueNotes?: string | null;
  createdAt: string;
}

export interface DbReport {
  reporterId: string;
  listingId: string;
  issueType: string;
  notes: string;
  resolutionStatus: string;
  resolvedBy?: string | null;
  createdAt: string;
}

export interface DbNotification {
  userId: string;
  channel: string;
  messageType: string;
  title: string;
  body: string;
  isRead: boolean;
  deliveryStatus: string;
  createdAt: string;
}

export interface DbAuditLog {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: string | null;
  timestamp: string;
}

export interface DbRecurringSchedule {
  donorId: string;
  title: string;
  category: string;
  dietaryType: string;
  quantityKg: number;
  totalPortions: number;
  storageCondition: string;
  allergens: string;
  areaName: string;
  exactAddress: string;
  frequency: "DAILY" | "WEEKDAYS" | "WEEKENDS";
  pickupTimeLabel: string;
  active: boolean;
  createdAt: string;
}
