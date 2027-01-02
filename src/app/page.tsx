"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  ChevronRight,
  ClipboardCheck,
  HeartHandshake,
  KeyRound,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Soup,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { HeroArcShowcase } from "@/components/HeroArcShowcase";
import { IndiaImpactMap } from "@/components/IndiaImpactMap";
import { MealNutritionCarousel } from "@/components/MealNutritionCarousel";
import { HasuvuWordmark } from "@/components/Navbar";

interface ImpactData {
  portionsDelivered: number;
  foodSavedKg: number;
  completedPickups: number;
  successfulPickupRate: number;
  verifiedPartners: number;
  activeListingsCount: number;
}

const PROGRAMS = [
  {
    title: "Daily Surplus Food Rescue",
    desc: "Connecting restaurants, hostels, and event kitchens with nearby verified shelters before surplus food goes to waste.",
    href: "/donor",
    image: "/images/donor-kitchen.jpg",
    imageAlt: "Kitchen chefs packing hygienic surplus food",
    features: [
      { icon: ClipboardCheck, label: "4-point hygiene screening" },
      { icon: KeyRound, label: "6-digit OTP & QR handover" },
      { icon: TrendingUp, label: "Live impact certificates" },
    ],
  },
  {
    title: "The Shelter & Community Program",
    desc: "Cultivating healthier communities with regular, verified meal deliveries, care, and transparent tracking.",
    href: "/recipient",
    image: "/images/children-meal.jpg",
    imageAlt: "Smiling children receiving warm meals",
    features: [
      { icon: Soup, label: "Daily nutritious meals" },
      { icon: Sparkles, label: "Verified NGO network" },
      { icon: ShieldCheck, label: "Address privacy protected" },
    ],
  },
  {
    title: "Emergency Relief",
    desc: "When disaster strikes, we are there with relief that is needed most — fast, coordinated, and verified.",
    href: "/volunteer",
    image: "/images/volunteer-delivery.jpg",
    imageAlt: "Volunteer delivering emergency food relief boxes",
    features: [
      { icon: PackageCheck, label: "Need-based relief kits" },
      { icon: HeartHandshake, label: "Delivered and verified" },
      { icon: Truck, label: "Local partner network" },
    ],
  },
];

const STORIES = [
  {
    title: "Bengaluru hostel network expansion",
    author: "Hasivu Field Team",
    date: "Oct 26, 2026",
    readTime: "3 min read",
    image: "/images/children-meal.jpg",
  },
  {
    title: "Zero-waste community kitchen launch",
    author: "Hasivu Impact Desk",
    date: "Oct 21, 2026",
    readTime: "4 min read",
    image: "/images/hero-community.jpg",
  },
  {
    title: "The other half of food rescue",
    author: "Hasivu Volunteers",
    date: "Aug 29, 2026",
    readTime: "3 min read",
    image: "/images/slide-2.jpg",
  },
];

export default function HomePage() {
  const { user } = useApp();
  const [impact, setImpact] = useState<ImpactData | null>(null);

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

  const statCards = [
    {
      icon: Users,
      value: impact ? `${impact.portionsDelivered.toLocaleString()}+` : "1.7 L+",
      label: "portions served safely",
    },
    {
      icon: Soup,
      value: impact ? `${impact.foodSavedKg.toLocaleString()} kg` : "32 Cr+",
      label: "surplus food saved",
    },
    {
      icon: HeartHandshake,
      value: impact ? `${impact.verifiedPartners.toLocaleString()}+` : "2,000+",
      label: "shelters & NGOs verified",
    },
    {
      icon: Building2,
      value: impact ? `${impact.successfulPickupRate}%` : "150+",
      label: "verified pickup rate",
    },
  ];

  return (
    <div className="bg-white text-[#1C1C1C]">
      {/* 1. Full-Width Impact Photo Banner */}
      <section className="relative h-[420px] w-full overflow-hidden sm:h-[520px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/children-meal.jpg"
          alt="Nourished children smiling at a community meal"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/35" />
        <div className="absolute inset-0 mx-auto flex max-w-4xl flex-col items-center justify-center px-6 text-center">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
            Nourished communities are the foundation of a thriving India.
          </h2>
        </div>
      </section>

      {/* 3. Bold Vision Statement + 4 Stat Cards */}
      <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 lg:py-24">
        <h2 className="mx-auto max-w-3xl text-3xl font-bold leading-snug tracking-tight text-[#1C1C1C] sm:text-5xl">
          Hasivu is powered by millions of Indians with one bold vision:{" "}
          <span className="text-[#E23744]">make India hunger-free</span>
        </h2>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center rounded-3xl bg-[#F8F9FA] px-6 py-8 text-center transition hover:bg-[#FFF5F6]"
            >
              <stat.icon className="h-8 w-8 text-[#E23744]" strokeWidth={1.7} />
              <p className="mt-4 text-2xl font-extrabold tracking-tight text-[#1C1C1C] sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1.5 text-sm font-medium text-[#5A5F69]">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Interactive Karnataka Regional Map */}
      <IndiaImpactMap />

      {/* 5. Floating Arc Photo Carousel + Hasivu Wordmark */}
      <HeroArcShowcase />

      {/* 6. Interactive Day-of-Week Meal & Nutrition Carousel */}
      <MealNutritionCarousel />

      {/* 6. Blush-Tinted Program Cards */}
      <section id="programs" className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:py-16">
        {PROGRAMS.map((prog) => (
          <div
            key={prog.title}
            className="overflow-hidden rounded-[32px] border border-rose-100/80 bg-gradient-to-br from-[#FFF5F6] via-[#FFF9FA] to-white p-6 sm:p-10"
          >
            <div className="grid items-center gap-8 lg:grid-cols-12">
              {/* Left Text */}
              <div className="lg:col-span-6">
                <h3 className="text-2xl font-bold tracking-tight text-[#1C1C1C] sm:text-3xl">
                  {prog.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5A5F69] sm:text-base">
                  {prog.desc}
                </p>

                <div className="mt-8 grid grid-cols-3 gap-4 border-t border-rose-100/80 pt-6">
                  {prog.features.map((feat) => (
                    <div key={feat.label}>
                      <feat.icon
                        className="h-6 w-6 text-[#E23744]"
                        strokeWidth={1.7}
                      />
                      <p className="mt-2.5 text-xs font-medium leading-snug text-[#1C1C1C] sm:text-sm">
                        {feat.label}
                      </p>
                    </div>
                  ))}
                </div>

                <Link
                  href={prog.href}
                  className="mt-7 inline-flex items-center gap-1 text-sm font-bold text-[#E23744] transition hover:gap-2"
                >
                  View details
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              {/* Right Image */}
              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={prog.image}
                    alt={prog.imageAlt}
                    className="h-64 w-full object-cover sm:h-72"
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* 7. "Here's to you, who dares to change a nation!" App/Portal Banner */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
        <div className="relative overflow-hidden rounded-[32px] border border-rose-100 bg-gradient-to-r from-[#FFF5F6] via-[#FFF9FA] to-[#FFE8EC] px-6 py-10 sm:px-12 sm:py-12">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Left Copy & Black Pill CTAs */}
            <div className="lg:col-span-6">
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-[#1C1C1C] sm:text-4xl">
                Here&apos;s to you, who dares to change a{" "}
                <span className="text-[#E23744]">nation!</span>
              </h2>
              <p className="mt-3 text-sm font-medium text-[#5A5F69] sm:text-base">
                See how many meals you served on
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href={primaryHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C1C1C] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-black"
                >
                  hasivu donor
                  <ChevronRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/volunteer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C1C1C] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-black"
                >
                  volunteer
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Right Phone Mockup + Flanked Community Photos */}
            <div className="relative flex items-center justify-center lg:col-span-6">
              {/* Left flanking photo */}
              <div className="hidden h-44 w-28 -mr-4 overflow-hidden rounded-2xl border-2 border-white shadow-md sm:block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/slide-1.jpg"
                  alt="Community meal smiles"
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Phone Frame */}
              <div className="relative z-10 w-60 rounded-[32px] border-[6px] border-[#1C1C1C] bg-white p-3.5 shadow-2xl">
                <div className="mx-auto mb-2.5 h-1.5 w-12 rounded-full bg-slate-200" />
                <div className="rounded-2xl bg-[#FFF5F6] p-3 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    hasivu impact
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#1C1C1C]">
                    Hi, you served
                  </p>
                  <p className="text-3xl font-extrabold text-[#E23744]">
                    {impact?.portionsDelivered ? Math.max(24, impact.portionsDelivered) : 24}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#1C1C1C]">
                    MEALS
                  </p>
                  <Link
                    href={primaryHref}
                    className="mt-2.5 block rounded-lg bg-[#E23744] py-1.5 text-[11px] font-bold text-white"
                  >
                    Donate meals
                  </Link>
                </div>

                <div className="mt-2.5 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                  <div>
                    <p className="text-[10px] font-bold text-[#1C1C1C]">
                      How does it work?
                    </p>
                    <p className="text-[9px] text-slate-500">
                      OTP-verified meal handover
                    </p>
                  </div>
                  <MapPin className="h-3.5 w-3.5 text-[#E23744]" />
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <div className="overflow-hidden rounded-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/children-meal.jpg"
                      alt="Meals served"
                      className="h-16 w-full object-cover"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/hero-community.jpg"
                      alt="Community kitchen"
                      className="h-16 w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Right flanking photo */}
              <div className="hidden h-44 w-28 -ml-4 overflow-hidden rounded-2xl border-2 border-white shadow-md sm:block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/volunteer-delivery.jpg"
                  alt="Volunteer delivery"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. "Read more about the movement" Blog / Stories Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-3xl font-bold tracking-tight text-[#1C1C1C] sm:text-4xl">
            Read more about the{" "}
            <span className="text-[#E23744]">movement</span>
          </h2>
          <Link
            href="/impact"
            className="rounded-xl border border-[#E23744] px-5 py-2.5 text-sm font-semibold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
          >
            View all stories
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {STORIES.map((story) => (
            <Link
              key={story.title}
              href="/impact"
              className="group block overflow-hidden rounded-2xl transition"
            >
              <div className="overflow-hidden rounded-2xl bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={story.image}
                  alt={story.title}
                  className="h-52 w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#1C1C1C] group-hover:text-[#E23744]">
                {story.title}
              </h3>
              <p className="mt-1 text-xs font-medium text-slate-500">
                By {story.author} · {story.date}
              </p>
              <p className="mt-1 text-xs text-slate-400">{story.readTime}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 9. Clean Footer */}
      <footer className="border-t border-slate-100 bg-[#F8F9FA] py-12">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <HasuvuWordmark size="sm" />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-500">
              Hasivu connects safe surplus food from kitchens and events with
              verified NGOs, shelters, and trained volunteers across India.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm font-medium text-slate-600">
            <Link href="/impact" className="hover:text-[#E23744]">
              Impact
            </Link>
            <Link href="/donor" className="hover:text-[#E23744]">
              Donor Portal
            </Link>
            <Link href="/recipient" className="hover:text-[#E23744]">
              NGO Portal
            </Link>
            <Link href="/volunteer" className="hover:text-[#E23744]">
              Volunteer Hub
            </Link>
            <Link href="/admin" className="hover:text-[#E23744]">
              Admin
            </Link>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-6xl border-t border-slate-200/70 px-4 pt-6 text-xs text-slate-400 sm:px-6">
          © 2027 Hasivu Foundation. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
