"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const SLIDES = [
  {
    src: "/images/children-meal.jpg",
    alt: "Smiling children receiving warm nutritious meals at a community shelter",
    tag: "Hasuvu • Share Food. Stop Hunger.",
    title: "Nourishing Verified Shelters & Communities",
    subtitle: "Connecting surplus meals from local kitchens with people who need them most.",
  },
  {
    src: "/images/donor-kitchen.jpg",
    alt: "Kitchen chefs packing and labeling surplus food safely",
    tag: "Food Safety First",
    title: "Hygienic Surplus Packing & Screening",
    subtitle: "Every donation passes a mandatory 4-point hygiene, storage, and time-window check.",
  },
  {
    src: "/images/hero-community.jpg",
    alt: "Volunteers packing fresh vegetarian meals into food-grade containers",
    tag: "Zero Food Waste",
    title: "Fast Local Coordination",
    subtitle: "Verified NGOs discover nearby donations on OpenStreetMap and reserve pickup slots.",
  },
  {
    src: "/images/volunteer-delivery.jpg",
    alt: "Volunteer handing over sealed food boxes to an NGO coordinator",
    tag: "6-Digit OTP Handover",
    title: "Traceable Pickup & Confirmed Delivery",
    subtitle: "End-to-end accountability from donor kitchen to verified recipient table.",
  },
];

export function HeroSlider() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const prevSlide = () => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const nextSlide = () => setIndex((prev) => (prev + 1) % SLIDES.length);

  return (
    <div className="relative w-full overflow-hidden border-b border-slate-200 bg-slate-900">
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {SLIDES.map((slide) => (
          <div key={slide.src} className="relative w-full shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.src}
              alt={slide.alt}
              className="h-64 w-full object-cover sm:h-80 md:h-96 lg:h-[420px]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
            <div className="absolute bottom-8 left-4 right-4 mx-auto max-w-5xl sm:left-8 sm:right-8">
              <span className="inline-block rounded-full bg-emerald-600/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                {slide.tag}
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-white sm:text-3xl">
                {slide.title}
              </h2>
              <p className="mt-1 max-w-2xl text-xs text-slate-200 sm:text-sm">
                {slide.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Left Arrow */}
      <button
        type="button"
        onClick={prevSlide}
        aria-label="Previous slide"
        className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white backdrop-blur-xs transition hover:bg-black/70"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      {/* Right Arrow */}
      <button
        type="button"
        onClick={nextSlide}
        aria-label="Next slide"
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white backdrop-blur-xs transition hover:bg-black/70"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Dots */}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={`h-2.5 rounded-full transition-all ${
              index === i ? "w-6 bg-emerald-500" : "w-2.5 bg-white/70 hover:bg-white"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
