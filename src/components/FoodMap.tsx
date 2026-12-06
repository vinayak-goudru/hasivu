"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";

interface MapListing {
  id: string;
  title: string;
  areaName: string;
  remainingPortions: number;
  latitude: number;
  longitude: number;
  dietaryType: string;
}

export default function FoodMap({ listings }: { listings: MapListing[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current).setView([12.9716, 77.5946], 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;

    // Clear existing markers
    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    listings.forEach((item) => {
      const marker = L.circleMarker([item.latitude, item.longitude], {
        radius: 9,
        color: "#065f46",
        fillColor: "#10b981",
        fillOpacity: 0.85,
        weight: 2,
      }).addTo(map);

      marker.bindPopup(
        `<div style="font-family:sans-serif;font-size:12px;">
          <strong>${item.title}</strong><br/>
          <span>Area: ${item.areaName}</span><br/>
          <span>Remaining: <b>${item.remainingPortions}</b> portions (${item.dietaryType})</span>
        </div>`
      );
    });
  }, [listings]);

  return (
    <div
      ref={containerRef}
      className="h-72 w-full rounded-xl border border-slate-200 bg-slate-100 z-0"
    />
  );
}
