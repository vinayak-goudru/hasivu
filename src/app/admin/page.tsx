"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface AdminOrg {
  id: string;
  organisationName: string;
  type: string;
  areaName: string;
  verificationStatus: string;
  documentsRef?: string;
  user: { id: string; name: string; email: string; role: string };
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
}

interface AdminReport {
  id: string;
  issueType: string;
  notes: string;
  resolutionStatus: string;
  reporter: { name: string };
  listing: { id: string; title: string };
}

interface AuditItem {
  id: string;
  action: string;
  entityType: string;
  details?: string;
  timestamp: string;
  actor: { name: string; role: string };
}

interface AdminListing {
  id: string;
  title: string;
  category: string;
  status: string;
  totalPortions: number;
}

export default function AdminDashboard() {
  const { user, loadingUser, t } = useApp();
  const router = useRouter();
  const [orgs, setOrgs] = useState<AdminOrg[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([]);
  const [msg, setMsg] = useState("");

  const loadAdmin = useCallback(async () => {
    const res = await fetch("/api/admin");
    if (res.ok) {
      const data = await res.json();
      setOrgs(data.organisations || []);
      setUsers(data.users || []);
      setReports(data.reports || []);
      setListings(data.listings || []);
      setAuditLogs(data.auditLogs || []);
    }
  }, []);

  useEffect(() => {
    if (!loadingUser && (!user || user.role !== "ADMIN")) {
      router.push("/login");
    } else if (user) {
      const id = setTimeout(() => {
        void loadAdmin();
      }, 0);
      return () => clearTimeout(id);
    }
  }, [user, loadingUser, router, loadAdmin]);

  const handleAdminAction = async (type: string, targetId: string, status: string) => {
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, targetId, status }),
    });
    if (res.ok) {
      setMsg(`Updated ${type.toLowerCase()} status to ${status}.`);
      loadAdmin();
    }
  };

  if (loadingUser || !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        Loading Admin Governance Console...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/60 p-6 shadow-xs">
        <div>
          <span className="inline-block rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
            Admin Governance
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
            Platform Governance Console
          </h1>
          <p className="text-sm text-slate-600">
            Signed in as {user.name} • Verification, safety reports &amp; audit trail
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin?export=html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-white px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            Printable HTML Report
          </a>
          <a
            href="/api/admin?export=csv"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" />
            {t.exportCsv}
          </a>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {msg}
        </div>
      )}

      {/* Admin Analytics Summary */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Accounts</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{users.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Pending NGOs</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">
            {orgs.filter((o) => o.verificationStatus === "PENDING").length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Recent Listings</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">{listings.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Open Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-red-600">
            {reports.filter((r) => r.resolutionStatus === "OPEN").length}
          </p>
        </div>
      </section>

      {/* Verification Queue */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          {t.verificationQueue}
        </h2>
        <div className="mt-4 space-y-3">
          {orgs.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {o.organisationName} ({o.type})
                </p>
                <p className="text-xs text-slate-600">
                  {o.areaName} • Contact: {o.user.name} ({o.user.email})
                </p>
                {o.documentsRef && (
                  <p className="mt-1 text-xs text-slate-500">Doc Ref: {o.documentsRef}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                  {o.verificationStatus}
                </span>
                {o.verificationStatus !== "VERIFIED" && (
                  <button
                    onClick={() => handleAdminAction("ORGANISATION", o.id, "VERIFIED")}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    {t.approve}
                  </button>
                )}
                {o.verificationStatus !== "REJECTED" && (
                  <button
                    onClick={() => handleAdminAction("ORGANISATION", o.id, "REJECTED")}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    {t.reject}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Safety Reports */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">{t.reportsQueue}</h2>
        <div className="mt-4 space-y-3">
          {reports.length === 0 ? (
            <p className="text-sm text-slate-500">No safety reports filed.</p>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {rep.issueType} — {rep.listing.title}
                  </p>
                  <p className="text-xs text-slate-600">
                    Reported by {rep.reporter.name}: “{rep.notes}”
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                    {rep.resolutionStatus}
                  </span>
                  {rep.resolutionStatus === "OPEN" && (
                    <button
                      onClick={() => handleAdminAction("REPORT", rep.id, "RESOLVED")}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Users & Audit Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">Accounts</h2>
          <div className="mt-3 space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {u.name} ({u.role})
                  </p>
                  <p className="text-slate-500">{u.email}</p>
                </div>
                {u.role !== "ADMIN" && (
                  <button
                    onClick={() =>
                      handleAdminAction(
                        "USER_STATUS",
                        u.id,
                        u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      u.status === "ACTIVE"
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {u.status === "ACTIVE" ? t.suspend : t.activate}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">{t.auditLogs}</h2>
          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
            {auditLogs.map((a) => (
              <div key={a.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                <p className="font-semibold text-slate-800">
                  {a.action} <span className="text-slate-500">({a.entityType})</span>
                </p>
                <p className="text-slate-500">
                  By {a.actor.name} • {new Date(a.timestamp).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
