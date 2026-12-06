"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Download, Smartphone, Terminal } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function DownloadAppPage() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [apkInfo, setApkInfo] = useState<{
    available: boolean;
    downloadUrl: string;
    sizeMb: number;
  } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    fetch("/api/apk-status")
      .then((r) => r.json())
      .then(setApkInfo)
      .catch(() => { });

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-600 to-emerald-700 p-6 text-white sm:p-8">
        <div className="flex items-center gap-3">
          <Smartphone className="h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold">Hasuvu Mobile App (Android &amp; PWA)</h1>
            <p className="text-sm text-emerald-100">
              Install directly on your phone or build/download the Android APK package.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* PWA Install */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">1. Instant Install (PWA — Ready Now)</h2>
          <p className="mt-2 text-sm text-slate-600">
            Works on Android Chrome &amp; Edge without needing an APK file. Opens full-screen with
            home screen icon.
          </p>

          {installed ? (
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              App Installed!
            </div>
          ) : deferredPrompt ? (
            <button
              onClick={handleInstallPwa}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Download className="h-4 w-4" />
              Install Hasuvu App
            </button>
          ) : (
            <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
              <strong>On Android Phone:</strong> Open{" "}
              <code className="rounded bg-slate-200 px-1 py-0.5">http://10.99.112.248:3000</code> in
              Chrome → tap <strong>⋮ Menu</strong> → <strong>Add to Home screen / Install app</strong>.
            </div>
          )}
        </div>

        {/* APK Download */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">2. Android APK Download</h2>
          <p className="mt-2 text-sm text-slate-600">
            Capacitor configuration is included in <code className="text-xs">capacitor.config.ts</code>.
          </p>

          {apkInfo?.available ? (
            <a
              href={apkInfo.downloadUrl}
              download="hasuvu.apk"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
            >
              <Download className="h-4 w-4" />
              Download hasuvu.apk ({apkInfo.sizeMb} MB)
            </a>
          ) : (
            <div className="mt-4 space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <p className="flex items-center gap-1.5 font-bold">
                <Terminal className="h-4 w-4" />
                APK not compiled yet (JDK + Android SDK needed)
              </p>
              <p>Run on a machine with Android Studio / JDK 17:</p>
              <pre className="overflow-x-auto rounded bg-slate-900 p-2 text-[11px] text-emerald-300">
                {`npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
cd android && ./gradlew assembleDebug`}
              </pre>
              <p>
                Copy <code>app-debug.apk</code> to{" "}
                <code>public/downloads/hasuvu.apk</code> and this button automatically turns into a
                direct APK download!
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="text-center">
        <Link href="/" className="text-sm font-semibold text-emerald-700 hover:underline">
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}
