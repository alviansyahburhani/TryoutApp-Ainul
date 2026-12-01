"use client";

import { useState } from "react";
import Link from "next/link";
import {
  formatBillingDateOnly,
  formatBillingDateTime,
  formatRupiah,
  getOrderStatusBadge,
  type AdminOrderItem,
  type AdminPlanItem,
} from "@/components/billing/billing-types";
import { InvoicePreviewModal } from "@/components/billing/invoice-preview-modal";

export function ParticipantBillingOverview({
  isPremium,
  activePlanName,
  activeEndsAtIso,
  plans,
  myOrders,
}: {
  isPremium: boolean;
  activePlanName: string | null;
  activeEndsAtIso: string | null;
  plans: AdminPlanItem[];
  myOrders: AdminOrderItem[];
}) {
  const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderItem | null>(null);

  return (
    <div className="space-y-6">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600"
      >
        <Link
          href="/dashboard"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-[#072c4d]"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </Link>
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-2xs">
          <Link href="/dashboard" className="text-slate-500 hover:text-[#072c4d]">
            Dashboard
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-extrabold text-[#072c4d]">
            Billing &amp; Paket
          </span>
        </div>
      </nav>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span
              className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase ${
                isPremium
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {isPremium ? "Member Pro Aktif" : "Akun Gratis (Free)"}
            </span>
            <h1 className="mt-2 text-lg font-extrabold text-slate-900">
              {isPremium
                ? `Paket Aktif: ${activePlanName || "Member Pro"}`
                : "Pilihan Paket Langganan Pro"}
            </h1>
            {isPremium && activeEndsAtIso && (
              <p className="mt-0.5 text-xs text-slate-600">
                Berlaku hingga <strong>{formatBillingDateOnly(activeEndsAtIso)}</strong>
              </p>
            )}
          </div>
          <Link
            href="/dashboard/chat"
            className="inline-flex h-10 items-center rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white hover:bg-[#04182b]"
          >
            Konfirmasi via Chat Mentor
          </Link>
        </div>

        {plans.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5"
              >
                <span className="rounded-md bg-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold text-[#0c4f82]">
                  {p.durationDays} Hari
                </span>
                <h2 className="mt-2 text-base font-extrabold text-slate-900">
                  {p.name}
                </h2>
                <p className="mt-1 text-2xl font-black text-[#072c4d]">
                  {formatRupiah(p.price)}
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  {p.description ||
                    "Akses penuh seluruh modul materi PDF & simulasi tryout CAT."}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {myOrders.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-sm font-extrabold text-slate-900">
            Riwayat Invoice Anda
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-extrabold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Paket &amp; Masa Aktif</th>
                  <th className="px-4 py-3">Nominal</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myOrders.map((o) => {
                  const st = getOrderStatusBadge(o.status);
                  return (
                    <tr key={o.id}>
                      <td className="px-4 py-3.5 align-top font-mono font-bold text-[#072c4d]">
                        #{o.invoiceNo}
                      </td>
                      <td className="px-4 py-3.5 align-top text-slate-700">
                        <p className="font-bold text-slate-900">
                          {formatBillingDateTime(
                            o.verifiedAtIso || o.createdAtIso,
                          )}
                        </p>
                        {o.verifiedAtIso && (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Disetujui Admin
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top font-bold text-slate-900">
                        <p>{o.planName}</p>
                        {o.subscriptionStartsAtIso &&
                          o.subscriptionEndsAtIso && (
                            <p className="mt-0.5 text-[11px] font-semibold text-[#0c4f82]">
                              Masa aktif:{" "}
                              {formatBillingDateOnly(o.subscriptionStartsAtIso)}{" "}
                              s/d{" "}
                              {formatBillingDateOnly(o.subscriptionEndsAtIso)}
                            </p>
                          )}
                        {o.userNote && (
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                            Catatan: {o.userNote}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top font-extrabold text-slate-900">
                        {formatRupiah(o.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${st.className}`}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right align-top">
                        {o.status === "PAID" && (
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(o)}
                            className="h-8 cursor-pointer rounded-lg bg-[#072c4d] px-3 text-[11px] font-extrabold text-white"
                          >
                            Download Invoice (PDF)
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {invoiceOrder && (
        <InvoicePreviewModal
          order={invoiceOrder}
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </div>
  );
}
