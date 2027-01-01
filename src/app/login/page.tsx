"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import {
  firebaseResetPassword,
  firebaseSignInEmail,
  firebaseSignInGoogle,
  isFirebaseConfigured,
} from "@/lib/firebase/client";
import { getSafeAuthMessage } from "@/lib/error-handler";

export default function LoginPage() {
  const { t, refreshUser } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const firebaseEnabled = isFirebaseConfigured();

  const redirectByRole = (role?: string) => {
    if (role === "DONOR") router.push("/donor");
    else if (role === "RECIPIENT") router.push("/recipient");
    else if (role === "VOLUNTEER") router.push("/volunteer");
    else if (role === "ADMIN") router.push("/admin");
    else router.push("/");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (firebaseEnabled) {
        const idToken = await firebaseSignInEmail(email.trim(), password);
        const res = await fetch("/api/auth/firebase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Unable to sign in. Please try again.");
          return;
        }
        await refreshUser();
        redirectByRole(data.user?.role);
      } else {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Invalid email or password. Please try again.");
          return;
        }
        await refreshUser();
        redirectByRole(data.user?.role);
      }
    } catch (err) {
      setError(getSafeAuthMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const { idToken, name } = await firebaseSignInGoogle();
      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to complete Google sign-in. Please try again.");
        return;
      }
      await refreshUser();
      redirectByRole(data.user?.role);
    } catch (err) {
      setError(getSafeAuthMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError("");
    setNotice("");
    if (!email.trim()) {
      setError("Please enter your email address above first.");
      return;
    }
    setLoading(true);
    try {
      await firebaseResetPassword(email.trim());
      setNotice("If an account exists for that email, a password reset link has been sent.");
    } catch (err) {
      setError(getSafeAuthMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-teal-500 to-amber-500" />
        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="Hasuvu" className="h-11 w-11 rounded-xl object-cover shadow-xs" />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{t.login}</h1>
              <p className="text-xs text-slate-500">{t.brandTagline}</p>
            </div>
          </div>

        {notice && (
          <div className="mt-4 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
            {notice}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              placeholder="you@example.org"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              {firebaseEnabled && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              placeholder="••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Signing in..." : t.login}
          </button>
        </form>

        {firebaseEnabled && (
          <div className="mt-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Connecting to Google..." : "Continue with Google"}
            </button>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-slate-600">
          New here?{" "}
          <Link href="/register" className="font-semibold text-emerald-700 hover:underline">
            {t.register}
          </Link>
        </p>
        </div>
      </div>
    </div>
  );
}
