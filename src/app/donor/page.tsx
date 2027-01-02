"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  CalendarClock,
  Camera,
  CheckCircle2,
  KeyRound,
  Loader2,
  MapPin,
  MessageCircle,
  PlusCircle,
  ShieldAlert,
  Star,
  Trash2,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { QrBadge } from "@/components/QrBadge";
import { compressImageToDataUrl, getWhatsAppUrl } from "@/lib/client-helpers";

const AREA_PRESETS: Record<string, { lat: number; lng: number }> = {
  "MG Road, Bengaluru": { lat: 12.9756, lng: 77.6066 },
  "Indiranagar, Bengaluru": { lat: 12.9784, lng: 77.6408 },
  "Koramangala, Bengaluru": { lat: 12.9352, lng: 77.6245 },
  "Jayanagar, Bengaluru": { lat: 12.9299, lng: 77.5838 },
  "Kengeri / Mysore Road, Bengaluru": { lat: 12.9237, lng: 77.4987 },
};

interface Listing {
  id: string;
  title: string;
  category: string;
  dietaryType: string;
  quantityKg: number;
  totalPortions: number;
  remainingPortions: number;
  collectBefore: string;
  storageCondition: string;
  allergens: string;
  photoUrl?: string | null;
  areaName: string;
  status: string;
}

interface DonorRequest {
  id: string;
  requestedPortions: number;
  pickupWindow: string;
  notes?: string;
  status: string;
  rating?: number | null;
  feedback?: string | null;
  listing: { id: string; title: string; remainingPortions: number };
  recipient: {
    name: string;
    phone: string;
    organisation?: { organisationName: string; areaName: string };
  };
  pickup?: {
    id: string;
    status: string;
    handoverOtpCode?: string;
    volunteer?: { name: string; phone: string } | null;
  } | null;
}

interface RecurringSchedule {
  id: string;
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
}

export default function DonorDashboard() {
  const { user, loadingUser, t } = useApp();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [requests, setRequests] = useState<DonorRequest[]>([]);
  const [schedules, setSchedules] = useState<RecurringSchedule[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [schedFrequency, setSchedFrequency] = useState<"DAILY" | "WEEKDAYS" | "WEEKENDS">("DAILY");
  const [schedTime, setSchedTime] = useState("8:30 PM");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("COOKED_MEAL");
  const [dietaryType, setDietaryType] = useState("VEG");
  const [quantityKg, setQuantityKg] = useState("10");
  const [totalPortions, setTotalPortions] = useState("30");
  const [hoursValid, setHoursValid] = useState("4");
  const [storageCondition, setStorageCondition] = useState("HOT");
  const [allergens, setAllergens] = useState("None declared");
  const [dietaryNotes, setDietaryNotes] = useState("");
  const [areaName, setAreaName] = useState("MG Road, Bengaluru");
  const [exactAddress, setExactAddress] = useState("");
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [checks, setChecks] = useState([false, false, false, false]);

  const loadData = useCallback(async () => {
    const [lRes, rRes, sRes] = await Promise.all([
      fetch("/api/listings?mine=true"),
      fetch("/api/requests"),
      fetch("/api/schedules"),
    ]);
    if (lRes.ok) {
      const ld = await lRes.json();
      setListings(ld.listings || []);
    }
    if (rRes.ok) {
      const rd = await rRes.json();
      setRequests(rd.requests || []);
    }
    if (sRes.ok) {
      const sd = await sRes.json();
      setSchedules(sd.schedules || []);
    }
  }, []);

  useEffect(() => {
    if (!loadingUser && (!user || (user.role !== "DONOR" && user.role !== "ADMIN"))) {
      router.push("/login");
    } else if (user) {
      const id = setTimeout(() => {
        void loadData();
      }, 0);
      const poll = setInterval(() => {
        void loadData();
      }, 15000);
      return () => {
        clearTimeout(id);
        clearInterval(poll);
      };
    }
  }, [user, loadingUser, router, loadData]);

  const allChecked = checks.every(Boolean);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoUrl(compressed);
    } catch {
      setErr("Could not process that image. Please choose a JPG or PNG photo.");
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setErr("GPS is not supported by this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setMsg("GPS coordinates captured for pickup location.");
      },
      () => setErr("Unable to access GPS. Please allow location permission.")
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (!allChecked) {
      setErr("Please confirm all 4 food-safety screening checks before publishing.");
      return;
    }

    const collectBefore = new Date(Date.now() + Number(hoursValid) * 3600 * 1000).toISOString();
    const coords = gpsCoords || AREA_PRESETS[areaName] || { lat: 12.9716, lng: 77.5946 };

    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        category,
        dietaryType,
        quantityKg: Number(quantityKg),
        totalPortions: Number(totalPortions),
        collectBefore,
        storageCondition,
        allergens,
        dietaryNotes,
        safetyChecklistConfirmed: true,
        photoUrl,
        areaName,
        exactAddress,
        latitude: coords.lat,
        longitude: coords.lng,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to create listing");
      return;
    }

    setMsg("Surplus food listing published!");
    setShowForm(false);
    setTitle("");
    setExactAddress("");
    setPhotoUrl(null);
    setGpsCoords(null);
    setChecks([false, false, false, false]);
    loadData();
  };

  const handleRequestAction = async (reqId: string, action: "ACCEPT" | "REJECT") => {
    setErr("");
    setMsg("");
    const res = await fetch(`/api/requests/${reqId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Action failed");
      return;
    }
    setMsg(action === "ACCEPT" ? "Request accepted & OTP generated!" : "Request declined.");
    loadData();
  };

  const handleCancelListing = async (id: string) => {
    await fetch(`/api/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CANCELLED" }),
    });
    loadData();
  };

  const handleSaveSchedule = async () => {
    setErr("");
    setMsg("");
    const res = await fetch("/api/schedules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        category,
        dietaryType,
        quantityKg: Number(quantityKg),
        totalPortions: Number(totalPortions),
        storageCondition,
        allergens,
        areaName,
        exactAddress,
        frequency: schedFrequency,
        pickupTimeLabel: schedTime,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not save recurring slot.");
      return;
    }
    setMsg("Recurring surplus slot saved!");
    setShowScheduleForm(false);
    loadData();
  };

  const handleUseSchedule = (s: RecurringSchedule) => {
    setTitle(s.title);
    setCategory(s.category);
    setDietaryType(s.dietaryType);
    setQuantityKg(String(s.quantityKg));
    setTotalPortions(String(s.totalPortions));
    setStorageCondition(s.storageCondition);
    setAllergens(s.allergens);
    setAreaName(s.areaName);
    setExactAddress(s.exactAddress);
    setChecks([false, false, false, false]);
    setShowForm(true);
    setMsg(`Loaded "${s.title}" — confirm today's hygiene checklist to publish.`);
  };

  const handleDeleteSchedule = async (id: string) => {
    await fetch(`/api/schedules?id=${id}`, { method: "DELETE" });
    loadData();
  };

  if (loadingUser || !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        Loading your Donor Portal...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/60 p-6 shadow-xs">
        <div>
          <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Donor Portal
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
            {user.organisation?.organisationName || user.name}
          </h1>
          <p className="text-sm text-slate-600">
            Surplus Food Listings &amp; Handover Portal • {user.name}
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-emerald-700 hover:to-teal-700"
        >
          <PlusCircle className="h-4 w-4" />
          {t.createListing}
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{err}</div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900">{t.createListing}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Food Title (e.g. Rice, Sambar & Sabzi)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="COOKED_MEAL">Cooked Meal</option>
                <option value="BAKERY">Bakery</option>
                <option value="PRODUCE">Fresh Produce</option>
                <option value="PACKAGED">Packaged Food</option>
              </select>
              <select
                value={dietaryType}
                onChange={(e) => setDietaryType(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="VEG">Veg</option>
                <option value="VEGAN">Vegan</option>
                <option value="NON_VEG">Non-Veg</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="text-xs font-semibold text-slate-600">Total Portions</label>
              <input
                type="number"
                min={1}
                required
                value={totalPortions}
                onChange={(e) => setTotalPortions(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Weight (kg)</label>
              <input
                type="number"
                step="0.5"
                min={0.5}
                required
                value={quantityKg}
                onChange={(e) => setQuantityKg(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Collect Within (hrs)</label>
              <input
                type="number"
                min={1}
                max={24}
                required
                value={hoursValid}
                onChange={(e) => setHoursValid(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Storage</label>
              <select
                value={storageCondition}
                onChange={(e) => setStorageCondition(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="HOT">Hot</option>
                <option value="CHILLED">Chilled</option>
                <option value="AMBIENT">Ambient</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={allergens}
              onChange={(e) => setAllergens(e.target.value)}
              placeholder="Allergens (e.g. Dairy, Nuts, Gluten)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={dietaryNotes}
              onChange={(e) => setDietaryNotes(e.target.value)}
              placeholder="Packaging / Dietary notes"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex gap-2">
              <select
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {Object.keys(AREA_PRESETS).map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <MapPin className="h-3.5 w-3.5" />
                {gpsCoords ? "GPS Ready" : "Use GPS"}
              </button>
            </div>
            <input
              required
              value={exactAddress}
              onChange={(e) => setExactAddress(e.target.value)}
              placeholder="Exact Pickup Address (Hidden until NGO accepted)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {/* Food Photo Upload */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <Camera className="h-4 w-4 text-emerald-600" />
              {photoUrl ? "Change Food Photo" : "Upload Food Photo (Optional)"}
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </label>
            {photoUrl && (
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt="Food preview"
                  className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-300"
                />
                <button
                  type="button"
                  onClick={() => setPhotoUrl(null)}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Mandatory Safety Checklist */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <ShieldAlert className="h-4 w-4" />
              {t.safetyChecklistTitle}
            </p>
            <div className="mt-2.5 space-y-2">
              {t.safetyChecklistItems.map((item, idx) => (
                <label key={idx} className="flex items-start gap-2 text-xs text-amber-950">
                  <input
                    type="checkbox"
                    checked={checks[idx]}
                    onChange={(e) => {
                      const next = [...checks];
                      next[idx] = e.target.checked;
                      setChecks(next);
                    }}
                    className="mt-0.5 rounded border-amber-400"
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowScheduleForm(!showScheduleForm)}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Save as Recurring Slot
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!allChecked}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Publish Listing
            </button>
          </div>
          {showScheduleForm && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
              <select
                value={schedFrequency}
                onChange={(e) =>
                  setSchedFrequency(e.target.value as "DAILY" | "WEEKDAYS" | "WEEKENDS")
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              >
                <option value="DAILY">Daily</option>
                <option value="WEEKDAYS">Weekdays</option>
                <option value="WEEKENDS">Weekends</option>
              </select>
              <input
                value={schedTime}
                onChange={(e) => setSchedTime(e.target.value)}
                placeholder="Pickup Time (e.g. 8:30 PM)"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
              <button
                type="button"
                onClick={handleSaveSchedule}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
              >
                Save Slot
              </button>
            </div>
          )}
        </form>
      )}

      {/* Recurring Surplus Slots */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <CalendarClock className="h-5 w-5 text-emerald-600" />
              {t.recurringTitle}
            </h2>
            <p className="text-xs text-slate-500">{t.recurringSubtitle}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {schedules.length === 0 ? (
            <p className="text-sm text-slate-500">
              No recurring slots saved yet. Open &ldquo;Create Food Listing&rdquo; and click
              &ldquo;Save as Recurring Slot&rdquo;.
            </p>
          ) : (
            schedules.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{s.title}</p>
                  <p className="text-xs text-slate-600">
                    {s.frequency} • {s.pickupTimeLabel} • {s.totalPortions} portions ({s.quantityKg}{" "}
                    kg)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleUseSchedule(s)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    {t.publishNow}
                  </button>
                  <button
                    onClick={() => handleDeleteSchedule(s.id)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    title="Delete slot"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Incoming Requests */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">{t.incomingRequests}</h2>
        <div className="mt-4 space-y-3">
          {requests.length === 0 ? (
            <p className="text-sm text-slate-500">No donation requests yet.</p>
          ) : (
            requests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {r.recipient?.organisation?.organisationName || r.recipient?.name}
                    <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      {r.requestedPortions} portions
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Listing: {r.listing?.title} • Window: {r.pickupWindow}
                  </p>
                  {r.notes && <p className="mt-1 text-xs italic text-slate-500">“{r.notes}”</p>}
                  {r.pickup?.handoverOtpCode && (
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                        <KeyRound className="h-3.5 w-3.5" />
                        Handover OTP: <span className="font-mono text-sm">{r.pickup.handoverOtpCode}</span>
                        <span className="font-normal">({r.pickup.status})</span>
                      </div>
                      {r.pickup.status === "SCHEDULED" && (
                        <QrBadge code={r.pickup.handoverOtpCode} />
                      )}
                    </div>
                  )}
                  {r.rating && (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      NGO Rating: {r.rating}/5 {r.feedback ? `— “${r.feedback}”` : ""}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(r.status === "COMPLETED" || r.pickup?.status === "DELIVERED") && (
                    <a
                      href={`/api/certificate?requestId=${r.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <Award className="h-3.5 w-3.5" />
                      Certificate
                    </a>
                  )}
                  {r.recipient?.phone && (
                    <a
                      href={getWhatsAppUrl(
                        r.recipient.phone,
                        `Hello from Hasuvu! Regarding ${r.requestedPortions} portions of "${r.listing?.title}".`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  )}
                  {r.status === "PENDING" ? (
                    <>
                      <button
                        onClick={() => handleRequestAction(r.id, "ACCEPT")}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        {t.accept}
                      </button>
                      <button
                        onClick={() => handleRequestAction(r.id, "REJECT")}
                        className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        {t.reject}
                      </button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {r.status}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Active Listings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">{t.activeListings}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {listings.map((l) => (
            <div key={l.id} className="overflow-hidden rounded-xl border border-slate-200">
              {l.photoUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={l.photoUrl} alt={l.title} className="h-36 w-full object-cover" />
              )}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900">{l.title}</h3>
                    <p className="text-xs text-slate-500">
                      {l.areaName} • {l.category} • {l.dietaryType}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    {l.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-700">
                  Remaining: <strong>{l.remainingPortions}</strong> / {l.totalPortions} portions ({l.quantityKg} kg)
                </p>
                <p className="mt-1 text-xs text-slate-500">Allergens: {l.allergens}</p>
                {(l.status === "AVAILABLE" || l.status === "PARTIALLY_CLAIMED") && (
                  <button
                    onClick={() => handleCancelListing(l.id)}
                    className="mt-3 text-xs font-semibold text-red-600 hover:underline"
                  >
                    Cancel Listing
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
