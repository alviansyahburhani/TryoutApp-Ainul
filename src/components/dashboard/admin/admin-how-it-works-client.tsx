"use client";

import { useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  resetLandingHowItWorksAction,
  saveLandingHowItWorksAction,
  type LandingHowItWorksConfigData,
  type LandingHowItWorksStep,
} from "@/app/actions/landing-actions";
import { HowItWorksInteractiveCard } from "@/components/landing/landing-how-it-works";

export function AdminHowItWorksClient({
  initialConfig,
}: {
  initialConfig: LandingHowItWorksConfigData;
}) {
  const router = useRouter();
  const [heading, setHeading] = useState(initialConfig.heading);
  const [steps, setSteps] = useState<LandingHowItWorksStep[]>(
    initialConfig.steps,
  );
  const [isCustom, setIsCustom] = useState(initialConfig.isCustom);
  const [uploadingStepId, setUploadingStepId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function updateStep(
    idx: number,
    patch: Partial<LandingHowItWorksStep>,
  ) {
    setSteps((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  }

  function handleAddStep() {
    if (steps.length >= 8) return;
    const nextNum = steps.length + 1;
    setSteps((prev) => [
      ...prev,
      {
        id: `step-${Date.now()}`,
        title: `Langkah Baru ${nextNum}`,
        description: "Tuliskan penjelasan singkat untuk langkah ini.",
        imageUrl: "",
      },
    ]);
  }

  function handleRemoveStep(idx: number) {
    if (steps.length <= 2) return;
    setSteps((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleMoveStep(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  }

  async function handleUploadStepImage(
    idx: number,
    stepId: string,
    e: ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFeedback({
        type: "error",
        text: "Harap pilih file gambar (JPG, PNG, WEBP).",
      });
      return;
    }

    setFeedback(null);
    setUploadingStepId(stepId);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "banners");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        setFeedback({
          type: "error",
          text: data?.error || `Gagal mengunggah gambar Step ${idx + 1}.`,
        });
        return;
      }

      updateStep(idx, { imageUrl: String(data.url) });
      setFeedback({
        type: "success",
        text: `Gambar Step ${idx + 1} berhasil diunggah! Jangan lupa klik Simpan Cara Kerja.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat mengunggah gambar.",
      });
    } finally {
      setUploadingStepId(null);
    }
  }

  async function handleSave() {
    setFeedback(null);
    setSaving(true);
    try {
      const res = await saveLandingHowItWorksAction({
        heading,
        steps,
      });
      if (!res.ok || !res.data) {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menyimpan pengaturan Cara Kerja.",
        });
        return;
      }

      setHeading(res.data.heading);
      setSteps(res.data.steps);
      setIsCustom(res.data.isCustom);
      setFeedback({
        type: "success",
        text: res.message || "Section Cara Kerja berhasil diperbarui.",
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
      const res = await resetLandingHowItWorksAction();
      if (!res.ok || !res.data) {
        setFeedback({
          type: "error",
          text: res.error || "Gagal mereset Cara Kerja.",
        });
        return;
      }

      setHeading(res.data.heading);
      setSteps(res.data.steps);
      setIsCustom(false);
      setFeedback({
        type: "success",
        text: "Section Cara Kerja dikembalikan ke langkah bawaan.",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Studio Cara Kerja */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white px-5 py-4 shadow-xs sm:px-6 sm:py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
              Kelola Cara Kerja (Step-by-Step)
            </h1>
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-[#072c4d]">
              {steps.length} Langkah
            </span>
            <span className="rounded-full bg-[#F3D77D]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#8A6418]">
              {isCustom ? "Kustom Aktif" : "Bawaan"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Atur urutan langkah panduan pengguna baru beserta gambar khusus yang
            berubah otomatis di kotak kiri mengikuti setiap step.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={steps.length >= 8 || saving}
            onClick={handleAddStep}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl border border-[#072c4d]/25 bg-sky-50 px-4 text-xs font-extrabold text-[#072c4d] transition hover:bg-[#072c4d] hover:text-white disabled:opacity-50"
          >
            <span>+ Tambah Step</span>
          </button>

          <Link
            href="/"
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
        aria-label="Pratinjau langsung Cara Kerja"
        className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              Pratinjau Interaktif
            </h2>
            <p className="text-xs text-slate-500">
              Klik salah satu Step di kanan untuk menguji pergantian gambar pada
              kotak kiri
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800">
            Live Preview
          </span>
        </div>

        <HowItWorksInteractiveCard
          heading={heading || "Panduan Mudah Memulai Belajar"}
          steps={steps}
          compact
        />
      </section>

      {/* Form Judul Utama & Daftar Kartu Step */}
      <section className="space-y-5 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="max-w-xl">
          <label
            htmlFor="how-heading-input"
            className="mb-1.5 block text-xs font-extrabold text-slate-800"
          >
            Judul Utama Section Cara Kerja
          </label>
          <input
            id="how-heading-input"
            type="text"
            maxLength={90}
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            placeholder="Contoh: Panduan Mudah Memulai Belajar"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {steps.map((step, idx) => {
            const isUploadingThis = uploadingStepId === step.id;

            return (
              <div
                key={step.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4"
              >
                <div className="space-y-3.5">
                  {/* Header Kartu Editor Step */}
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                    <span className="inline-flex items-center gap-2 text-xs font-black text-[#072c4d] uppercase">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#072c4d] text-[11px] text-white">
                        {idx + 1}
                      </span>
                      <span>Step {idx + 1}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0 || saving}
                        onClick={() => handleMoveStep(idx, -1)}
                        title="Geser naik"
                        aria-label={`Geser Step ${idx + 1} naik`}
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
                        disabled={idx === steps.length - 1 || saving}
                        onClick={() => handleMoveStep(idx, 1)}
                        title="Geser turun"
                        aria-label={`Geser Step ${idx + 1} turun`}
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
                        disabled={steps.length <= 2 || saving}
                        onClick={() => handleRemoveStep(idx)}
                        className="ml-1 cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 disabled:opacity-35"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  {/* Input Judul Step */}
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      Judul Step {idx + 1}
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={step.title}
                      onChange={(e) =>
                        updateStep(idx, { title: e.target.value })
                      }
                      placeholder="Contoh: Daftar Akun Gratis"
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:outline-none"
                    />
                  </div>

                  {/* Input Deskripsi Step */}
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      Penjelasan Singkat
                    </label>
                    <textarea
                      rows={2}
                      maxLength={220}
                      value={step.description}
                      onChange={(e) =>
                        updateStep(idx, { description: e.target.value })
                      }
                      placeholder="Tuliskan deskripsi langkah ini..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                    />
                  </div>

                  {/* Unggah Gambar / URL Gambar Khusus Step Ini */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-extrabold text-slate-700">
                        Gambar Kotak Kiri (Step {idx + 1})
                      </label>
                      {step.imageUrl.trim() && (
                        <button
                          type="button"
                          onClick={() => updateStep(idx, { imageUrl: "" })}
                          className="cursor-pointer text-[11px] font-bold text-red-600 hover:underline"
                        >
                          Kosongkan Gambar
                        </button>
                      )}
                    </div>

                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={Boolean(uploadingStepId) || saving}
                      onChange={(e) => handleUploadStepImage(idx, step.id, e)}
                      className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-700 file:mr-2.5 file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3 file:py-1 file:text-[11px] file:font-bold file:text-white hover:file:bg-[#04182b]"
                    />
                    {isUploadingThis && (
                      <p className="text-[11px] font-bold text-[#0c4f82]">
                        Mengunggah gambar Step {idx + 1}...
                      </p>
                    )}

                    <input
                      type="text"
                      value={step.imageUrl}
                      onChange={(e) =>
                        updateStep(idx, { imageUrl: e.target.value })
                      }
                      placeholder="Kosongkan untuk latar biru polos, atau tempel URL https://..."
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-[#072c4d] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Tombol Simpan & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={saving || Boolean(uploadingStepId)}
            onClick={handleReset}
            className="h-10 cursor-pointer rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Reset ke 4 Step Bawaan
          </button>

          <button
            type="button"
            disabled={saving || Boolean(uploadingStepId)}
            onClick={handleSave}
            className="h-10 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-6 text-xs font-extrabold text-[#04182b] shadow-sm transition hover:brightness-105 disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan Cara Kerja"}
          </button>
        </div>
      </section>
    </div>
  );
}
