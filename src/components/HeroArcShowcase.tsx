"use client";

import React, { useEffect, useState } from "react";
import { HasuvuWordmark } from "./Navbar";

const ARC_PHOTOS = [
  { src: "/images/hero-arc/arc-1.jpg", alt: "Smiling child at community centre" },
  { src: "/images/hero-arc/arc-2.jpg", alt: "Happy friends together" },
  { src: "/images/hero-arc/arc-3.jpg", alt: "Children celebrating together" },
  { src: "/images/hero-arc/arc-4.jpg", alt: "Smiling student waving" },
  { src: "/images/hero-arc/arc-5.jpg", alt: "Children smiling in a circle" },
  { src: "/images/hero-arc/arc-6.jpg", alt: "Child showing painted hand" },
  { src: "/images/children-meal.jpg", alt: "Children enjoying nutritious meal" },
];

export function HeroArcShowcase() {
  const [phase, setPhase] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      // Clockwise glide along the arc: left -> top center -> right
      setPhase((prev) => (prev - dt * 0.24 + ARC_PHOTOS.length) % ARC_PHOTOS.length);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isPaused]);

  const total = ARC_PHOTOS.length;

  return (
    <section
      className="relative overflow-hidden bg-white pb-16 pt-10 sm:pb-24 sm:pt-14"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="mx-auto max-w-7xl px-4">
        {/* Continuous Smooth Arc Carousel */}
        <div className="relative mx-auto flex h-[230px] w-full max-w-6xl items-center justify-center sm:h-[290px] md:h-[310px]">
          {ARC_PHOTOS.map((photo, idx) => {
            let d = idx - phase;
            if (d > total / 2) d -= total;
            if (d < -total / 2) d += total;

            const absD = Math.abs(d);
            if (absD > 2.75) return null;

            const xDesktop = d * 245;
            const y = absD * absD * 28;
            const rotate = d * 10.5;
            const scale = Math.max(0.72, 1 - absD * 0.11);
            const opacity =
              absD <= 1.15 ? 1 : Math.max(0, 1 - (absD - 1.15) * 0.62);
            const zIndex = Math.round(50 - absD * 10);

            return (
              <div
                key={photo.src}
                style={{
                  transform: `translate3d(${xDesktop}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                }}
                className="absolute h-36 w-36 overflow-hidden rounded-[26px] border-4 border-white bg-slate-100 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.18)] will-change-transform sm:h-44 sm:w-44 md:h-48 md:w-48 md:rounded-[30px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="h-full w-full scale-110 object-cover"
                />
              </div>
            );
          })}
        </div>

        {/* Centered Brand Wordmark */}
        <div className="mt-8 flex flex-col items-center justify-center text-center sm:mt-10">
          <HasuvuWordmark size="lg" />
        </div>
      </div>
    </section>
  );
}
