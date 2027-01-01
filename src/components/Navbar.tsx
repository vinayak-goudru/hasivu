"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Bell, Globe, LogOut, Menu, Moon, Sun, User, X } from "lucide-react";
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

export function Navbar() {
  const { lang, setLang, theme, toggleTheme, t, user, notifications, unreadCount, markNotificationsRead, logout } =
    useApp();
  const router = useRouter();
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpg"
            alt="Hasivu Logo"
            className="h-10 w-10 rounded-xl object-cover shadow-sm"
          />
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-900">
              {t.brandName}
            </span>
            <span className="hidden text-xs text-slate-500 sm:block">{t.brandTagline}</span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/impact"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
            {t.impactNav}
          </Link>
          <button
            onClick={toggleTheme}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-600" />
            )}
            <span className="hidden lg:inline">{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
          <button
            onClick={() => setLang(lang === "en" ? "kn" : "en")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            title="Switch Language"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-600" />
            {lang === "en" ? "ಕನ್ನಡ" : "English"}
          </button>

          {user ? (
            <>
              <Link
                href={getDashboardPath(user.role)}
                className="rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                {user.organisation?.organisationName || user.name}
              </Link>
              <Link
                href="/profile"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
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
                  className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifs && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" />
                {t.logout}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {t.login}
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-700 hover:to-teal-700"
              >
                {t.register}
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            onClick={toggleTheme}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-600" />
            )}
            <span className="hidden lg:inline">{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
          <button
            onClick={() => setLang(lang === "en" ? "kn" : "en")}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700"
          >
            {lang === "en" ? "ಕನ್ನಡ" : "EN"}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-700"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <Link
            href="/impact"
            onClick={() => setMobileOpen(false)}
            className="mb-2 block rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
          >
            {t.impactNav}
          </Link>
          {user ? (
            <div className="flex flex-col gap-2">
              <Link
                href={getDashboardPath(user.role)}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700"
              >
                {user.organisation?.organisationName || user.name}
              </Link>
              <Link
                href="/profile"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
              >
                {t.profileNav}
              </Link>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-left text-sm text-slate-700"
              >
                {t.logout}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-center text-sm font-medium text-slate-700"
              >
                {t.login}
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-emerald-600 px-3 py-2 text-center text-sm font-semibold text-white"
              >
                {t.register}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
