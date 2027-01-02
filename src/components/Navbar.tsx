"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Moon,
  Sun,
  User,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";

function getDashboardPath(role?: string) {
  switch (role) {
    case "DONOR":
      return "/donor";
    case "RECIPIENT":
      return "/recipient";
    case "VOLUNTEER":
      return "/volunteer";
    case "ADMIN":
      return "/admin";
    default:
      return "/";
  }
}

export function HasuvuWordmark({ size = "sm" }: { size?: "sm" | "lg" }) {
  const isLg = size === "lg";
  return (
    <span className="inline-flex flex-col items-center leading-none select-none">
      <span
        className={`relative font-extrabold tracking-tight text-[#1C1C1C] dark:text-white ${
          isLg ? "text-4xl sm:text-5xl" : "text-xl sm:text-2xl"
        }`}
      >
        has
        <span className="relative inline-block">
          ı
          <span
            aria-hidden="true"
            className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-[#E23744] ${
              isLg ? "top-0.5 h-2.5 w-2.5 sm:top-1" : "top-0.5 h-1.5 w-1.5"
            }`}
          />
        </span>
        vu
      </span>
      <span
        className={`font-bold uppercase tracking-[0.18em] text-[#1C1C1C]/80 dark:text-slate-300 ${
          isLg ? "mt-2 text-[10px] sm:text-xs" : "mt-0.5 text-[8px]"
        }`}
      >
        BY HASIVU FOUNDATION
      </span>
    </span>
  );
}

export function Navbar() {
  const {
    lang,
    setLang,
    theme,
    toggleTheme,
    t,
    user,
    notifications,
    unreadCount,
    markNotificationsRead,
    logout,
  } = useApp();
  const router = useRouter();
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"work" | "partners" | null>(null);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-8">
        {/* Left: Brand Wordmark */}
        <Link href="/" className="flex items-center gap-2.5">
          <HasuvuWordmark size="sm" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {/* Our work dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu("work")}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "work" ? null : "work")}
              className="inline-flex items-center gap-1 py-1.5 text-sm font-medium text-[#1C1C1C] transition hover:text-[#E23744]"
            >
              Our work
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>
            {openMenu === "work" && (
              <div className="absolute left-0 top-full w-56 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
                <Link
                  href="/#programs"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-[#E23744]"
                >
                  Food Rescue Programs
                </Link>
                <Link
                  href="/#meals"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-[#E23744]"
                >
                  Daily Meal Nutrition
                </Link>
                <Link
                  href="/impact"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-[#E23744]"
                >
                  Live Impact & Analytics
                </Link>
              </div>
            )}
          </div>

          <Link
            href="/impact"
            className="py-1.5 text-sm font-medium text-[#1C1C1C] transition hover:text-[#E23744]"
          >
            About us
          </Link>

          {/* Partnerships dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu("partners")}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "partners" ? null : "partners")}
              className="inline-flex items-center gap-1 py-1.5 text-sm font-medium text-[#1C1C1C] transition hover:text-[#E23744]"
            >
              Partnerships
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>
            {openMenu === "partners" && (
              <div className="absolute left-0 top-full w-56 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
                <Link
                  href="/donor"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-[#E23744]"
                >
                  Donor Portal
                </Link>
                <Link
                  href="/recipient"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-[#E23744]"
                >
                  NGO / Shelter Portal
                </Link>
                <Link
                  href="/volunteer"
                  onClick={() => setOpenMenu(null)}
                  className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-[#E23744]"
                >
                  Volunteer Hub
                </Link>
              </div>
            )}
          </div>

          <div className="h-4 w-px bg-slate-200" />

          <button
            onClick={toggleTheme}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-600" />
            )}
          </button>

          <button
            onClick={() => setLang(lang === "en" ? "kn" : "en")}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            title="Switch Language"
          >
            <Globe className="h-3.5 w-3.5 text-[#E23744]" />
            {lang === "en" ? "ಕನ್ನಡ" : "EN"}
          </button>

          {user ? (
            <>
              <Link
                href={getDashboardPath(user.role)}
                className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-[#E23744] hover:bg-rose-100"
              >
                {user.organisation?.organisationName || user.name}
              </Link>
              <Link
                href="/profile"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                title={t.profileNav}
              >
                <User className="h-4 w-4" />
              </Link>

              <div className="relative">
                <button
                  onClick={() => {
                    setShowNotifs(!showNotifs);
                    if (!showNotifs && unreadCount > 0) markNotificationsRead();
                  }}
                  className="relative rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#E23744] text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifs && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-semibold text-slate-800">{t.notifications}</span>
                      <button
                        onClick={() => setShowNotifs(false)}
                        className="text-xs text-slate-400 hover:text-slate-600"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">{t.noNotifications}</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700"
                          >
                            <p className="font-semibold text-slate-900">{n.title}</p>
                            <p className="mt-0.5 text-slate-600">{n.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.logout}
              </button>

              <Link
                href={user.role === "DONOR" ? "/donor" : getDashboardPath(user.role)}
                className="rounded-xl bg-[#E23744] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c82834]"
              >
                Donate now
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-slate-600 hover:text-[#E23744]"
              >
                {t.login}
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-[#E23744] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c82834]"
              >
                Donate now
              </Link>
            </>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href={user ? getDashboardPath(user.role) : "/register"}
            className="rounded-lg bg-[#E23744] px-3 py-1.5 text-xs font-semibold text-white"
          >
            Donate now
          </Link>
          <button
            onClick={() => setLang(lang === "en" ? "kn" : "en")}
            className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-700"
          >
            {lang === "en" ? "ಕನ್ನಡ" : "EN"}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-700"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              href="/impact"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50"
            >
              Our work & Impact
            </Link>
            <Link
              href="/donor"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50"
            >
              Donor Portal
            </Link>
            <Link
              href="/recipient"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50"
            >
              NGO / Recipient Portal
            </Link>
            <Link
              href="/volunteer"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50"
            >
              Volunteer Hub
            </Link>

            <div className="my-1 border-t border-slate-100" />

            {user ? (
              <>
                <Link
                  href={getDashboardPath(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-[#E23744]"
                >
                  {user.organisation?.organisationName || user.name}
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700"
                >
                  {t.profileNav}
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700"
                >
                  {t.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-center text-sm font-medium text-slate-700"
                >
                  {t.login}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#E23744] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Donate now
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
