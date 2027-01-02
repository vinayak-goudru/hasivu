"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, UserCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function ProfilePage() {
  const { user, loadingUser, refreshUser, t } = useApp();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [organisationName, setOrganisationName] = useState("");
  const [areaName, setAreaName] = useState("");
  const [address, setAddress] = useState("");
  const [capacityPortions, setCapacityPortions] = useState("50");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!loadingUser && !user) {
      router.push("/login");
    } else if (user) {
      const id = setTimeout(() => {
        setName(user.name || "");
        setPhone(user.phone || "");
        setOrganisationName(user.organisation?.organisationName || "");
        setAreaName(user.organisation?.areaName || "");
        setAddress(user.organisation?.address || "");
        setCapacityPortions(String(user.organisation?.capacityPortions || 50));
      }, 0);
      return () => clearTimeout(id);
    }
  }, [user, loadingUser, router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          organisationName: user?.organisation ? organisationName : undefined,
          areaName,
          address,
          capacityPortions: Number(capacityPortions),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to update profile.");
        return;
      }
      await refreshUser();
      setMsg("Profile updated successfully!");
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loadingUser || !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        Loading Profile...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-teal-500 to-amber-500" />
        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <UserCheck className="h-6 w-6 text-emerald-600" />
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{t.profileTitle}</h1>
          </div>
          <p className="mt-1 text-sm text-slate-600">{t.profileSubtitle}</p>

        {msg && (
          <div className="mt-4 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
            {msg}
          </div>
        )}
        {err && (
          <div className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
            {err}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Email &amp; Role</label>
            <input
              disabled
              value={`${user.email} (${t[user.role]})`}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
            />
          </div>

          {user.organisation && (
            <div className="space-y-3 rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-700">Organisation Details</p>
              <input
                required
                value={organisationName}
                onChange={(e) => setOrganisationName(e.target.value)}
                placeholder="Organisation Name"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  placeholder="Area"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  value={capacityPortions}
                  onChange={(e) => setCapacityPortions(e.target.value)}
                  placeholder="Capacity (portions)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full Address"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-2.5 text-sm font-bold text-white shadow-sm hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving..." : t.saveProfile}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
