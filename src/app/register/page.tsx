"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import {
  firebaseRegisterEmail,
  firebaseSignInGoogle,
  isFirebaseConfigured,
} from "@/lib/firebase/client";
import { getSafeAuthMessage } from "@/lib/error-handler";

export default function RegisterPage() {
  const { t, refreshUser } = useApp();
  const router = useRouter();
  const [role, setRole] = useState<"DONOR" | "RECIPIENT" | "VOLUNTEER">("DONOR");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [organisationName, setOrganisationName] = useState("");
  const [organisationType, setOrganisationType] = useState("RESTAURANT");
  const [areaName, setAreaName] = useState("");
  const [address, setAddress] = useState("");
  const [documentsRef, setDocumentsRef] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const firebaseEnabled = isFirebaseConfigured();

  const redirectByRole = (r: string) => {
    if (r === "DONOR") router.push("/donor");
    else if (r === "RECIPIENT") router.push("/recipient");
    else router.push("/volunteer");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (firebaseEnabled) {
        const idToken = await firebaseRegisterEmail(email.trim(), password);
        const res = await fetch("/api/auth/firebase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idToken,
            name,
            phone,
            role,
            organisationName: role !== "VOLUNTEER" ? organisationName : undefined,
            organisationType: role === "RECIPIENT" ? "NGO" : organisationType,
            areaName,
            address,
            documentsRef,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Unable to create your account right now.");
          return;
        }
        await refreshUser();
        redirectByRole(role);
      } else {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            email,
            phone,
            password,
            role,
            organisationName: role !== "VOLUNTEER" ? organisationName : undefined,
            organisationType: role === "RECIPIENT" ? "NGO" : organisationType,
            areaName,
            address,
            documentsRef,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Unable to create your account right now.");
          return;
        }
        await refreshUser();
        redirectByRole(role);
      }
    } catch (err) {
      setError(getSafeAuthMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError("");
    if (role === "RECIPIENT" && (!organisationName || !address || !areaName)) {
      setError("Please fill in your organisation name, area, and address first.");
      return;
    }
    setLoading(true);
    try {
      const { idToken, name: gName } = await firebaseSignInGoogle();
      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          name: name || gName,
          phone: phone || "Not provided",
          role,
          organisationName: role !== "VOLUNTEER" ? organisationName : undefined,
          organisationType: role === "RECIPIENT" ? "NGO" : organisationType,
          areaName,
          address,
          documentsRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to complete Google registration.");
        return;
      }
      await refreshUser();
      redirectByRole(data.user?.role || role);
    } catch (err) {
      setError(getSafeAuthMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-teal-500 to-amber-500" />
        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="Hasuvu" className="h-11 w-11 rounded-xl object-cover shadow-xs" />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{t.register}</h1>
              <p className="text-xs text-slate-500">Join Hasuvu as a Donor, NGO, or Volunteer.</p>
            </div>
          </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Account Role</label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(["DONOR", "RECIPIENT", "VOLUNTEER"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                    role === r
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {t[r]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="Contact person"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="+91 98450..."
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {role !== "VOLUNTEER" && (
            <div className="space-y-3 rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-700">
                {role === "RECIPIENT"
                  ? "Organisation Verification Details (Required for NGOs)"
                  : "Organisation Details (Optional for individual event donors)"}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required={role === "RECIPIENT"}
                  value={organisationName}
                  onChange={(e) => setOrganisationName(e.target.value)}
                  placeholder="Organisation / Kitchen Name"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <select
                  value={organisationType}
                  onChange={(e) => setOrganisationType(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {role === "RECIPIENT" ? (
                    <>
                      <option value="NGO">NGO</option>
                      <option value="SHELTER">Shelter</option>
                      <option value="COMMUNITY_KITCHEN">Community Kitchen</option>
                    </>
                  ) : (
                    <>
                      <option value="RESTAURANT">Restaurant</option>
                      <option value="HOTEL">Hotel</option>
                      <option value="HOSTEL">Hostel / Canteen</option>
                      <option value="EVENT">Event Organiser</option>
                    </>
                  )}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required={role === "RECIPIENT"}
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  placeholder="Area (e.g. Indiranagar)"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={documentsRef}
                  onChange={(e) => setDocumentsRef(e.target.value)}
                  placeholder="Reg. / FSSAI / NGO ID Ref"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <input
                required={role === "RECIPIENT"}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full Street Address"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Creating account..." : t.register}
          </button>
        </form>

        {firebaseEnabled && (
          <div className="mt-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleRegister}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Connecting to Google..." : "Sign Up with Google"}
            </button>
          </div>
        )}

        <p className="mt-4 text-center text-xs text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
            {t.login}
          </Link>
        </p>
        </div>
      </div>
    </div>
  );
}
