"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Loader2, MessageCircle, Navigation, Truck } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { getWhatsAppUrl } from "@/lib/client-helpers";

interface PickupItem {
  id: string;
  volunteerId: string | null;
  pickupWindow: string;
  status: string;
  request: {
    requestedPortions: number;
    recipient: {
      name: string;
      phone: string;
      organisation?: { organisationName: string; address: string; areaName: string } | null;
    };
    listing: {
      id: string;
      title: string;
      areaName: string;
      exactAddress: string;
      latitude: number;
      longitude: number;
      donor: { name: string; phone: string };
    };
  };
}

export default function VolunteerDashboard() {
  const { user, loadingUser, t } = useApp();
  const router = useRouter();
  const [pickups, setPickups] = useState<PickupItem[]>([]);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadPickups = useCallback(async () => {
    const res = await fetch("/api/pickups");
    if (res.ok) {
      const data = await res.json();
      setPickups(data.pickups || []);
    }
  }, []);

  useEffect(() => {
    if (!loadingUser && (!user || (user.role !== "VOLUNTEER" && user.role !== "ADMIN"))) {
      router.push("/login");
    } else if (user) {
      const id = setTimeout(() => {
        void loadPickups();
      }, 0);
      const poll = setInterval(() => {
        void loadPickups();
      }, 15000);
      return () => {
        clearTimeout(id);
        clearInterval(poll);
      };
    }
  }, [user, loadingUser, router, loadPickups]);

  const handleAction = async (id: string, action: string, otp?: string) => {
    setMsg("");
    setErr("");
    const res = await fetch(`/api/pickups/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, otp }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Action failed");
      return;
    }
    setMsg(`Pickup updated (${action})!`);
    loadPickups();
  };

  if (loadingUser || !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        Loading Volunteer Dispatch...
      </div>
    );
  }

  const openPickups = pickups.filter((p) => !p.volunteerId && p.status === "SCHEDULED");
  const myPickups = pickups.filter((p) => p.volunteerId === user.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 via-white to-sky-50/60 p-6 shadow-xs">
        <span className="inline-block rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sky-900">
          Volunteer Dispatch
        </span>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">{user.name}</h1>
        <p className="text-sm text-slate-600">Volunteer Pickup &amp; OTP Delivery Dispatch</p>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{err}</div>
      )}

      {/* Open Pickups */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">{t.availablePickups}</h2>
        <div className="mt-4 space-y-3">
          {openPickups.length === 0 ? (
            <p className="text-sm text-slate-500">No unclaimed pickups right now.</p>
          ) : (
            openPickups.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {p.request?.listing?.title} ({p.request?.requestedPortions} portions)
                  </p>
                  <p className="text-xs text-slate-600">
                    From: {p.request?.listing?.areaName} → To:{" "}
                    {p.request?.recipient?.organisation?.organisationName ||
                      p.request?.recipient?.name}
                  </p>
                </div>
                <button
                  onClick={() => handleAction(p.id, "CLAIM")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Truck className="h-3.5 w-3.5" />
                  {t.claimPickup}
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* My Assigned Pickups */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">{t.myPickups}</h2>
        <div className="mt-4 space-y-4">
          {myPickups.length === 0 ? (
            <p className="text-sm text-slate-500">No assigned pickups yet.</p>
          ) : (
            myPickups.map((p) => (
              <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">
                      {p.request?.listing?.title} ({p.request?.requestedPortions} portions)
                    </p>
                    <p className="mt-1 text-xs text-slate-700">
                      <strong>Pickup:</strong> {p.request?.listing?.exactAddress} (
                      {p.request?.listing?.donor?.phone})
                    </p>
                    <p className="mt-0.5 text-xs text-slate-700">
                      <strong>Deliver to:</strong>{" "}
                      {p.request?.recipient?.organisation?.organisationName ||
                        p.request?.recipient?.name}{" "}
                      — {p.request?.recipient?.organisation?.address} (
                      {p.request?.recipient?.phone})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {p.request?.listing?.donor?.phone && (
                      <a
                        href={getWhatsAppUrl(
                          p.request.listing.donor.phone,
                          `Hello ${p.request.listing.donor.name}, I am the Hasuvu volunteer picking up "${p.request.listing.title}".`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Donor
                      </a>
                    )}
                    {p.request?.recipient?.phone && (
                      <a
                        href={getWhatsAppUrl(
                          p.request.recipient.phone,
                          `Hello, I am the Hasuvu volunteer delivering "${p.request?.listing?.title}" (${p.request.requestedPortions} portions).`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        NGO
                      </a>
                    )}
                    {p.request?.listing && (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${p.request.listing.latitude}&mlon=${p.request.listing.longitude}#map=16/${p.request.listing.latitude}/${p.request.listing.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Navigation className="h-3.5 w-3.5 text-emerald-600" />
                        Map
                      </a>
                    )}
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                      {p.status}
                    </span>
                  </div>
                </div>

                {p.status === "SCHEDULED" && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                    <KeyRound className="h-4 w-4 text-amber-600" />
                    <input
                      value={otpInputs[p.id] || ""}
                      onChange={(e) =>
                        setOtpInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="Enter 6-digit Donor OTP"
                      className="w-48 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono"
                    />
                    <button
                      onClick={() => handleAction(p.id, "VERIFY_OTP", otpInputs[p.id])}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      {t.confirmPickupOtp}
                    </button>
                  </div>
                )}

                {p.status === "PICKED_UP" && (
                  <div className="mt-3 flex justify-end border-t border-slate-200 pt-3">
                    <button
                      onClick={() => handleAction(p.id, "DELIVER")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t.confirmDelivery}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
