"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, BarChart3, CheckCircle2, Loader2, ShieldCheck, TrendingUp } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface ImpactStats {
  portionsDelivered: number;
  foodSavedKg: number;
  completedPickups: number;
  successfulPickupRate: number;
  verifiedPartners: number;
  activeListingsCount: number;
  topDonors: { name: string; portions: number; kg: number }[];
  categoryBreakdown: { category: string; portions: number }[];
}

export default function ImpactPage() {
  const { t } = useApp();
  const [data, setData] = useState<ImpactStats | null>(null);

  useEffect(() => {
    fetch("/api/impact")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        Loading Impact Analytics...
      </div>
    );
  }

  const maxCat = Math.max(1, ...data.categoryBreakdown.map((c) => c.portions));

  return (
    <div className="pb-16">
      {/* Split Impact Hero */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-emerald-50/70 via-white to-white px-4 py-12 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-900">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              Hasuvu Transparency &amp; Impact Report
            </span>
            <h1 className="mt-4 flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              <BarChart3 className="h-7 w-7 text-emerald-600" />
              {t.impactTitle}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">{t.impactSubtitle}</p>
          </div>
          <Link
            href="/register"
            className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:from-emerald-700 hover:to-teal-700"
          >
            Join the Mission →
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-8 px-4 pt-10 sm:px-6">
        {/* KPI Milestone Strip */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 border-t-4 border-t-emerald-600 bg-white p-6 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.portionsDelivered}
            </p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-700">
              {data.portionsDelivered}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 border-t-4 border-t-teal-600 bg-white p-6 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.foodSavedKg}
            </p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-700">
              {data.foodSavedKg} kg
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 border-t-4 border-t-amber-500 bg-white p-6 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.successfulPickups}
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {data.successfulPickupRate}%
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 border-t-4 border-t-slate-800 bg-white p-6 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.verifiedPartners}
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {data.verifiedPartners}
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top Donors Leaderboard */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <Award className="h-5 w-5 text-amber-500" />
              {t.topDonors}
            </h2>
            <div className="mt-4 space-y-3">
              {data.topDonors.length === 0 ? (
                <p className="text-sm text-slate-500">{t.noImpactYet}</p>
              ) : (
                data.topDonors.map((d, i) => (
                  <div
                    key={d.name}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                        #{i + 1}
                      </span>
                      <span className="font-semibold text-slate-900">{d.name}</span>
                    </div>
                    <span className="text-xs font-bold text-emerald-700">
                      {d.portions} portions ({d.kg} kg)
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Category Breakdown */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <TrendingUp className="h-5 w-5 text-emerald-600" />
              {t.categoryBreakdown}
            </h2>
            <div className="mt-4 space-y-4">
              {data.categoryBreakdown.length === 0 ? (
                <p className="text-sm text-slate-500">{t.noImpactYet}</p>
              ) : (
                data.categoryBreakdown.map((c) => {
                  const pct = Math.round((c.portions / maxCat) * 100);
                  return (
                    <div key={c.category}>
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{c.category}</span>
                        <span>{c.portions} portions</span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900">
              <p className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                100% Traceable Handover Verification
              </p>
              <p className="mt-1">
                Every portion counted above was verified with a 6-digit OTP/QR handover and
                confirmed by the receiving NGO.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
