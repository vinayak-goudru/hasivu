"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Lang, translations } from "@/lib/i18n";
import { firebaseSignOut } from "@/lib/firebase/client";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "DONOR" | "RECIPIENT" | "VOLUNTEER" | "ADMIN";
  status: string;
  organisation?: {
    id: string;
    organisationName: string;
    type: string;
    address: string;
    areaName: string;
    capacityPortions: number;
    verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  } | null;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  t: (typeof translations)[Lang];
  user: AuthUser | null;
  loadingUser: boolean;
  notifications: AppNotification[];
  unreadCount: number;
  refreshUser: () => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const saved = localStorage.getItem("annadaana_lang");
    const savedTheme = localStorage.getItem("hasuvu_theme");
    const id = setTimeout(() => {
      if (saved === "kn" || saved === "en") setLangState(saved);
      if (savedTheme === "dark") {
        setTheme("dark");
        document.documentElement.classList.add("dark");
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      localStorage.setItem("hasuvu_theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  };

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("annadaana_lang", l);
  };

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void refreshUser();
    }, 0);
    const poll = setInterval(() => {
      void refreshUser();
    }, 20000);
    return () => {
      clearTimeout(id);
      clearInterval(poll);
    };
  }, [refreshUser]);

  const markNotificationsRead = async () => {
    await fetch("/api/notifications", { method: "PATCH" });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const logout = async () => {
    await firebaseSignOut();
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        theme,
        toggleTheme,
        t: translations[lang],
        user,
        loadingUser,
        notifications,
        unreadCount,
        refreshUser,
        markNotificationsRead,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
