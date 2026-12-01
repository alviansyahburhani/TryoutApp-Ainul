"use client";

import type { AdminManagedUserItem } from "@/components/users/user-admin-helpers";

export function GrantProModal({
  targetUser,
  grantDays,
  setGrantDays,
  onClose,
  onConfirm,
}: {
  targetUser: AdminManagedUserItem;
  grantDays: number;
  setGrantDays: (days: number) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Beri Akses Pro Manual"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900 uppercase">
              Aktivasi Langganan Manual
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
              {targetUser.isPremium
                ? "Perpanjang Masa Aktif Pro"
                : "Berikan Akses Pro / Premium"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {targetUser.name} ({targetUser.email})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="grant-duration-days"
              className="block text-xs font-bold text-slate-700"
            >
              Pilih Durasi Masa Aktif Pro (Hari)
            </label>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {[7, 30, 90, 365].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setGrantDays(d)}
                  className={`h-9 cursor-pointer rounded-xl border text-xs font-extrabold transition ${
                    grantDays === d
                      ? "border-[#072c4d] bg-[#072c4d] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {d} Hari
                </button>
              ))}
            </div>
            <input
              id="grant-duration-days"
              type="number"
              min={1}
              max={3650}
              value={grantDays}
              onChange={(e) =>
                setGrantDays(Math.max(1, Number(e.target.value) || 1))
              }
              className="mt-2.5 h-10 w-full rounded-xl border border-slate-300 px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Seluruh bab modul PDF dan seluruh nomor soal tryout akan langsung
              terbuka otomatis untuk akun ini.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 cursor-pointer rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="h-10 cursor-pointer rounded-xl bg-[#f04e18] px-5 text-xs font-extrabold text-white shadow-sm hover:bg-[#d94110]"
            >
              Aktifkan Pro ({grantDays} Hari)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
