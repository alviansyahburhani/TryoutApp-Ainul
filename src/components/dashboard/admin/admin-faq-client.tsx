"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  resetLandingFaqAction,
  saveLandingFaqAction,
  type LandingFaqConfigData,
  type LandingFaqItem,
} from "@/app/actions/landing-actions";
import { FaqInteractiveBlock } from "@/components/landing/landing-faq-section";

export function AdminFaqClient({
  initialConfig,
}: {
  initialConfig: LandingFaqConfigData;
}) {
  const router = useRouter();
  const [heading, setHeading] = useState(initialConfig.heading);
  const [subtitle, setSubtitle] = useState(initialConfig.subtitle);
  const [items, setItems] = useState<LandingFaqItem[]>(initialConfig.items);
  const [isCustom, setIsCustom] = useState(initialConfig.isCustom);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function updateItem(idx: number, patch: Partial<LandingFaqItem>) {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    );
  }

  function handleAddItem() {
    if (items.length >= 12) return;
    setItems((prev) => [
      ...prev,
      {
        id: `faq-${Date.now()}`,
        question: `Pertanyaan Baru ${prev.length + 1}`,
        answer: "Tuliskan jawaban lengkap untuk pertanyaan ini.",
      },
    ]);
  }

  function handleRemoveItem(idx: number) {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleMoveItem(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  }

  async function handleSave() {
    setFeedback(null);
    setSaving(true);
    try {
      const res = await saveLandingFaqAction({
        heading,
        subtitle,
        items,
      });
      if (!res.ok || !res.data) {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menyimpan pengaturan FAQ.",
        });
        return;
      }

      setHeading(res.data.heading);
      setSubtitle(res.data.subtitle);
      setItems(res.data.items);
      setIsCustom(res.data.isCustom);
      setFeedback({
        type: "success",
        text: res.message || "Section FAQ berhasil diperbarui.",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setFeedback(null);
    setSaving(true);
    try {
      const res = await resetLandingFaqAction();
      if (!res.ok || !res.data) {
        setFeedback({
          type: "error",
          text: res.error || "Gagal mereset FAQ.",
        });
        return;
      }

      setHeading(res.data.heading);
      setSubtitle(res.data.subtitle);
      setItems(res.data.items);
      setIsCustom(false);
      setFeedback({
        type: "success",
        text: "Section FAQ dikembalikan ke daftar pertanyaan bawaan.",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Studio FAQ */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white px-5 py-4 shadow-xs sm:px-6 sm:py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
              Kelola Pertanyaan Umum (FAQ)
            </h1>
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-[#072c4d]">
              {items.length} Pertanyaan
            </span>
            <span className="rounded-full bg-[#F3D77D]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#8A6418]">
              {isCustom ? "Kustom Aktif" : "Bawaan"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Atur daftar tanya-jawab pada bagian bantuan Landing Page (
            <code className="font-bold text-[#072c4d]">/#bantuan</code>).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={items.length >= 12 || saving}
            onClick={handleAddItem}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl border border-[#072c4d]/25 bg-sky-50 px-4 text-xs font-extrabold text-[#072c4d] transition hover:bg-[#072c4d] hover:text-white disabled:opacity-50"
          >
            <span>+ Tambah Pertanyaan</span>
          </button>

          <Link
            href="/#bantuan"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#072c4d] px-4 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#04182b]"
          >
            <span>Lihat Halaman Depan (/)</span>
          </Link>
        </div>
      </section>

      {feedback && (
        <div
          role="alert"
          className={`rounded-2xl border px-4 py-3 text-xs font-bold ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Pratinjau Interaktif Langsung */}
      <section
        aria-label="Pratinjau langsung FAQ"
        className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              Pratinjau Interaktif
            </h2>
            <p className="text-xs text-slate-500">
              Klik tanda + pada pertanyaan di kanan untuk menguji buka-tutup
              jawaban
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800">
            Live Preview
          </span>
        </div>

        <FaqInteractiveBlock
          heading={heading || "Pertanyaan Umum (FAQ)"}
          subtitle={subtitle}
          items={items}
          compact
        />
      </section>

      {/* Form Editor Judul & Daftar Pertanyaan */}
      <section className="space-y-5 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label
              htmlFor="faq-heading-input"
              className="mb-1.5 block text-xs font-extrabold text-slate-800"
            >
              Judul Section FAQ
            </label>
            <input
              id="faq-heading-input"
              type="text"
              maxLength={90}
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="Contoh: Pertanyaan Umum (FAQ)"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="faq-subtitle-input"
              className="mb-1.5 block text-xs font-extrabold text-slate-800"
            >
              Deskripsi Pendamping Kiri
            </label>
            <input
              id="faq-subtitle-input"
              type="text"
              maxLength={240}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Tuliskan kalimat pengantar singkat..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {items.map((it, idx) => (
            <div
              key={it.id}
              className="flex flex-col justify-between space-y-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-black text-[#072c4d] uppercase">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#072c4d] text-[11px] text-white">
                    {idx + 1}
                  </span>
                  <span>Pertanyaan {idx + 1}</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0 || saving}
                    onClick={() => handleMoveItem(idx, -1)}
                    title="Geser naik"
                    aria-label={`Geser pertanyaan ${idx + 1} naik`}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-[#072c4d] hover:text-[#072c4d] disabled:opacity-35"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="18 15 12 9 6 15" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1 || saving}
                    onClick={() => handleMoveItem(idx, 1)}
                    title="Geser turun"
                    aria-label={`Geser pertanyaan ${idx + 1} turun`}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-[#072c4d] hover:text-[#072c4d] disabled:opacity-35"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    disabled={items.length <= 1 || saving}
                    onClick={() => handleRemoveItem(idx)}
                    className="ml-1 cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 disabled:opacity-35"
                  >
                    Hapus
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                  Kalimat Pertanyaan
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={it.question}
                  onChange={(e) =>
                    updateItem(idx, { question: e.target.value })
                  }
                  placeholder="Contoh: Apakah modul bisa dibuka lewat HP?"
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                  Jawaban Lengkap
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={it.answer}
                  onChange={(e) =>
                    updateItem(idx, { answer: e.target.value })
                  }
                  placeholder="Tuliskan penjelasan jawaban..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={handleReset}
            className="h-10 cursor-pointer rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Reset FAQ Bawaan
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="h-10 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-6 text-xs font-extrabold text-[#04182b] shadow-sm transition hover:brightness-105 disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan FAQ"}
          </button>
        </div>
      </section>
    </div>
  );
}
