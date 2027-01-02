"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  ChevronDown,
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
    desc: "After donor acceptance, the exact pickup address unlocks. A volunteer or NGO representative collects the food on-site using a 6-digit handover OTP or QR code.",
  },
  {
    step: "Step 4",
    title: "SERVE THE FOOD",
    desc: "The NGO distributes the safe, freshly packed meals to people in need, confirms delivery, rates the handover, and updates live community impact metrics.",
  },
];

const FAQS = [
  {
    q: "How does Hasuvu ensure surplus food is safe to eat?",
    a: "Every donor must complete a mandatory 4-point hygiene, storage-temperature, packaging, and collection-window checklist before publishing. Listings automatically expire after their collection deadline.",
  },
  {
    q: "Who can request and receive food on Hasuvu?",
    a: "Only NGOs, shelters, and community kitchens whose registration documents have been verified and approved by a Hasuvu administrator can request surplus food.",
  },
  {
    q: "How is pickup handover verified and tracked?",
    a: "Once a donor accepts a request, a unique 6-digit OTP and scannable QR code are generated. The volunteer or NGO must verify that OTP on-site at collection before marking the meal delivered.",
  },
  {
    q: "Do donors receive an impact record or certificate?",
    a: "Yes. After every verified delivery, both the donor and NGO can open and print a Certificate of Surplus Food Impact with verified portions and kilograms saved.",
  },
];

const PORTION_PRESETS = [
  { portions: "25", label: "Small Batch", impact: "Feeds ~25 people at a local shelter" },
  { portions: "50", label: "Medium Batch", impact: "Feeds ~50 residents or students" },
  { portions: "100", label: "Large Event", impact: "Supports a full community kitchen meal" },
  { portions: "200+", label: "Hostel / Banquet", impact: "Supports multiple verified shelters" },
];

export default function HomePage() {
  const { t, user } = useApp();
  const [impact, setImpact] = useState<ImpactData | null>(null);
  const [actionMode, setActionMode] = useState<"DONATE" | "RECEIVE">("DONATE");
  const [selectedPreset, setSelectedPreset] = useState(PORTION_PRESETS[1]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    fetch("/api/impact")
      .then((r) => r.json())
      .then(setImpact)
      .catch(() => {});
  }, []);

  const primaryHref = user
    ? user.role === "DONOR"
      ? "/donor"
      : user.role === "RECIPIENT"
        ? "/recipient"
        : user.role === "VOLUNTEER"
          ? "/volunteer"
          : "/admin"
    : "/register";

  return (
    <div className="pb-16">
      {/* Banner Carousel */}
      <HeroSlider />

      {/* Feeding-India-Inspired Split Hero & Action Card */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-emerald-50/70 via-white to-white px-4 py-12 sm:px-6 lg:py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
          {/* Left Column: Mission & Trust */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-900">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              <span>Hasuvu • Share Food. Stop Hunger.</span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              {t.heroTitle}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {t.heroSubtitle}
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5 text-xs font-semibold text-slate-700">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 shadow-2xs">
                <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
                Mandatory Hygiene Checklist
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 shadow-2xs">
                <Lock className="h-3.5 w-3.5 text-emerald-600" />
                Address Privacy Protected
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 shadow-2xs">
                <Award className="h-3.5 w-3.5 text-amber-600" />
                Printable Impact Certificates
              </span>
            </div>

            <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
              <strong className="font-bold">Core Principle:</strong> {t.safetyNotice}
            </div>
          </div>

          {/* Right Column: Interactive Conversion Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-teal-500 to-amber-500" />
              <div className="p-6 sm:p-7">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setActionMode("DONATE")}
                    className={`rounded-lg py-2 text-xs font-bold transition ${
                      actionMode === "DONATE"
                        ? "bg-white text-emerald-800 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Donate Surplus Food
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionMode("RECEIVE")}
                    className={`rounded-lg py-2 text-xs font-bold transition ${
                      actionMode === "RECEIVE"
                        ? "bg-white text-emerald-800 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    NGO / Volunteer
                  </button>
                </div>

                {actionMode === "DONATE" ? (
                  <div className="mt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Estimated Surplus Portions
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                      {PORTION_PRESETS.map((p) => (
                        <button
                          key={p.portions}
                          type="button"
                          onClick={() => setSelectedPreset(p)}
                          className={`rounded-xl border px-3 py-2.5 text-left transition ${
                            selectedPreset.portions === p.portions
                              ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <span className="block text-sm font-extrabold">{p.portions} Meals</span>
                          <span className="block text-[11px] text-slate-500">{p.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-4 rounded-xl bg-emerald-50/80 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                      <strong>Impact:</strong> {selectedPreset.impact}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-2.5 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">
                      Verified NGOs, Shelters &amp; Volunteers
                    </p>
                    <p>
                      Discover nearby surplus food on OpenStreetMap using live GPS, reserve portions
                      in seconds, and complete safe OTP/QR handovers.
                    </p>
                  </div>
                )}

                <div className="mt-6 space-y-2.5">
                  <Link
                    href={primaryHref}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:from-emerald-700 hover:to-teal-700"
                  >
                    {user
                      ? `Open ${t.dashboard}`
                      : actionMode === "DONATE"
                        ? "List Surplus Food Now"
                        : "Join as NGO or Volunteer"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  {!user && (
                    <Link
                      href="/login"
                      className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Already registered? {t.login}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bold Impact Milestone Strip */}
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
      <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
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
                <div className="flex flex-col items-center">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-xs font-extrabold text-white shadow-md ring-4 ring-emerald-50">
                    {item.step}
                  </div>
                  {!isLast && <div className="h-14 w-0.5 bg-emerald-600/40 sm:h-12" />}
                </div>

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

      {/* Food Safety, Transparency & Categories */}
      <section className="mx-auto mt-6 max-w-6xl px-4 py-6 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Food Safety &amp; Transparency Controls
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
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>OTP &amp; QR Handover:</strong> Every pickup is verified on-site with a
                  6-digit OTP and scannable QR code before delivery confirmation.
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
          </div>
        </div>
      </section>

      {/* Stakeholder Roles */}
      <section className="mx-auto mt-2 max-w-6xl px-4 py-6 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900">Four Dedicated Role Portals</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Building2 className="h-4 w-4 text-emerald-600" />
                Food Donors
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Create listings, save recurring slots, approve partial claims, and share handover
                OTP/QR codes.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Users className="h-4 w-4 text-emerald-600" />
                Verified NGOs
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Filter nearby donations on OpenStreetMap with live GPS, request portions, and rate
                deliveries.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Truck className="h-4 w-4 text-emerald-600" />
                Volunteers
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Claim open pickups, coordinate via WhatsApp &amp; map navigation, verify OTP, and
                confirm delivery.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Platform Admin
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Verify NGO registrations, resolve safety reports, inspect audit logs, and export
                CSV/HTML reports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs Accordion (Feeding India Style) */}
      <section className="mx-auto mt-4 max-w-4xl px-4 py-6 sm:px-6">
        <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900">
          Frequently Asked Questions
        </h2>
        <div className="mt-6 space-y-3">
          {FAQS.map((item, i) => {
            const isOpen = openFaq === i;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-slate-900 hover:bg-slate-50"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-3.5 text-sm leading-relaxed text-slate-600">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <section className="mx-auto mt-6 max-w-6xl px-4 sm:px-6">
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500">
          <span>Hasuvu (ಹಸಿವು) • Surplus Food Redistribution Platform</span>
          <div className="flex flex-wrap gap-4">
            <Link href="/impact" className="hover:text-slate-800">
              Impact Analytics
            </Link>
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
