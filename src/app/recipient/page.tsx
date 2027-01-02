"use client";

import React, { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { getWhatsAppUrl } from "@/lib/client-helpers";

const FoodMap = dynamic(() => import("@/components/FoodMap"), { ssr: false });

interface PublicListing {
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
  exactAddress: string | null;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  donor: {
    name: string;
    organisation?: { organisationName: string; verificationStatus: string } | null;
  };
}

interface MyRequest {
  id: string;
  requestedPortions: number;
  pickupWindow: string;
  status: string;
  rating?: number | null;
  feedback?: string | null;
  listing: {
    id: string;
    title: string;
    areaName: string;
    exactAddress: string | null;
    donor: { name: string; phone: string };
  };
  pickup?: {
    id: string;
    status: string;
    volunteer?: { name: string; phone: string } | null;
  } | null;
}

export default function RecipientDashboard() {
  const { user, loadingUser, t } = useApp();
  const router = useRouter();
  const [listings, setListings] = useState<PublicListing[]>([]);
  const [myRequests, setMyRequests] = useState<MyRequest[]>([]);
  const [category, setCategory] = useState("ALL");
  const [dietaryType, setDietaryType] = useState("ALL");
  const [maxDistance, setMaxDistance] = useState("ALL");
  const [gpsLocation, setGpsLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [portionInputs, setPortionInputs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadData = useCallback(async () => {
    const params = new URLSearchParams({
      category,
      dietaryType,
      lat: String(gpsLocation?.lat ?? 12.9784),
      lng: String(gpsLocation?.lng ?? 77.6408),
    });
    const [lRes, rRes] = await Promise.all([
      fetch(`/api/listings?${params.toString()}`),
      fetch("/api/requests"),
    ]);
    if (lRes.ok) {
      const ld = await lRes.json();
      setListings(ld.listings || []);
    }
    if (rRes.ok) {
      const rd = await rRes.json();
      setMyRequests(rd.requests || []);
    }
  }, [category, dietaryType, gpsLocation]);

  useEffect(() => {
    if (!loadingUser && (!user || (user.role !== "RECIPIENT" && user.role !== "ADMIN"))) {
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

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setErr("GPS is not supported by this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setMsg("Using your live GPS location for distance calculation.");
      },
      () => setErr("Unable to access GPS. Please allow location permission.")
    );
  };

  const handleRequest = async (listing: PublicListing) => {
    setMsg("");
    setErr("");
    const portions = Number(portionInputs[listing.id] || listing.remainingPortions);
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: listing.id,
        requestedPortions: portions,
        pickupWindow: "Within 60 mins",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to request");
      return;
    }
    setMsg(`Requested ${portions} portions of "${listing.title}"!`);
    loadData();
  };

  const handleConfirmDelivery = async (pickupId: string) => {
    const res = await fetch(`/api/pickups/${pickupId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELIVER" }),
    });
    if (res.ok) {
      setMsg("Delivery confirmed! Impact metrics updated.");
      loadData();
    }
  };

  const handleReport = async (listingId: string) => {
    const notes = window.prompt("Describe the food-safety or quantity issue:");
    if (!notes) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId, issueType: "UNSAFE_FOOD", notes }),
    });
    if (res.ok) setMsg("Safety report submitted to admin team.");
  };

  const handleRateDonation = async (requestId: string, rating: number) => {
    const feedback = window.prompt(`Optional feedback for ${rating}/5 stars:`) || "";
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, rating, feedback }),
    });
    if (res.ok) {
      setMsg("Thank you! Your rating & feedback were recorded.");
      loadData();
    }
  };

  if (loadingUser || !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        Loading NGO &amp; Recipient Portal...
      </div>
    );
  }

  const isVerified = user.organisation?.verificationStatus === "VERIFIED";
  const visibleListings =
    maxDistance === "ALL"
      ? listings
      : listings.filter((l) => l.distanceKm !== null && l.distanceKm <= Number(maxDistance));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/60 p-6 shadow-xs">
        <div>
          <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-900">
            NGO &amp; Shelter Portal
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
            {user.organisation?.organisationName || user.name}
          </h1>
          <p className="text-sm text-slate-600">
            Nearby Surplus Food &amp; Collection Portal • {user.name}
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
            isVerified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Verification: {user.organisation?.verificationStatus || "PENDING"}
        </div>
      </div>

      {!isVerified && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          Your organisation is pending admin verification. You can browse listings, and requesting
          food unlocks as soon as an admin approves your documents.
        </div>
      )}

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{err}</div>
      )}

      {/* Map Discovery */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">{t.nearbyFood}</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleUseGps}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              <Navigation className="h-3.5 w-3.5" />
              {gpsLocation ? "GPS Active" : "Use My GPS"}
            </button>
            <select
              value={maxDistance}
              onChange={(e) => setMaxDistance(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">Any Distance</option>
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
              <option value="25">Within 25 km</option>
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Categories</option>
              <option value="COOKED_MEAL">Cooked Meal</option>
              <option value="BAKERY">Bakery</option>
              <option value="PRODUCE">Produce</option>
              <option value="PACKAGED">Packaged</option>
            </select>
            <select
              value={dietaryType}
              onChange={(e) => setDietaryType(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Dietary</option>
              <option value="VEG">Veg</option>
              <option value="VEGAN">Vegan</option>
              <option value="NON_VEG">Non-Veg</option>
            </select>
          </div>
        </div>

        <FoodMap listings={visibleListings} userLocation={gpsLocation} />

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {visibleListings.length === 0 ? (
            <p className="text-sm text-slate-500">No matching surplus listings available right now.</p>
          ) : (
            visibleListings.map((l) => (
              <div key={l.id} className="overflow-hidden rounded-xl border border-slate-200">
                {l.photoUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={l.photoUrl} alt={l.title} className="h-36 w-full object-cover" />
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900">{l.title}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {l.areaName} {l.distanceKm !== null ? `(~${l.distanceKm} km)` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                      {l.remainingPortions} portions
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-600">
                    <span className="rounded bg-slate-100 px-2 py-0.5">{l.dietaryType}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5">
                      Storage: {l.storageCondition}
                    </span>
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-900">
                      Allergens: {l.allergens}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={l.remainingPortions}
                      value={portionInputs[l.id] ?? String(l.remainingPortions)}
                      onChange={(e) =>
                        setPortionInputs((p) => ({ ...p, [l.id]: e.target.value }))
                      }
                      className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    />
                    <button
                      disabled={!isVerified}
                      onClick={() => handleRequest(l)}
                      className="flex-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                    >
                      {t.requestFood}
                    </button>
                    <button
                      onClick={() => handleReport(l.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      title={t.reportIssue}
                    >
                      <AlertTriangle className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* My Requests */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">{t.myRequests}</h2>
        <div className="mt-4 space-y-3">
          {myRequests.length === 0 ? (
            <p className="text-sm text-slate-500">You have not requested any donations yet.</p>
          ) : (
            myRequests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {r.listing?.title} ({r.requestedPortions} portions)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Status: <strong>{r.status}</strong> • Pickup: {r.pickup?.status || "N/A"}
                  </p>
                  {r.listing?.exactAddress && (
                    <p className="mt-1 text-xs font-semibold text-emerald-800">
                      Exact Address: {r.listing.exactAddress} • Donor: {r.listing.donor.phone}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {r.listing?.exactAddress && r.listing?.donor?.phone && (
                    <a
                      href={getWhatsAppUrl(
                        r.listing.donor.phone,
                        `Hello ${r.listing.donor.name}, we are on the way to collect "${r.listing.title}" (${r.requestedPortions} portions) via Hasuvu.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp Donor
                    </a>
                  )}
                  {r.pickup && r.pickup.status !== "DELIVERED" && r.status === "ACCEPTED" && (
                    <button
                      onClick={() => handleConfirmDelivery(r.pickup!.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t.confirmDelivery}
                    </button>
                  )}
                  {(r.status === "COMPLETED" || r.pickup?.status === "DELIVERED") && (
                    <>
                      <a
                        href={`/api/certificate?requestId=${r.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        <Award className="h-3.5 w-3.5" />
                        Certificate
                      </a>
                      {r.rating ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />
                          {r.rating}/5
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1">
                          <span className="text-[11px] font-medium text-slate-600">Rate:</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => handleRateDonation(r.id, star)}
                              className="text-slate-300 hover:text-amber-500"
                              title={`Rate ${star} stars`}
                            >
                              <Star className="h-3.5 w-3.5 fill-current" />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
