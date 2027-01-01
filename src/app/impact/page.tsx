"use client";

import React, { useEffect, useState } from "react";
import { Award, BarChart3, Loader2, TrendingUp } from "lucide-react";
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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/60 p-6 shadow-xs">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <BarChart3 className="h-6 w-6 text-emerald-600" />
          {t.impactTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.impactSubtitle}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.portionsDelivered}
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            {data.portionsDelivered}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.foodSavedKg}
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            {data.foodSavedKg} kg
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.successfulPickups}
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {data.successfulPickupRate}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.verifiedPartners}
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {data.verifiedPartners}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Donors Leaderboard */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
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
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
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
                        className="h-full rounded-full bg-emerald-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
