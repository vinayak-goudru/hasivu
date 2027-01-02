"use client";

import React, { useState } from "react";

type RegionKey = "north" | "central" | "south" | "coastal";

interface RegionData {
  key: RegionKey;
  name: string;
  districtsLabel: string;
  mealsServed: string;
  donors: string;
  shelters: string;
  pins: { left: string; top: string; city: string }[];
}

const REGIONS: RegionData[] = [
  {
    key: "north",
    name: "North Karnataka",
    districtsLabel: "12 districts",
    mealsServed: "42,600",
    donors: "148",
    shelters: "310",
    pins: [
      { left: "73.5%", top: "7.8%", city: "Bidar" },
      { left: "58.8%", top: "16.3%", city: "Kalaburagi" },
      { left: "36%", top: "23.3%", city: "Vijayapura" },
      { left: "21%", top: "26%", city: "Belagavi" },
      { left: "70%", top: "32.1%", city: "Raichur" },
      { left: "24%", top: "44%", city: "Hubballi-Dharwad" },
      { left: "61%", top: "47%", city: "Ballari" },
    ],
  },
  {
    key: "central",
    name: "Central & Malnad",
    districtsLabel: "6 districts",
    mealsServed: "28,450",
    donors: "112",
    shelters: "245",
    pins: [
      { left: "34.4%", top: "43.3%", city: "Haveri" },
      { left: "41%", top: "57.2%", city: "Davanagere" },
      { left: "49.8%", top: "49.6%", city: "Chitradurga" },
      { left: "33.4%", top: "64.4%", city: "Shivamogga" },
      { left: "65%", top: "72.7%", city: "Tumakuru" },
    ],
  },
  {
    key: "south",
    name: "South Karnataka",
    districtsLabel: "9 districts",
    mealsServed: "86,300",
    donors: "340",
    shelters: "590",
    pins: [
      { left: "74.9%", top: "77.8%", city: "Bengaluru" },
      { left: "86%", top: "73%", city: "Kolar" },
      { left: "44.1%", top: "77.4%", city: "Hassan" },
      { left: "61%", top: "82%", city: "Mandya" },
      { left: "55.6%", top: "87.1%", city: "Mysuru" },
    ],
  },
  {
    key: "coastal",
    name: "Coastal Karnataka",
    districtsLabel: "4 districts",
    mealsServed: "31,900",
    donors: "126",
    shelters: "215",
    pins: [
      { left: "9.5%", top: "37.6%", city: "Karwar" },
      { left: "16%", top: "72.5%", city: "Udupi" },
      { left: "18.5%", top: "78.3%", city: "Mangaluru" },
      { left: "31%", top: "84%", city: "Madikeri" },
    ],
  },
];

export function IndiaImpactMap() {
  const [activeRegion, setActiveRegion] = useState<RegionKey>("south");

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-[32px] bg-[#F8F9FA] p-6 sm:p-10 lg:p-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Column: Title + Accordion Tabs */}
          <div className="lg:col-span-5">
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-[#1C1C1C] sm:text-4xl">
              We&apos;ve <span className="text-[#E23744]">reimagined</span> how food
              reaches Karnataka
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5A5F69] sm:text-base">
              Using relentless innovation to track, deliver, and verify every meal
              across all 31 districts.
            </p>

            <div className="mt-8 space-y-3">
              {REGIONS.map((region) => {
                const isActive = activeRegion === region.key;
                return (
                  <button
                    key={region.key}
                    type="button"
                    onClick={() => setActiveRegion(region.key)}
                    className={`w-full rounded-2xl border bg-white text-left transition-all ${
                      isActive
                        ? "border-slate-200 shadow-sm"
                        : "border-slate-200/70 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between px-5 py-4">
                      <span
                        className={`text-base font-bold ${
                          isActive ? "text-[#1C1C1C]" : "text-slate-600"
                        }`}
                      >
                        {region.name}
                      </span>
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isActive ? "bg-[#E23744]" : "bg-slate-400"
                          }`}
                        />
                        {region.districtsLabel}
                      </span>
                    </div>

                    {isActive && (
                      <div className="border-t border-slate-100">
                        <div className="h-[2px] w-2/3 bg-[#E23744]" />
                        <div className="grid grid-cols-3 gap-3 px-5 py-4">
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">
                              Meals Served
                            </p>
                            <p className="mt-0.5 text-base font-extrabold text-[#1C1C1C]">
                              {region.mealsServed}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">
                              Donors
                            </p>
                            <p className="mt-0.5 text-base font-extrabold text-[#1C1C1C]">
                              {region.donors}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">
                              Shelters
                            </p>
                            <p className="mt-0.5 text-base font-extrabold text-[#1C1C1C]">
                              {region.shelters}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Exact Uploaded Karnataka Map Image + Interactive Pins */}
          <div className="flex items-center justify-center lg:col-span-7">
            <div className="relative w-full max-w-[360px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/karnataka-map.png"
                alt="Karnataka district map"
                className="block h-auto w-full select-none"
              />

              {/* Interactive Crimson Pins for Active Region */}
              {REGIONS.map((region) =>
                region.pins.map((pin) => {
                  const isActive = activeRegion === region.key;
                  if (!isActive) return null;
                  return (
                    <div
                      key={pin.city}
                      style={{ left: pin.left, top: pin.top }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E23744] opacity-50" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full border border-white bg-[#E23744] shadow-xs" />
                      </span>
                      <span className="ml-1.5 inline-block -translate-y-1 whitespace-nowrap rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#1C1C1C] shadow-xs">
                        {pin.city}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
