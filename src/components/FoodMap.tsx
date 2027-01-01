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

export default function FoodMap({
  listings,
  userLocation,
}: {
  listings: MapListing[];
  userLocation?: { lat: number; lng: number } | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const centerLat = userLocation?.lat ?? 12.9716;
    const centerLng = userLocation?.lng ?? 77.5946;

    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current).setView([centerLat, centerLng], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(mapRef.current);
    } else if (userLocation) {
      mapRef.current.setView([centerLat, centerLng], 12);
    }

    const map = mapRef.current;

    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    if (userLocation) {
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        color: "#1d4ed8",
        fillColor: "#3b82f6",
        fillOpacity: 0.9,
        weight: 2,
      })
        .addTo(map)
        .bindPopup("<strong>Your Current GPS Location</strong>");
    }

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
  }, [listings, userLocation]);

  return (
    <div
      ref={containerRef}
      className="h-72 w-full rounded-xl border border-slate-200 bg-slate-100 z-0"
    />
  );
}
