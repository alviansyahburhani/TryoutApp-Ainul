"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLoadingOverlay } from "@/components/brand-loading-overlay";
import { ParticipantLeaderboardPanel } from "@/components/leaderboard/participant-leaderboard-view";
import {
  addQuestionsToTryoutAction,
  deleteQuestionAction,
  startTryoutAttemptAction,
  submitTryoutAttemptAction,
  updateTryoutSettingsAction,
  type QuestionDraftInput,
  type SubmitTryoutResult,
} from "@/app/actions/tryout-actions";
import { MathText } from "@/components/tryouts/math-text";
import {
  createEmptyQuestionDraft,
  QuestionListBuilder,
  validateQuestionDrafts,
} from "@/components/tryouts/question-list-builder";

export type ExamOptionItem = {
  id: string;
  label: string;
  content: string;
  imageUrl: string | null;
};

export type ExamQuestionItem = {
  id: string;
  sortOrder: number;
  section: string;
  type: "SINGLE_CHOICE" | "WEIGHTED_CHOICE";
  content: string;
  imageUrl: string | null;
  options: ExamOptionItem[];
  isLocked: boolean; // true jika sortOrder > freeQuestionLimit dan peserta belum Premium
};

function formatCountdown(secondsLeft: number): string {
  const safe = Math.max(0, secondsLeft);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Kanvas Siluet Soal Blur Anti-Inspect Element untuk Nomor Soal > freeQuestionLimit.
 * Server sama sekali TIDAK mengirim isi pertanyaan, gambar, maupun pilihan jawaban soal yang terkunci.
 */
function InspectProofLockedQuestionCard({
  question,
  freeQuestionLimit,
  onSubmitUnlockedNow,
  answeredUnlockedCount,
}: {
  question: ExamQuestionItem;
  freeQuestionLimit: number;
  onSubmitUnlockedNow: () => void;
  answeredUnlockedCount: number;
}) {
  const decoyCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = decoyCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 720;
    const h = 480;
    canvas.width = w;
    canvas.height = h;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    // Siluet Pertanyaan
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(36, 32, 160, 16);
    const qLines = [640, 610, 580, 420];
    qLines.forEach((lw, idx) => {
      ctx.fillRect(36, 70 + idx * 24, lw, 12);
    });

    // Siluet 5 Pilihan Jawaban A-E
    for (let i = 0; i < 5; i++) {
      const y = 190 + i * 52;
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(36, y, 648, 42);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(48, y + 10, 22, 22);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(84, y + 15, 360 - (i % 3) * 45, 12);
    }
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs select-none">
      {/* Canvas Siluet Kabur (Tidak ada data soal asli di DOM) */}
      <canvas
        ref={decoyCanvasRef}
        aria-hidden="true"
        className="block h-auto w-full blur-[5px] pointer-events-none select-none"
      />

      {/* Overlay Kartu Paywall Upgrade Pro */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-white/60 via-white/88 to-white/96 p-5 text-center backdrop-blur-[2px]">
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xl sm:p-7">
          <div
            aria-hidden="true"
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#072c4d] text-amber-300 shadow-md"
          >
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
            </svg>
          </div>

          <span className="mt-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-[10px] font-extrabold tracking-wide text-amber-900 uppercase">
            Soal #{question.sortOrder} ({question.section}) • Terkunci
          </span>

          <h3 className="mt-2.5 text-lg font-extrabold text-slate-900 sm:text-xl">
            Batas Nomor Soal Gratis Tercapai
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Pada paket tryout ini, akun gratis dibatasi hingga{" "}
            <strong>Soal Nomor {freeQuestionLimit}</strong>. Upgrade ke paket{" "}
            <strong>Pro / Premium</strong> untuk membuka{" "}
            <strong>Soal Nomor {question.sortOrder}</strong> beserta seluruh soal
            dan pembahasan lengkap.
          </p>

          <div className="mt-5 flex flex-col items-center justify-center gap-2.5">
            <Link
              href="/dashboard/billing"
              className="flex h-11 w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-6 text-xs font-extrabold text-[#04182b] shadow-md transition hover:brightness-105"
            >
              Upgrade ke Paket Pro Sekarang
            </Link>

            {answeredUnlockedCount > 0 && (
              <button
                type="button"
                onClick={onSubmitUnlockedNow}
                className="flex h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-[#072c4d] bg-white px-4 text-xs font-bold text-[#072c4d] transition hover:bg-sky-50"
              >
                Kumpulkan &amp; Lihat Skor Soal Gratis (1–{freeQuestionLimit})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CatExamRoom({
  tryoutData,
  questions: initialQuestions,
  userId,
  isAdmin,
  isPremium,
  initialResult = null,
  activeServerAttempt = null,
}: {
  tryoutData: {
    id: string;
    slug: string;
    title: string;
    category: string;
    description: string;
    coverUrl?: string | null;
    durationMinutes: number;
    freeQuestionLimit: number;
    passingScore: number;
    isPublished: boolean;
  };
  questions: ExamQuestionItem[];
  userId?: string;
  isAdmin: boolean;
  isPremium: boolean;
  initialResult?: SubmitTryoutResult | null;
  activeServerAttempt?: {
    attemptId: string;
    startedAtIso: string;
    deadlineAtIso: string;
  } | null;
}) {
  const router = useRouter();
  const legacyStorageKey = `tryout_cat_state_${tryoutData.id}`;
  const storageKey = userId
    ? `tryout_cat_state_${userId}_${tryoutData.id}`
    : legacyStorageKey;

  const [questions, setQuestions] =
    useState<ExamQuestionItem[]>(initialQuestions);
  const [startingExam, setStartingExam] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hasStarted, setHasStarted] = useState(false);
  const [pendingExitUrl, setPendingExitUrl] = useState<string | null>(null);
  const [attemptId, setAttemptId] = useState<string>("");
  const [startedAtIso, setStartedAtIso] = useState<string>("");
  const [deadlineMs, setDeadlineMs] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState(
    tryoutData.durationMinutes * 60,
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [result, setResult] = useState<SubmitTryoutResult | null>(
    initialResult ?? null,
  );

  // Modal Admin: Tambah / Import Soal Baru langsung di dalam ruang tryout
  const [addQuestionsOpen, setAddQuestionsOpen] = useState(false);
  const [newQuestionSlots, setNewQuestionSlots] = useState<
    QuestionDraftInput[]
  >([createEmptyQuestionDraft("TWK")]);
  const [addingQuestions, setAddingQuestions] = useState(false);
  const [addQuestionsError, setAddQuestionsError] = useState("");
  const [addAttempted, setAddAttempted] = useState(false);
  const [resultTab, setResultTab] = useState<"review" | "leaderboard">(
    "review",
  );

  function preventEnterKeySubmit(e: React.KeyboardEvent) {
    if (e.key !== "Enter") return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const tag = target.tagName.toLowerCase();
    if (tag === "input" || tag === "select") {
      e.preventDefault();
    }
  }

  const autoSubmittedRef = useRef(false);
  const latestExamRef = useRef<{
    answers: Record<string, string>;
    attemptId: string;
    deadlineMs: number;
    submitting: boolean;
    hasResult: boolean;
  }>({
    answers: {},
    attemptId: "",
    deadlineMs: 0,
    submitting: false,
    hasResult: false,
  });

  useEffect(() => {
    latestExamRef.current = {
      answers,
      attemptId,
      deadlineMs,
      submitting,
      hasResult: Boolean(result),
    };
  }, [answers, attemptId, deadlineMs, submitting, result]);

  // Sinkronkan daftar soal jika Admin menambah/menghapus soal lalu memicu router.refresh()
  useEffect(() => {
    setQuestions(initialQuestions);
  }, [initialQuestions]);

  // Pulihkan sesi ujian yang sedang berjalan dari server (activeServerAttempt) + jawaban sementara di sessionStorage
  useEffect(() => {
    if (initialResult) return;
    const timer = window.setTimeout(() => {
      try {
        if (userId && storageKey !== legacyStorageKey) {
          window.sessionStorage.removeItem(legacyStorageKey);
        }

        // Hanya izinkan pemulihan sesi jika benar-benar ada attempt ONGOING aktif di server
        if (!activeServerAttempt) {
          window.sessionStorage.removeItem(storageKey);
          return;
        }

        const serverDeadlineMs = new Date(
          activeServerAttempt.deadlineAtIso,
        ).getTime();
        if (
          Number.isNaN(serverDeadlineMs) ||
          Date.now() > serverDeadlineMs + 60_000
        ) {
          window.sessionStorage.removeItem(storageKey);
          return;
        }

        const sanitizedAnswers: Record<string, string> = {};
        const savedRaw = window.sessionStorage.getItem(storageKey);
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw) as {
            attemptId?: string;
            answers?: Record<string, string>;
          };
          if (
            (!parsed.attemptId ||
              parsed.attemptId === activeServerAttempt.attemptId) &&
            parsed.answers &&
            typeof parsed.answers === "object"
          ) {
            for (const q of initialQuestions) {
              if (q.isLocked) continue;
              const candidateOptId = parsed.answers[q.id];
              if (
                typeof candidateOptId === "string" &&
                q.options.some((opt) => opt.id === candidateOptId)
              ) {
                sanitizedAnswers[q.id] = candidateOptId;
              }
            }
          }
        }

        const remaining = Math.max(
          0,
          Math.ceil((serverDeadlineMs - Date.now()) / 1000),
        );

        latestExamRef.current.answers = sanitizedAnswers;
        latestExamRef.current.attemptId = activeServerAttempt.attemptId;
        latestExamRef.current.deadlineMs = serverDeadlineMs;

        setAnswers(sanitizedAnswers);
        setAttemptId(activeServerAttempt.attemptId);
        setStartedAtIso(activeServerAttempt.startedAtIso);
        setDeadlineMs(serverDeadlineMs);
        setSecondsLeft(remaining);
        setHasStarted(true);
      } catch {
        // ignore
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [
    storageKey,
    legacyStorageKey,
    userId,
    initialQuestions,
    initialResult,
    activeServerAttempt,
  ]);

  // Saat ujian sudah dimulai (hasStarted = true dan belum selesai), otomatis kecilkan (collapse) Sidebar
  useEffect(() => {
    if (hasStarted && !result) {
      window.dispatchEvent(
        new CustomEvent("tryout:sidebar", { detail: { collapsed: true } }),
      );
    }
  }, [hasStarted, result]);

  // Simpan perubahan jawaban ke sessionStorage selama ujian sedang berlangsung
  useEffect(() => {
    if (!hasStarted || !startedAtIso || !deadlineMs) return;
    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          hasStarted: true,
          answers,
          attemptId,
          startedAtIso,
          deadlineMs,
        }),
      );
    } catch {
      // ignore
    }
  }, [hasStarted, answers, attemptId, startedAtIso, deadlineMs, storageKey]);

  // Proteksi Anti-Keluar Sembarangan ketika ujian sedang berlangsung:
  // 1) Tahan klik pada semua link navigasi (Sidebar, Topbar, Breadcrumb) & tampilkan Pop-Up Peringatan
  // 2) Tahan percobaan tutup tab / refresh browser (beforeunload)
  useEffect(() => {
    const isExamOngoing = hasStarted && !result && questions.length > 0;
    if (!isExamOngoing) return;

    function handleBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }

    function handleDocumentClickCapture(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("javascript:")) {
        return;
      }

      // Izinkan jika link adalah tombol Upgrade Billing dari dalam kartu paywall
      if (rawHref.startsWith("/dashboard/billing")) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      setPendingExitUrl(rawHref);
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClickCapture, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClickCapture, true);
    };
  }, [hasStarted, result, questions.length]);

  async function handleStartExamNow() {
    if (startingExam) return;
    setSubmitError("");
    setStartingExam(true);
    try {
      const startRes = await startTryoutAttemptAction({
        tryoutId: tryoutData.id,
      });
      if (!startRes.ok || !startRes.attemptId || !startRes.deadlineAtIso) {
        setSubmitError(
          startRes.error || "Gagal memulai sesi ujian. Silakan coba lagi.",
        );
        return;
      }

      if (startRes.questions) {
        setQuestions(startRes.questions);
      }

      const nowIso = startRes.startedAtIso ?? new Date().toISOString();
      const nextDeadlineMs = new Date(startRes.deadlineAtIso).getTime();
      const remaining = Math.max(
        0,
        Math.ceil((nextDeadlineMs - Date.now()) / 1000),
      );
      autoSubmittedRef.current = false;
      latestExamRef.current = {
        answers: {},
        attemptId: startRes.attemptId,
        deadlineMs: nextDeadlineMs,
        submitting: false,
        hasResult: false,
      };

      setAnswers({});
      setCurrentIndex(0);
      setAttemptId(startRes.attemptId);
      setStartedAtIso(nowIso);
      setDeadlineMs(nextDeadlineMs);
      setSecondsLeft(remaining);
      setHasStarted(true);

      // Kecilkan sidebar otomatis saat mulai mengerjakan soal
      window.dispatchEvent(
        new CustomEvent("tryout:sidebar", { detail: { collapsed: true } }),
      );

      try {
        window.sessionStorage.setItem(
          storageKey,
          JSON.stringify({
            hasStarted: true,
            answers: {},
            attemptId: startRes.attemptId,
            startedAtIso: nowIso,
            deadlineMs: nextDeadlineMs,
          }),
        );
      } catch {
        // ignore
      }
    } catch {
      setSubmitError("Terjadi kesalahan jaringan saat memulai sesi ujian.");
    } finally {
      setStartingExam(false);
    }
  }

  function handleSelectOption(questionId: string, optionId: string) {
    if (latestExamRef.current.submitting || latestExamRef.current.hasResult) {
      return;
    }
    const nextAnswers = {
      ...latestExamRef.current.answers,
      [questionId]: optionId,
    };
    latestExamRef.current.answers = nextAnswers;
    setSubmitError("");
    setAnswers(nextAnswers);
  }

  function handleConfirmDiscardAndExit() {
    const destination = pendingExitUrl || "/dashboard/tryouts";
    setPendingExitUrl(null);
    setHasStarted(false);
    setDeadlineMs(0);
    latestExamRef.current.answers = {};
    setAnswers({});
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    window.dispatchEvent(
      new CustomEvent("tryout:sidebar", { detail: { collapsed: false } }),
    );
    router.push(destination);
  }

  async function handleFinishExam() {
    if (latestExamRef.current.submitting || latestExamRef.current.hasResult) {
      return;
    }
    latestExamRef.current.submitting = true;
    setSubmitting(true);
    setSubmitError("");
    setConfirmSubmitOpen(false);

    const latestAnswers = { ...latestExamRef.current.answers };
    const latestAttemptId = latestExamRef.current.attemptId;

    try {
      const res = await submitTryoutAttemptAction({
        tryoutId: tryoutData.id,
        tryoutSlug: tryoutData.slug,
        attemptId: latestAttemptId || undefined,
        answers: latestAnswers,
      });

      if (res.ok) {
        latestExamRef.current.hasResult = true;
        setResult(res);
        try {
          window.sessionStorage.removeItem(storageKey);
        } catch {
          // ignore
        }
        return;
      }

      if (res.expired) {
        try {
          window.sessionStorage.removeItem(storageKey);
        } catch {
          // ignore
        }
        latestExamRef.current.answers = {};
        latestExamRef.current.attemptId = "";
        latestExamRef.current.deadlineMs = 0;
        setAnswers({});
        setAttemptId("");
        setDeadlineMs(0);
        setHasStarted(false);
      }

      setSubmitError(
        res.error ||
        "Gagal mengumpulkan jawaban ujian. Silakan klik Coba Kirim Ulang.",
      );
    } catch {
      setSubmitError(
        "Koneksi ke server terputus saat mengirim jawaban. Jawaban Anda tetap tersimpan di layar—klik Coba Kirim Ulang.",
      );
    } finally {
      latestExamRef.current.submitting = false;
      setSubmitting(false);
    }
  }

  const finishExamFnRef = useRef(handleFinishExam);
  useEffect(() => {
    finishExamFnRef.current = handleFinishExam;
  });

  // Hitung mundur timer akurat berbasis deadlineMs & Auto-Submit dengan jawaban paling mutakhir saat waktu habis (00:00)
  useEffect(() => {
    if (!hasStarted || questions.length === 0 || result || submitting) return;

    const interval = window.setInterval(() => {
      const targetDeadline = latestExamRef.current.deadlineMs;
      if (targetDeadline <= 0) return;

      const remaining = Math.max(
        0,
        Math.ceil((targetDeadline - Date.now()) / 1000),
      );
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        window.clearInterval(interval);
        if (!autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          void finishExamFnRef.current();
        }
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [hasStarted, questions.length, result, submitting]);

  async function handleAdminAddQuestionsSubmit() {
    setAddAttempted(true);
    setAddQuestionsError("");

    const questionIssues = validateQuestionDrafts(
      newQuestionSlots,
      questions.length + 1,
    );
    if (questionIssues.length > 0) {
      const firstIssue = questionIssues[0];
      if (firstIssue.missingPrompt) {
        setAddQuestionsError(
          `Soal #${firstIssue.questionNumber}: Teks pertanyaan masih kosong. Mohon isi pertanyaan terlebih dahulu.`,
        );
      } else {
        setAddQuestionsError(
          `Soal #${firstIssue.questionNumber}: Pilihan jawaban (${firstIssue.missingOptionLabels.join(", ")}) masih kosong.`,
        );
      }
      return;
    }

    setAddingQuestions(true);
    try {
      const res = await addQuestionsToTryoutAction({
        tryoutId: tryoutData.id,
        tryoutSlug: tryoutData.slug,
        questions: newQuestionSlots,
      });
      if (!res.ok) {
        setAddQuestionsError(res.error || "Gagal menyimpan soal baru.");
        setAddingQuestions(false);
        return;
      }
      setAddQuestionsOpen(false);
      setAddAttempted(false);
      setNewQuestionSlots([createEmptyQuestionDraft("TWK")]);
      setAddingQuestions(false);
      router.refresh();
    } catch {
      setAddingQuestions(false);
      setAddQuestionsError("Terjadi kesalahan saat menyimpan soal.");
    }
  }

  function handleRetakeExam() {
    latestExamRef.current = {
      answers: {},
      attemptId: "",
      deadlineMs: 0,
      submitting: false,
      hasResult: false,
    };
    setResult(null);
    setResultTab("review");
    setSubmitError("");
    setAnswers({});
    setAttemptId("");
    setDeadlineMs(0);
    setCurrentIndex(0);
    setHasStarted(false);
    setSecondsLeft(tryoutData.durationMinutes * 60);
    if (!isAdmin) {
      // Kosongkan kembali isi soal di client sampai peserta benar-benar klik "Mulai Kerjakan Sekarang"
      setQuestions((prev) =>
        prev.map((q) => ({
          ...q,
          content: "",
          imageUrl: null,
          options: [],
        })),
      );
    }
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    if (initialResult) {
      router.replace(`/dashboard/tryouts/${tryoutData.slug}`);
    }
  }

  const currentQuestion = questions[currentIndex] ?? null;
  const unlockedQuestions = questions.filter((q) => !q.isLocked);
  const answeredCount = unlockedQuestions.filter((q) =>
    Boolean(answers[q.id]),
  ).length;

  // Navigasi Keyboard Aman (HANYA Panah Kiri/Kanan untuk pindah nomor soal; huruf A-E dinonaktifkan agar tidak salah pencet)
  useEffect(() => {
    const isExamActive =
      hasStarted &&
      !result &&
      !submitting &&
      !confirmSubmitOpen &&
      !addQuestionsOpen &&
      !pendingExitUrl &&
      questions.length > 0;

    if (!isExamActive) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.repeat) return;
      // Abaikan jika user sedang mengetik di dalam input / textarea / select
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // 1. Tombol Panah Kanan -> lanjut ke Soal Selanjutnya
      if (e.key === "ArrowRight") {
        if (currentIndex < questions.length - 1) {
          e.preventDefault();
          setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
        }
        return;
      }

      // 2. Tombol Panah Kiri -> kembali ke Soal Sebelumnya
      if (e.key === "ArrowLeft") {
        if (currentIndex > 0) {
          e.preventDefault();
          setCurrentIndex((i) => Math.max(0, i - 1));
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    hasStarted,
    result,
    submitting,
    confirmSubmitOpen,
    addQuestionsOpen,
    pendingExitUrl,
    questions.length,
    currentIndex,
  ]);

  // Kirim metadata judul & kategori tryout ke Breadcrumb Topbar
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("tryout:breadcrumb", {
        detail: {
          pathname: `/dashboard/tryouts/${tryoutData.slug}`,
          category: tryoutData.category,
          title: tryoutData.title,
        },
      }),
    );
  }, [tryoutData.slug, tryoutData.category, tryoutData.title]);

  return (
    <div className="space-y-4">
      {/* ==================== 1 LOADER SAJA: OVERLAY BLUR SERASI DENGAN GLOBAL LOADING.TSX ==================== */}
      {(submitting || addingQuestions || startingExam) && (
        <BrandLoadingOverlay />
      )}

      {submitError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-bold text-red-900 shadow-2xs"
        >
          <span>{submitError}</span>
          <div className="flex items-center gap-2">
            {hasStarted && !result && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  autoSubmittedRef.current = false;
                  void handleFinishExam();
                }}
                className="cursor-pointer rounded-xl bg-red-700 px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-red-800 disabled:opacity-50"
              >
                Coba Kirim Ulang
              </button>
            )}
            <button
              type="button"
              onClick={() => setSubmitError("")}
              className="cursor-pointer rounded-lg px-2 py-1 text-xs font-extrabold hover:bg-red-100"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Header Atas Tryout (Serasi dengan Header Modul: Badge Orange, Judul, Deskripsi + Gambar Menyatu) */}
      <div className="relative overflow-hidden rounded-[28px] border border-[#0c4f82]/40 bg-[#072c4d] p-6 text-white shadow-xl sm:px-9 sm:py-8">
        {tryoutData.coverUrl ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-full sm:w-[65%]"
          >
            <img
              src={tryoutData.coverUrl}
              alt=""
              style={{
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.15) 22%, rgba(0,0,0,0.75) 55%, black 85%)",
                maskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.15) 22%, rgba(0,0,0,0.75) 55%, black 85%)",
              }}
              className="h-full w-full object-cover object-center opacity-50 sm:opacity-85"
            />
          </div>
        ) : (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 h-full w-[420px] text-sky-300/10"
            viewBox="0 0 400 220"
            fill="none"
          >
            <circle cx="330" cy="40" r="115" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="330" cy="40" r="78" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 6" />
            <circle cx="330" cy="40" r="42" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        )}

        <div
          aria-hidden="true"
          className="absolute top-6 bottom-6 left-0 w-1.5 rounded-r-full bg-[#D7AE46] shadow-[0_0_14px_rgba(215,174,70,0.75)]"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-[#04182b] uppercase shadow-[0_4px_14px_rgba(215,174,70,0.4)]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#04182b]"
              />
              {tryoutData.category}
            </span>

            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white drop-shadow-2xs sm:text-[28px] sm:leading-tight">
              {tryoutData.title}
            </h1>

            <p className="mt-1.5 border-l-2 border-sky-300/35 pl-3 text-xs leading-relaxed text-sky-100/90 sm:text-sm">
              {tryoutData.description}
            </p>
          </div>

          {/* Panel Kontrol Cepat Admin: Atur Waktu (Menit), Batas Nomor Soal Gratis, & Tambah Soal */}
          {isAdmin && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-white/20 bg-[#04182b]/55 p-4 shadow-lg backdrop-blur-md">
              <form
                action={updateTryoutSettingsAction}
                onKeyDown={preventEnterKeySubmit}
                className="flex flex-wrap items-center gap-2"
              >
                <input type="hidden" name="tryoutId" value={tryoutData.id} />

                <label
                  htmlFor="to-dur-quick"
                  className="text-xs font-bold text-sky-100"
                >
                  Waktu (Mnt):
                </label>
                <input
                  id="to-dur-quick"
                  type="number"
                  name="durationMinutes"
                  min={5}
                  max={300}
                  defaultValue={tryoutData.durationMinutes}
                  className="h-8 w-15 rounded-lg border border-white/25 bg-white px-2 text-center text-xs font-extrabold text-slate-900"
                />

                <label
                  htmlFor="to-free-quick"
                  className="text-xs font-bold text-sky-100"
                >
                  Gratis s/d Soal:
                </label>
                <input
                  id="to-free-quick"
                  type="number"
                  name="freeQuestionLimit"
                  min={0}
                  max={500}
                  defaultValue={tryoutData.freeQuestionLimit}
                  className="h-8 w-15 rounded-lg border border-white/25 bg-white px-2 text-center text-xs font-extrabold text-slate-900"
                />

                <label className="flex items-center gap-1.5 text-xs font-semibold text-sky-100">
                  <input
                    type="checkbox"
                    name="isPublished"
                    defaultChecked={tryoutData.isPublished}
                    className="h-3.5 w-3.5 accent-[#D7AE46]"
                  />
                  Published
                </label>

                <button
                  type="submit"
                  className="h-8 cursor-pointer rounded-lg bg-white px-3 text-xs font-bold text-[#072c4d] transition hover:bg-sky-50"
                >
                  Simpan
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setAddAttempted(false);
                  setAddQuestionsError("");
                  setAddQuestionsOpen(true);
                }}
                className="h-9 w-full cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-3 text-xs font-extrabold text-[#04182b] shadow-xs transition hover:brightness-105"
              >
                + Tambah / Import Soal (CSV, Gambar &amp; Kuadrat)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ==================== KONDISI 1: BELUM ADA SOAL ==================== */}
      {questions.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white py-14 text-center shadow-xs">
          <p className="text-sm font-bold text-slate-800">
            Belum ada soal di dalam paket simulasi tryout ini.
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setAddQuestionsOpen(true)}
              className="mt-4 h-10 cursor-pointer rounded-full bg-[#072c4d] px-5 text-xs font-bold text-white"
            >
              + Tambah / Import Soal Pertama
            </button>
          )}
        </div>
      ) : result ? (
        /* ==================== KONDISI 2: LAYAR HASIL SKOR & PEMBAHASAN LENGKAP ==================== */
        <div className="space-y-6">
          {/* Ringkasan Skor Utama */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
              <div>
                <span
                  className={`inline-block rounded-full px-3.5 py-1 text-xs font-extrabold uppercase ${result.isPassed
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-amber-100 text-amber-900"
                    }`}
                >
                  {result.isPassed
                    ? "Memenuhi Passing Grade"
                    : "Belum Memenuhi Passing Grade"}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
                  Hasil Evaluasi &amp; Pembahasan Tryout
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Skor Anda telah tercatat otomatis ke grafik Statistik &amp;
                  Progres Dashboard.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleRetakeExam}
                  className="h-10 cursor-pointer rounded-xl border border-[#072c4d] bg-white px-4 text-xs font-bold text-[#072c4d] transition hover:bg-sky-50"
                >
                  Ulangi Simulasi
                </button>
                <Link
                  href="/dashboard"
                  className="flex h-10 items-center rounded-xl bg-[#072c4d] px-4 text-xs font-bold text-white transition hover:bg-[#04182b]"
                >
                  Lihat Statistik Dashboard
                </Link>
              </div>
            </div>

            {/* Kotak Angka Skor */}
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl bg-[#072c4d] p-4 text-white">
                <p className="text-[11px] font-bold text-sky-200 uppercase">
                  Total Skor Anda
                </p>
                <p className="mt-1 text-3xl font-extrabold">
                  {result.totalScore}
                  <span className="ml-1 text-xs font-normal text-sky-200">
                    / {result.maxPossibleScore}
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-sky-200">
                  Passing Grade: {result.passingScore}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="text-[11px] font-bold text-emerald-800 uppercase">
                  Jawaban Benar / Skor Maks
                </p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-900">
                  {result.correctCount} Soal
                </p>
              </div>

              <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
                <p className="text-[11px] font-bold text-red-800 uppercase">
                  Jawaban Kurang Tepat
                </p>
                <p className="mt-1 text-2xl font-extrabold text-red-900">
                  {result.wrongCount} Soal
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-bold text-slate-600 uppercase">
                  Tidak Dijawab
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-800">
                  {result.emptyCount} Soal
                </p>
              </div>
            </div>

            {/* Rincian Skor per Sub-Tes (TWK / TIU / TKP) */}
            {result.sectionBreakdowns && result.sectionBreakdowns.length > 0 && (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {result.sectionBreakdowns.map((sec) => (
                  <div
                    key={sec.section}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-2 py-0.5 text-[10px] font-extrabold text-[#04182b] uppercase">
                          {sec.section}
                        </span>
                        {sec.isPassed !== null && sec.isPassed !== undefined && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${sec.isPassed
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-red-100 text-red-700"
                              }`}
                          >
                            {sec.isPassed ? "Lulus" : "Belum Lulus"}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-bold text-slate-700">
                        {sec.questionCount} Soal
                        {sec.passingScore !== null && sec.passingScore !== undefined
                          ? ` • PG: ${sec.passingScore}`
                          : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-[#072c4d]">
                        {sec.score}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          / {sec.maxScore}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Segmented Switch: Pembahasan Soal vs Podium & Peringkat Peserta */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Evaluasi hasil ujian"
              className="inline-flex flex-wrap rounded-2xl bg-slate-200/75 p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={resultTab === "review"}
                onClick={() => setResultTab("review")}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
                  resultTab === "review"
                    ? "bg-[#072c4d] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>Pembahasan Soal</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                    resultTab === "review"
                      ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] text-[#04182b]"
                      : "bg-slate-300/70 text-slate-700"
                  }`}
                >
                  {result.reviewItems?.length ?? 0}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={resultTab === "leaderboard"}
                onClick={() => setResultTab("leaderboard")}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
                  resultTab === "leaderboard"
                    ? "bg-[#072c4d] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <svg
                  aria-hidden="true"
                  className={`h-4 w-4 ${
                    resultTab === "leaderboard"
                      ? "text-[#F3D77D]"
                      : "text-[#B88928]"
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M8 21h8" />
                  <path d="M12 17v4" />
                  <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                  <path d="M17 5h3a2 2 0 0 1 0 4h-3" />
                  <path d="M7 5H4a2 2 0 0 0 0 4h3" />
                </svg>
                <span>Peringkat Peserta</span>
              </button>
            </div>
          </div>

          {resultTab === "leaderboard" ? (
            <ParticipantLeaderboardPanel
              tryoutId={tryoutData.id}
              tryoutSlug={tryoutData.slug}
              refreshKey={result.attemptId ?? "submitted"}
            />
          ) : (
            /* Daftar Pembahasan Lengkap per Nomor Soal */
            <div className="space-y-4">
              <h3 className="text-base font-extrabold text-slate-900">
                Pembahasan Lengkap Setiap Nomor Soal
              </h3>

              {result.reviewItems?.map((rev) => {
              const qObj = questions.find((item) => item.id === rev.questionId);
              if (!qObj) return null;

              return (
                <div
                  key={rev.questionId}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#072c4d] px-2.5 py-1 text-xs font-extrabold text-white">
                        Soal #{rev.sortOrder}
                      </span>
                      <span className="rounded-md bg-[#F3D77D]/30 px-2 py-0.5 text-[11px] font-extrabold text-[#8A6418]">
                        {rev.section}
                      </span>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold ${rev.earnedScore >= rev.maxQuestionScore
                          ? "bg-emerald-100 text-emerald-900"
                          : rev.earnedScore > 0
                            ? "bg-sky-100 text-[#072c4d]"
                            : "bg-red-100 text-red-800"
                        }`}
                    >
                      +{rev.earnedScore} Poin (Kunci: {rev.correctLabel})
                    </span>
                  </div>

                  {/* Isi Pertanyaan */}
                  <div className="mt-3 text-sm leading-relaxed font-semibold text-slate-900">
                    <MathText text={qObj.content} />
                  </div>

                  {qObj.imageUrl && (
                    <div className="mt-3">
                      <img
                        src={qObj.imageUrl}
                        alt={`Gambar soal ${rev.sortOrder}`}
                        className="max-h-60 rounded-xl border border-slate-200 bg-slate-50 object-contain p-2"
                      />
                    </div>
                  )}

                  {/* Opsi Jawaban dengan Penanda Jawaban Peserta vs Kunci */}
                  <div className="mt-4 space-y-2">
                    {qObj.options.map((opt) => {
                      const scoreInfo = rev.optionScores.find(
                        (s) => s.id === opt.id,
                      );
                      const isUserChoice = rev.selectedOptionId === opt.id;
                      const isBestKey = Boolean(scoreInfo?.isCorrect);

                      return (
                        <div
                          key={opt.id}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${isBestKey
                              ? "border-emerald-400 bg-emerald-50/80 font-bold text-emerald-950"
                              : isUserChoice
                                ? "border-red-300 bg-red-50/70 font-bold text-red-950"
                                : "border-slate-200 bg-slate-50/60 text-slate-700"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${isBestKey
                                  ? "bg-emerald-600 text-white"
                                  : isUserChoice
                                    ? "bg-red-600 text-white"
                                    : "bg-white text-slate-700"
                                }`}
                            >
                              {opt.label}
                            </span>
                            <div>
                              <MathText text={opt.content} />
                              {opt.imageUrl && (
                                <img
                                  src={opt.imageUrl}
                                  alt={`Opsi ${opt.label}`}
                                  className="mt-1.5 max-h-24 rounded-lg border border-slate-200 bg-white object-contain p-1"
                                />
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {isUserChoice && (
                              <span className="rounded-md bg-slate-900/10 px-2 py-0.5 text-[10px] font-extrabold">
                                Jawaban Anda
                              </span>
                            )}
                            <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold shadow-2xs">
                              Skor: {scoreInfo?.score ?? 0}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Kotak Pembahasan */}
                  {rev.explanation && (
                    <div className="mt-4 rounded-xl border-l-4 border-[#0c4f82] bg-sky-50/70 p-3.5 text-xs leading-relaxed text-slate-800">
                      <p className="font-extrabold text-[#072c4d]">
                        Pembahasan:
                      </p>
                      <p className="mt-1">
                        <MathText text={rev.explanation} />
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          )}
        </div>
      ) : (
        /* ==================== KONDISI 3: RUANG UJIAN CAT AKTIF (SOAL DI KIRI + PANEL NOMOR & TIMER DI KANAN) ==================== */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Kolom Kiri (8/12): Soal Aktif atau Blur Paywall jika Nomor Soal Terkunci */}
          <div className="lg:col-span-8">
            {currentQuestion && currentQuestion.isLocked ? (
              <InspectProofLockedQuestionCard
                question={currentQuestion}
                freeQuestionLimit={tryoutData.freeQuestionLimit}
                answeredUnlockedCount={answeredCount}
                onSubmitUnlockedNow={() => setConfirmSubmitOpen(true)}
              />
            ) : currentQuestion ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                {/* Header Soal Aktif */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="rounded-xl bg-[#072c4d] px-3 py-1 text-xs font-extrabold text-white">
                      Soal No. {currentQuestion.sortOrder}
                    </span>
                    <span className="rounded-lg bg-[#D7AE46]/20 px-2.5 py-1 text-xs font-extrabold text-[#8A6418] uppercase">
                      {currentQuestion.section}
                    </span>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteQuestionAction(
                          currentQuestion.id,
                          tryoutData.id,
                          tryoutData.slug,
                        );
                        setCurrentIndex((prev) => Math.max(0, prev - 1));
                        router.refresh();
                      }}
                      className="cursor-pointer rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      Hapus Soal #{currentQuestion.sortOrder}
                    </button>
                  )}
                </div>

                {/* Pertanyaan Soal (Mendukung Rumus Kuadrat & Gambar) */}
                <div className="mt-5 text-sm leading-relaxed font-semibold text-slate-900 sm:text-base">
                  <MathText text={currentQuestion.content} />
                </div>

                {currentQuestion.imageUrl && (
                  <div className="mt-4">
                    <img
                      src={currentQuestion.imageUrl}
                      alt={`Gambar soal nomor ${currentQuestion.sortOrder}`}
                      className="max-h-72 rounded-2xl border border-slate-200 bg-slate-50 object-contain p-2 shadow-2xs"
                    />
                  </div>
                )}

                {/* Pilihan Jawaban A, B, C, D, E (Tanpa Ragu-ragu) */}
                <div
                  role="radiogroup"
                  aria-label={`Pilihan jawaban soal nomor ${currentQuestion.sortOrder}`}
                  className="mt-6 space-y-3"
                >
                  {currentQuestion.options.map((opt) => {
                    const isSelected = answers[currentQuestion.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        disabled={submitting}
                        aria-checked={isSelected}
                        onClick={() =>
                          handleSelectOption(currentQuestion.id, opt.id)
                        }
                        className={`flex w-full cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-70 ${isSelected
                            ? "border-[#072c4d] bg-sky-50/90 ring-2 ring-[#072c4d]/20"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                          }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold transition ${isSelected
                              ? "bg-[#072c4d] text-white shadow-2xs"
                              : "border border-slate-200 bg-slate-100 text-slate-700"
                            }`}
                        >
                          {opt.label}
                        </span>

                        <div className="flex-1 pt-1 text-xs leading-relaxed font-semibold text-slate-800 sm:text-sm">
                          <MathText text={opt.content} />
                          {opt.imageUrl && (
                            <img
                              src={opt.imageUrl}
                              alt={`Pilihan ${opt.label}`}
                              className="mt-2 max-h-36 rounded-xl border border-slate-200 bg-white object-contain p-1.5"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Tombol Navigasi Soal Sebelumnya & Selanjutnya + Info Pintasan Keyboard */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="h-10 cursor-pointer rounded-xl border border-slate-300 bg-white px-5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Soal Sebelumnya
                  </button>

                  <div className="hidden items-center gap-1.5 text-[11px] font-semibold text-slate-400 sm:flex">
                    <span>Navigasi Keyboard:</span>
                    <kbd className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-600">
                      ←
                    </kbd>
                    <kbd className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-600">
                      →
                    </kbd>
                    <span>Pindah Nomor Soal</span>
                  </div>

                  {currentIndex < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentIndex((i) =>
                          Math.min(questions.length - 1, i + 1),
                        )
                      }
                      className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-6 text-xs font-bold text-white shadow-xs transition hover:bg-[#04182b]"
                    >
                      Soal Selanjutnya
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmSubmitOpen(true)}
                      className="h-10 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-6 text-xs font-extrabold text-[#04182b] shadow-md transition hover:brightness-105"
                    >
                      Selesai &amp; Kumpulkan
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* Kolom Kanan (4/12): Panel Timer Hitung Mundur & Grid Nomor Soal */}
          <aside className="space-y-4 lg:col-span-4">
            {/* Kartu Timer Real-Time */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold text-slate-500 uppercase">
                    Sisa Waktu Ujian
                  </p>
                  <p
                    className={`mt-0.5 font-mono text-2xl font-extrabold ${secondsLeft <= 300 ? "text-red-600" : "text-[#072c4d]"
                      }`}
                  >
                    {formatCountdown(secondsLeft)}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">
                    Terjawab
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                    {answeredCount}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      / {unlockedQuestions.length}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="mt-4 h-11 w-full cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold text-[#04182b] shadow-md transition hover:brightness-105"
              >
                Selesai &amp; Kumpulkan Jawaban
              </button>
            </div>

            {/* Kartu Navigasi Nomor Soal (Sudah Dijawab / Belum Dijawab / Terkunci Pro) */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-xs font-extrabold text-slate-900 uppercase">
                  Navigasi Nomor Soal ({questions.length})
                </h2>
                {!isPremium && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                    Gratis 1–{tryoutData.freeQuestionLimit}
                  </span>
                )}
              </div>

              {/* Keterangan Warna (Hanya Dijawab, Belum Dijawab, dan Terkunci — Tanpa Ragu-ragu) */}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm bg-emerald-600" />
                  Dijawab
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm border border-slate-300 bg-slate-100" />
                  Belum
                </span>
                {!isPremium && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-amber-200" />
                    Pro
                  </span>
                )}
              </div>

              {/* Grid Tombol Nomor 1..N */}
              <div className="mt-4 grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = Boolean(answers[q.id]);

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      title={
                        q.isLocked
                          ? `Soal #${q.sortOrder} (Terkunci Pro)`
                          : `Soal #${q.sortOrder} (${q.section})`
                      }
                      className={`relative flex h-10 cursor-pointer items-center justify-center rounded-xl text-xs font-extrabold transition ${isCurrent
                          ? "ring-2 ring-[#072c4d] ring-offset-2 " +
                          (q.isLocked
                            ? "bg-amber-400 text-slate-950"
                            : isAnswered
                              ? "bg-emerald-600 text-white"
                              : "bg-[#072c4d] text-white")
                          : q.isLocked
                            ? "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                            : isAnswered
                              ? "bg-emerald-600 text-white hover:bg-emerald-700"
                              : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#072c4d]"
                        }`}
                    >
                      <span>{q.sortOrder}</span>
                      {q.isLocked && (
                        <svg
                          className="absolute top-1 right-1 h-2.5 w-2.5 text-amber-700"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== POP-UP BESAR 1: BRIEFING & TATA TERTIB SEBELUM MULAI UJIAN CAT ==================== */}
      {!hasStarted && !result && questions.length > 0 && !addQuestionsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Informasi Lengkap & Tata Tertib Simulasi Tryout"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white text-slate-900 shadow-2xl">
            {/* Header Biru Gradasi Pop-Up Briefing */}
            <div className="relative overflow-hidden bg-[linear-gradient(125deg,#0c4f82_0%,#072c4d_55%,#04182b_100%)] p-6 text-white sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-sky-400/20 blur-3xl"
              />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#04182b] uppercase shadow-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#04182b]" />
                {tryoutData.category}
              </span>
              <h2 className="mt-3 text-xl font-extrabold text-white sm:text-2xl">
                {tryoutData.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-sky-100/90">
                {tryoutData.description}
              </p>
            </div>

            {/* Isi Informasi Lengkap Paket & Aturan Pengerjaan */}
            <div className="space-y-5 p-6 sm:p-8">
              {/* Grid 4 Kotak Informasi Utama */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-center">
                  <p className="text-[10px] font-extrabold text-slate-500 uppercase">
                    Jumlah Soal
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#072c4d]">
                    {questions.length} Soal
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-center">
                  <p className="text-[10px] font-extrabold text-slate-500 uppercase">
                    Waktu Ujian
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#072c4d]">
                    {tryoutData.durationMinutes} Menit
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-center">
                  <p className="text-[10px] font-extrabold text-slate-500 uppercase">
                    Passing Grade
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-[#072c4d]">
                    {tryoutData.passingScore} Poin
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-center">
                  <p className="text-[10px] font-extrabold text-amber-800 uppercase">
                    Kuota Akses
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-amber-950">
                    {isPremium
                      ? "Full Akses Pro"
                      : `Gratis Soal 1–${tryoutData.freeQuestionLimit}`}
                  </p>
                </div>
              </div>

              {/* Kotak Tata Tertib & Peringatan Penting */}
              <div className="rounded-2xl border border-sky-200/80 bg-sky-50/60 p-4">
                <h3 className="text-xs font-extrabold text-[#072c4d] uppercase">
                  Ketentuan &amp; Tata Tertib Simulasi CAT:
                </h3>
                <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0c4f82]" />
                    <span>
                      <strong>Timer berjalan otomatis</strong> begitu Anda
                      menekan tombol <strong>Mulai Kerjakan Sekarang</strong>{" "}
                      dan jawaban akan otomatis dikumpulkan ketika waktu habis.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0c4f82]" />
                    <span>
                      <strong>Fokus Layar Penuh:</strong> Menu sidebar di kiri
                      akan otomatis diperkecil selama ujian berlangsung agar
                      layar soal lebih lega.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B88928]" />
                    <span>
                      <strong>Dilarang Keluar Sebelum Submit:</strong> Jika Anda
                      keluar atau berpindah halaman sebelum menekan{" "}
                      <em>Selesai &amp; Kumpulkan</em>, maka{" "}
                      <strong>
                        seluruh jawaban yang telah dikerjakan akan hilang
                      </strong>
                      .
                    </span>
                  </li>
                </ul>
              </div>

              {/* Tombol Aksi di Bawah Pop-Up Briefing */}
              <div className="flex flex-col-reverse items-center justify-end gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                <Link
                  href="/dashboard/tryouts"
                  className="flex h-11 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                >
                  Kembali ke Daftar Tryout
                </Link>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setAddQuestionsOpen(true)}
                    className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-[#072c4d] bg-white px-5 text-xs font-bold text-[#072c4d] transition hover:bg-sky-50 sm:w-auto"
                  >
                    + Tambah / Import Soal
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleStartExamNow}
                  className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-7 text-xs font-extrabold text-[#04182b] shadow-lg transition hover:brightness-105 sm:w-auto"
                >
                  Mulai Kerjakan Sekarang
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== POP-UP PERINGATAN KELUAR UJIAN (ANTI-KELUAR SEMBARANGAN) ==================== */}
      {pendingExitUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Peringatan Keluar dari Simulasi Tryout"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl sm:p-7">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <svg
                className="h-7 w-7"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
            </div>

            <h3 className="mt-4 text-lg font-extrabold text-slate-900">
              Yakin Ingin Keluar dari Ujian?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Anda masih dalam proses pengerjaan soal (
              <strong>{answeredCount} soal</strong> telah dijawab). Jika Anda
              keluar sekarang,{" "}
              <strong className="text-red-600">
                seluruh jawaban yang telah Anda kerjakan akan hilang
              </strong>{" "}
              dan tidak tersimpan.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setPendingExitUrl(null)}
                className="h-11 flex-1 cursor-pointer rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#04182b]"
              >
                Lanjutkan Mengerjakan
              </button>
              <button
                type="button"
                onClick={handleConfirmDiscardAndExit}
                className="h-11 flex-1 cursor-pointer rounded-xl border border-red-200 bg-red-50 px-4 text-xs font-bold text-red-700 transition hover:bg-red-100"
              >
                Ya, Keluar &amp; Hapus Jawaban
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL KONFIRMASI KUMPULKAN JAWABAN ==================== */}
      {confirmSubmitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi Kumpulkan Jawaban"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              Kumpulkan Jawaban Sekarang?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Anda telah menjawab <strong>{answeredCount}</strong> dari{" "}
              <strong>{unlockedQuestions.length}</strong> soal yang terbuka.
              Setelah dikumpulkan, skor dan pembahasan lengkap akan langsung
              ditampilkan.
            </p>

            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="h-10 flex-1 cursor-pointer rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Periksa Kembali
              </button>
              <button
                type="button"
                onClick={handleFinishExam}
                className="h-10 flex-1 cursor-pointer rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#04182b]"
              >
                Ya, Kumpulkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL ADMIN: TAMBAH / IMPORT SOAL BARU DI RUANG UJIAN ==================== */}
      {isAdmin && addQuestionsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah atau Import Soal Tryout"
          onKeyDown={preventEnterKeySubmit}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Tambah / Import Soal ke Paket Ini
                </h2>
                <p className="text-xs text-slate-600">
                  Import dari Excel/CSV untuk diedit di preview, atau ketik
                  manual dengan simbol kuadrat &amp; gambar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddQuestionsOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <QuestionListBuilder
                questions={newQuestionSlots}
                setQuestions={setNewQuestionSlots}
                startNumber={questions.length + 1}
                showValidation={addAttempted}
                topError={addQuestionsError}
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddQuestionsOpen(false)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={addingQuestions}
                  onClick={handleAdminAddQuestionsSubmit}
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
                >
                  {addingQuestions
                    ? "Menyimpan..."
                    : `Simpan Soal (${newQuestionSlots.length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
