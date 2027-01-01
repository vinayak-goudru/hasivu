"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  KeyRound,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { HeroSlider } from "@/components/HeroSlider";

interface ImpactData {
  portionsDelivered: number;
  foodSavedKg: number;
  completedPickups: number;
  successfulPickupRate: number;
  verifiedPartners: number;
  activeListingsCount: number;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: "Step 1",
    title: "REGISTRATION",
    desc: "Restaurants, hotels, hostels, NGOs, and volunteers create role-based accounts on Hasuvu. Recipient organisations submit verification details for admin approval.",
  },
  {
    step: "Step 2",
    title: "RESERVE THE PICKUP SLOT",
    desc: "Once registered, donors publish surplus food with portion counts, allergens, hygiene screening, and collection deadlines. Verified NGOs reserve a pickup slot for needed portions.",
  },
  {
    step: "Step 3",
    title: "PICKUP THE FOOD",
    desc: "After donor acceptance, the exact pickup address unlocks. A volunteer or NGO representative collects the food on-site using a 6-digit handover OTP.",
  },
  {
    step: "Step 4",
    title: "SERVE THE FOOD",
    desc: "The NGO distributes the safe, freshly packed meals to people in need, confirms delivery, and updates live community impact metrics.",
  },
];

export default function HomePage() {
  const { t, user } = useApp();
  const [impact, setImpact] = useState<ImpactData | null>(null);

  useEffect(() => {
    fetch("/api/impact")
      .then((r) => r.json())
      .then(setImpact)
      .catch(() => {});
  }, []);

  const dashboardHref =
    user?.role === "DONOR"
      ? "/donor"
      : user?.role === "RECIPIENT"
        ? "/recipient"
        : user?.role === "VOLUNTEER"
          ? "/volunteer"
          : user?.role === "ADMIN"
            ? "/admin"
            : "/register";

  return (
    <div className="pb-16">
      {/* Image Banner Slider */}
      <HeroSlider />

      {/* Editorial Hero */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-emerald-50/80 via-white to-white px-4 py-14 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-amber-50 px-4 py-1.5 text-xs font-bold text-amber-900 shadow-2xs">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            <span>Hasuvu • Share Food. Stop Hunger.</span>
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            {t.heroTitle}
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {t.heroSubtitle}
          </p>

          {/* Trust Pills */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 shadow-2xs">
              <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
              Mandatory Hygiene Checklist
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 shadow-2xs">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              Address Masked Until Accepted
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 shadow-2xs">
              <KeyRound className="h-3.5 w-3.5 text-amber-600" />
              6-Digit OTP Handover
            </span>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:from-emerald-700 hover:to-teal-700"
            >
              {user ? t.dashboard : t.getStarted}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              {t.login}
            </Link>
          </div>

          <p className="mx-auto mt-8 max-w-2xl rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-3 text-xs text-amber-900 shadow-2xs">
            <strong className="font-bold">Core Principle:</strong> {t.safetyNotice}
          </p>
        </div>
      </section>

      {/* Live Impact Metrics */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 border-t-4 border-t-emerald-600 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.portionsDelivered}
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-emerald-700">
              {impact ? impact.portionsDelivered : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">Recipient-confirmed meals</p>
          </div>

          <div className="rounded-2xl border border-slate-200 border-t-4 border-t-teal-600 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.foodSavedKg}
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-emerald-700">
              {impact ? `${impact.foodSavedKg} kg` : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">Verified redistributed weight</p>
          </div>

          <div className="rounded-2xl border border-slate-200 border-t-4 border-t-amber-500 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.successfulPickups}
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              {impact ? `${impact.successfulPickupRate}%` : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">Completed vs accepted requests</p>
          </div>

          <div className="rounded-2xl border border-slate-200 border-t-4 border-t-slate-800 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.verifiedPartners}
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              {impact ? impact.verifiedPartners : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {impact ? `${impact.activeListingsCount} active listings now` : "Approved NGOs & donors"}
            </p>
          </div>
        </div>
      </section>

      {/* How Does It Work — Vertical Timeline */}
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            <span className="border-b-4 border-amber-500 pb-1">How</span> does it work?
          </h2>
          <p className="mx-auto mt-5 max-w-3xl text-sm leading-relaxed text-slate-600">
            Both restaurants/donors and NGOs register on Hasuvu to connect directly with each
            other. The platform helps surplus food providers and verified non-governmental
            organisations collaborate seamlessly — reducing food waste and delivering safe meals to
            those in need.
          </p>
        </div>

        <div className="mt-10 space-y-0">
          {HOW_IT_WORKS_STEPS.map((item, idx) => {
            const isLast = idx === HOW_IT_WORKS_STEPS.length - 1;
            return (
              <div key={item.step} className="flex gap-5 sm:gap-7">
                {/* Circle & Connector Line */}
                <div className="flex flex-col items-center">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-xs font-extrabold text-white shadow-md ring-4 ring-emerald-50">
                    {item.step}
                  </div>
                  {!isLast && <div className="h-14 w-0.5 bg-emerald-600/40 sm:h-12" />}
                </div>

                {/* Step Content Card */}
                <div className="mb-5 flex-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:shadow-sm">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-emerald-800">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Food Safety, Privacy & Categories */}
      <section className="mx-auto mt-8 max-w-6xl px-4 py-6 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Food Safety &amp; Compliance Controls
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Mandatory Screening:</strong> Listings cannot be published without
                  confirming hygienic preparation, safe storage, clean packaging, and valid time
                  window.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Automatic Expiry:</strong> Listings past their collection deadline
                  automatically expire so unsafe food is never claimed.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Address Privacy:</strong> Only approximate area and distance appear
                  publicly; exact pickup addresses unlock only after donor acceptance.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <MapPin className="h-5 w-5 text-emerald-600" />
              Supported Food Categories &amp; Storage
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Designed for commercial kitchens, hostels, events, and bakeries with clear allergen
              and dietary tagging.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-bold text-slate-900">Cooked Meals</p>
                <p className="mt-0.5 text-slate-600">Rice, sambar, chapati, curries</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-bold text-slate-900">Bakery Items</p>
                <p className="mt-0.5 text-slate-600">Sealed breads, buns, dry items</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-bold text-slate-900">Fresh Produce</p>
                <p className="mt-0.5 text-slate-600">Uncut fruits &amp; vegetables</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-bold text-slate-900">Packaged Food</p>
                <p className="mt-0.5 text-slate-600">Unopened within use-by date</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-700">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">Veg / Vegan / Non-Veg</span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-900">Hot / Chilled / Ambient</span>
              <span className="rounded-full bg-slate-100 px-3 py-1">Allergen Declarations</span>
            </div>
          </div>
        </div>
      </section>

      {/* Stakeholder Roles */}
      <section className="mx-auto mt-4 max-w-6xl px-4 py-6 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900">Four Dedicated Role Portals</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Building2 className="h-4 w-4 text-emerald-600" />
                Food Donors
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Create listings, review incoming NGO requests, approve partial claims, and share
                the 6-digit handover OTP.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Users className="h-4 w-4 text-emerald-600" />
                Verified NGOs
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Filter nearby donations on OpenStreetMap, request portions matching shelter
                capacity, and confirm receipt.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Truck className="h-4 w-4 text-emerald-600" />
                Volunteers
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Claim open pickups, open map navigation, verify OTP at donor pickup, and mark
                deliveries complete.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Platform Admin
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Verify NGO registrations, resolve safety reports, manage accounts, inspect audit
                logs, and export CSV/HTML reports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <section className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
        <footer className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500">
          <span>Hasuvu (ಹಸಿವು) • Surplus Food Redistribution Platform</span>
          <div className="flex gap-4">
            <Link href="/login" className="hover:text-slate-800">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-slate-800">
              Register
            </Link>
            <a href="/about.html" className="hover:text-slate-800">
              Static Overview
            </a>
          </div>
        </footer>
      </section>
    </div>
  );
}
