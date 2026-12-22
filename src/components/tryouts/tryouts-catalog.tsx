"use client";

import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type FormEvent,
  type KeyboardEvent,
  type SetStateAction,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLoadingOverlay } from "@/components/brand-loading-overlay";
import { ConfirmActionModal } from "@/components/confirm-action-modal";
import { ParticipantLeaderboardModal } from "@/components/leaderboard/participant-leaderboard-view";
import { uploadFileClient } from "@/lib/client-upload";
import {
  createTryoutAction,
  deleteQuestionAction,
  deleteTryoutAction,
  toggleTryoutPublishAction,
  updateTryoutFullAction,
  type QuestionDraftInput,
  type TryoutActionState,
} from "@/app/actions/tryout-actions";
import {
  createEmptyQuestionDraft,
  QuestionListBuilder,
  validateQuestionDrafts,
} from "@/components/tryouts/question-list-builder";

export type CatalogQuestionInfo = {
  id: string;
  sortOrder: number;
  section: string;
  content: string;
};

export type CatalogTryoutItem = {
  id: string;
  slug: string;
  title: string;
  category: string;
  authorName: string;
  description: string;
  coverUrl?: string | null;
  durationMinutes: number;
  freeQuestionLimit: number;
  passingScore: number;
  questionCount: number;
  questions: CatalogQuestionInfo[];
  isPublished: boolean;
  themeIdx: number;
  hasFinishedAttempt?: boolean;
  lastScore?: number | null;
};

type CoverUploadState = {
  url: string;
  loading: boolean;
  error: string;
};

const CARD_GRADIENTS = [
  "bg-[linear-gradient(135deg,#04182b_0%,#072c4d_55%,#0c4f82_100%)]",
  "bg-[linear-gradient(135deg,#072c4d_0%,#0f5c9c_60%,#167ac6_100%)]",
  "bg-[linear-gradient(135deg,#06233d_0%,#0b4373_55%,#1268ad_100%)]",
];

const HERO_RIGHT_MASK_STYLE = {
  WebkitMaskImage:
    "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
  maskImage:
    "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
} as const;

const initialActionState: TryoutActionState = {};

function getAuthorInitial(authorName?: string): string {
  return (authorName || "Tim Mentor Alumni").trim().charAt(0).toUpperCase();
}

async function uploadTryoutCover(file: File): Promise<string> {
  const res = await uploadFileClient({ file, folder: "modules" });
  if (!res.ok) {
    throw new Error(res.error);
  }
  return res.url;
}

function CoverImageField({
  inputId,
  cover,
  setCover,
  previewBadge,
  previewTitle,
}: {
  inputId: string;
  cover: CoverUploadState;
  setCover: Dispatch<SetStateAction<CoverUploadState>>;
  previewBadge: string;
  previewTitle: string;
}) {
  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setCover((prev) => ({
        ...prev,
        error: "Harap pilih file gambar (JPG, PNG, WEBP).",
      }));
      return;
    }

    setCover((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const url = await uploadTryoutCover(file);
      setCover({ url, loading: false, error: "" });
    } catch (err) {
      setCover((prev) => ({
        ...prev,
        loading: false,
        error:
          err instanceof Error ? err.message : "Gagal mengunggah gambar cover.",
      }));
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label
            htmlFor={inputId}
            className="block text-xs font-extrabold text-slate-900"
          >
            Import Gambar Card Biru (Opsional — Menyatu Ala Hero Banner)
          </label>
          <p className="mt-0.5 text-[11px] text-slate-600">
            Pilih gambar ilustrasi/foto untuk bagian kanan card biru tryout
            (otomatis menyatu dengan gradasi biru seperti Hero Banner).
          </p>
        </div>
        {cover.url && (
          <button
            type="button"
            onClick={() => setCover({ url: "", loading: false, error: "" })}
            className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
          >
            Hapus Gambar
          </button>
        )}
      </div>

      <input type="hidden" name="coverUrl" value={cover.url} />
      <input
        id={inputId}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="mt-2.5 block w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3 file:py-1 file:text-xs file:font-bold file:text-white"
      />

      {cover.loading && (
        <p className="mt-2 text-xs font-bold text-[#072c4d]">
          Sedang mengunggah gambar cover...
        </p>
      )}
      {cover.error && (
        <p className="mt-2 text-xs font-semibold text-red-700">{cover.error}</p>
      )}

      {cover.url && (
        <div className="relative mt-3 flex h-28 flex-col justify-between overflow-hidden rounded-2xl bg-[#072c4d] p-3.5 text-white shadow-sm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-[70%]"
          >
            <img
              src={cover.url}
              alt="Preview cover card biru"
              style={HERO_RIGHT_MASK_STYLE}
              className="h-full w-full object-cover object-center opacity-85"
            />
          </div>
          <span className="relative z-10 w-fit rounded-md bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-2 py-0.5 text-[10px] font-extrabold text-[#04182b] uppercase">
            {previewBadge}
          </span>
          <p className="relative z-10 line-clamp-1 max-w-[75%] text-xs font-extrabold text-white">
            {previewTitle}
          </p>
        </div>
      )}
    </div>
  );
}

type SectionGradeRow = { key: string; score: number };

function SectionPassingGradesEditor({
  initialGrades,
  onTotalChange,
}: {
  initialGrades?: Record<string, number> | null;
  onTotalChange?: (total: number | null) => void;
}) {
  const [rows, setRows] = useState<SectionGradeRow[]>(() => {
    if (!initialGrades) return [];
    return Object.entries(initialGrades).map(([key, score]) => ({
      key,
      score,
    }));
  });

  const serialized = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of rows) {
      const k = r.key.trim().toUpperCase();
      if (k) {
        map[k] = Math.max(0, Math.round(Number(r.score) || 0));
      }
    }
    return Object.keys(map).length > 0 ? JSON.stringify(map) : "";
  }, [rows]);

  const totalScore = useMemo(() => {
    if (rows.length === 0) return null;
    return rows.reduce(
      (sum, r) => sum + Math.max(0, Math.round(Number(r.score) || 0)),
      0,
    );
  }, [rows]);

  useEffect(() => {
    if (!onTotalChange) return;
    onTotalChange(totalScore);
  }, [totalScore, onTotalChange]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
      <input type="hidden" name="sectionPassingGradesJson" value={serialized} />
      {totalScore !== null && (
        <input type="hidden" name="passingScore" value={totalScore} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-slate-800">
            Passing Grade <span className="text-red-600">*</span>
            {totalScore !== null && (
              <span className="ml-2 rounded-md bg-[#072c4d] px-2 py-0.5 text-[11px] font-bold text-white">
                Total: {totalScore}
              </span>
            )}
          </p>
          <p className="text-[11px] text-slate-500">
            {rows.length > 0
              ? "Total passing grade dihitung otomatis dari batas nilai tiap sub-bagian."
              : "Isi passing grade total, atau gunakan Preset SKD / + Sub-Bagian untuk membedakan per sub-tes."}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {rows.length === 0 ? (
            <button
              type="button"
              onClick={() =>
                setRows([
                  { key: "TWK", score: 65 },
                  { key: "TIU", score: 80 },
                  { key: "TKP", score: 166 },
                ])
              }
              className="rounded-lg border border-[#072c4d]/20 bg-white px-2.5 py-1 text-[11px] font-bold text-[#072c4d] hover:bg-slate-100"
            >
              Pakai Standar SKD
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setRows([])}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => setRows((prev) => [...prev, { key: "", score: 0 }])}
            className="rounded-lg bg-[#072c4d] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0a3d6b]"
          >
            + Tambah
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="mt-2.5">
          <input
            id="to-pass"
            type="number"
            name="passingScore"
            min={0}
            max={1000}
            defaultValue={311}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:outline-none"
          />
        </div>
      ) : (
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {rows.map((row, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5"
            >
              <input
                type="text"
                value={row.key}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setRows((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, key: val } : item)),
                  );
                }}
                placeholder="Sub-tes"
                className="w-full min-w-0 bg-transparent text-xs font-bold uppercase text-slate-900 focus:outline-none"
              />
              <span className="text-[11px] text-slate-400">PG:</span>
              <input
                type="number"
                min={0}
                max={1000}
                value={row.score}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setRows((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, score: val } : item,
                    ),
                  );
                }}
                className="w-14 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-center text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  setRows((prev) => prev.filter((_, i) => i !== idx))
                }
                aria-label="Hapus sub-tes"
                className="rounded-md px-1 text-xs font-bold text-slate-400 hover:text-red-600"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TryoutsCatalog({
  tryouts,
  isAdmin,
  initialQuery = "",
}: {
  tryouts: CatalogTryoutItem[];
  isAdmin: boolean;
  initialQuery?: string;
}) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);

  // Modal Edit & Kelola Soal Cepat dari Kartu Tryout
  const [editingTryout, setEditingTryout] = useState<CatalogTryoutItem | null>(
    null,
  );
  const [editNewQuestions, setEditNewQuestions] = useState<
    QuestionDraftInput[]
  >([]);

  // Modal Konfirmasi Hapus Tryout
  const [confirmDeleteTryout, setConfirmDeleteTryout] =
    useState<CatalogTryoutItem | null>(null);

  // Modal Podium & Peringkat Tryout (Sisi Peserta)
  const [leaderboardTryout, setLeaderboardTryout] =
    useState<CatalogTryoutItem | null>(null);

  // Modal Info Pembahasan Belum Terbuka (jika peserta belum pernah mengerjakan tryout tsb)
  const [lockedReviewTryout, setLockedReviewTryout] =
    useState<CatalogTryoutItem | null>(null);

  // State Gambar Cover Card Biru
  const [createCover, setCreateCover] = useState<CoverUploadState>({
    url: "",
    loading: false,
    error: "",
  });
  const [editCover, setEditCover] = useState<CoverUploadState>({
    url: "",
    loading: false,
    error: "",
  });

  // Daftar Soal di Modal Buat Tryout Baru
  const [questionSlots, setQuestionSlots] = useState<QuestionDraftInput[]>([
    createEmptyQuestionDraft("TWK"),
  ]);
  const [createAttempted, setCreateAttempted] = useState(false);
  const passInputRef = useRef<HTMLInputElement | null>(null);
  const [hasSectionGrades, setHasSectionGrades] = useState(false);
  const [createClientErrors, setCreateClientErrors] = useState<
    NonNullable<TryoutActionState["fieldErrors"]>
  >({});

  const [editAttempted, setEditAttempted] = useState(false);
  const [editClientErrors, setEditClientErrors] = useState<
    NonNullable<TryoutActionState["fieldErrors"]>
  >({});

  const [state, formAction, isPending] = useActionState(
    createTryoutAction,
    initialActionState,
  );

  const [editState, editFormAction, isEditPending] = useActionState(
    updateTryoutFullAction,
    initialActionState,
  );

  useEffect(() => {
    if (state.success) {
      setCreateOpen(false);
      setCreateAttempted(false);
      setCreateClientErrors({});
      setCreateCover({ url: "", loading: false, error: "" });
      setQuestionSlots([createEmptyQuestionDraft("TWK")]);
      router.refresh();
    }
  }, [state, router]);

  useEffect(() => {
    if (editState.success) {
      setEditingTryout(null);
      setEditAttempted(false);
      setEditClientErrors({});
      setEditNewQuestions([]);
      router.refresh();
    }
  }, [editState, router]);

  // Cegah tombol Enter di dalam input teks/angka men-submit form secara tidak sengaja
  function preventEnterKeySubmit(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key !== "Enter") return;
    const target = e.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    // Izinkan Enter hanya di dalam <textarea> (untuk membuat baris baru) atau pada <button type="submit">
    if (tag === "input" || tag === "select") {
      e.preventDefault();
    }
  }

  function validateTryoutMetaFields(
    form: HTMLFormElement,
  ): NonNullable<TryoutActionState["fieldErrors"]> {
    const fd = new FormData(form);
    const errors: NonNullable<TryoutActionState["fieldErrors"]> = {};

    const title = String(fd.get("title") ?? "").trim();
    const category = String(fd.get("category") ?? "").trim();
    const authorName = String(fd.get("authorName") ?? "").trim();
    const description = String(fd.get("description") ?? "").trim();
    const durationMinutes = Number(fd.get("durationMinutes") ?? 0);
    const freeQuestionLimit = Number(fd.get("freeQuestionLimit") ?? -1);
    const passingScore = Number(fd.get("passingScore") ?? -1);

    if (!title) {
      errors.title = "Judul paket tryout wajib diisi.";
    } else if (title.length < 3) {
      errors.title = "Judul paket tryout minimal 3 karakter.";
    }

    if (!category) {
      errors.category = "Kategori wajib diisi (contoh: SKD CAT, TWK, TIU, TKP).";
    } else if (category.length < 2) {
      errors.category = "Kategori minimal 2 karakter.";
    }

    if (!authorName || authorName.length < 2) {
      errors.authorName = "Nama pembuat tryout wajib diisi.";
    }

    if (!description) {
      errors.description = "Deskripsi singkat wajib diisi.";
    } else if (description.length < 10) {
      errors.description = "Deskripsi singkat minimal 10 karakter.";
    }

    if (
      Number.isNaN(durationMinutes) ||
      durationMinutes < 5 ||
      durationMinutes > 300
    ) {
      errors.durationMinutes = "Durasi waktu wajib antara 5 s/d 300 menit.";
    }

    if (
      Number.isNaN(freeQuestionLimit) ||
      freeQuestionLimit < 0 ||
      freeQuestionLimit > 500
    ) {
      errors.freeQuestionLimit = "Batas soal gratis wajib antara 0 s/d 500.";
    }

    if (
      Number.isNaN(passingScore) ||
      passingScore < 0 ||
      passingScore > 1000
    ) {
      errors.passingScore = "Passing grade wajib antara 0 s/d 1000.";
    }

    return errors;
  }

  function handleCreateFormSubmit(e: FormEvent<HTMLFormElement>) {
    setCreateAttempted(true);
    const metaErrors = validateTryoutMetaFields(e.currentTarget);
    const questionIssues = validateQuestionDrafts(questionSlots, 1);

    if (questionSlots.length === 0) {
      metaErrors.questions = "Minimal 1 soal wajib ditambahkan.";
    } else if (questionIssues.length > 0) {
      const firstIssue = questionIssues[0];
      metaErrors.questions = firstIssue.missingPrompt
        ? `Soal #${firstIssue.questionNumber} belum memiliki pertanyaan. Harap isi pertanyaan atau gambar soal terlebih dahulu.`
        : `Soal #${firstIssue.questionNumber} masih memiliki pilihan jawaban (${firstIssue.missingOptionLabels.join(", ")}) yang kosong.`;
    }

    setCreateClientErrors(metaErrors);

    if (Object.keys(metaErrors).length > 0 || questionIssues.length > 0) {
      e.preventDefault();
    }
  }

  function handleEditFormSubmit(e: FormEvent<HTMLFormElement>) {
    setEditAttempted(true);
    const metaErrors = validateTryoutMetaFields(e.currentTarget);
    const startNum = (editingTryout?.questions.length ?? 0) + 1;
    const questionIssues = validateQuestionDrafts(editNewQuestions, startNum);

    if (questionIssues.length > 0) {
      const firstIssue = questionIssues[0];
      metaErrors.questions = firstIssue.missingPrompt
        ? `Soal Baru #${firstIssue.questionNumber} belum memiliki pertanyaan. Harap lengkapi atau hapus slot soal baru tersebut.`
        : `Soal Baru #${firstIssue.questionNumber} masih memiliki pilihan jawaban (${firstIssue.missingOptionLabels.join(", ")}) yang kosong.`;
    }

    setEditClientErrors(metaErrors);

    if (Object.keys(metaErrors).length > 0 || questionIssues.length > 0) {
      e.preventDefault();
    }
  }

  const normalizedQuery = initialQuery.trim().toLowerCase();

  const filteredTryouts = tryouts.filter((t) => {
    if (!normalizedQuery) return true;
    return (
      t.title.toLowerCase().includes(normalizedQuery) ||
      t.category.toLowerCase().includes(normalizedQuery) ||
      t.description.toLowerCase().includes(normalizedQuery)
    );
  });

  function openEditModal(to: CatalogTryoutItem) {
    setEditingTryout(to);
    setEditCover({ url: to.coverUrl ?? "", loading: false, error: "" });
    setEditNewQuestions([]);
  }

  const readyQuestionsForCreate = questionSlots.filter(
    (q) =>
      (q.content.trim().length >= 2 || Boolean(q.imageUrl)) &&
      q.options.some((o) => o.content.trim().length >= 1 || Boolean(o.imageUrl)),
  );

  const readyQuestionsForEdit = editNewQuestions.filter(
    (q) =>
      (q.content.trim().length >= 2 || Boolean(q.imageUrl)) &&
      q.options.some((o) => o.content.trim().length >= 1 || Boolean(o.imageUrl)),
  );

  return (
    <div className="space-y-6">
      {/* ==================== 1 LOADER SAJA: OVERLAY BLUR SERASI DENGAN GLOBAL LOADING.TSX ==================== */}
      {(isPending || isEditPending) && <BrandLoadingOverlay />}

      {/* Tombol Admin Tambah Paket Tryout */}
      {isAdmin && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-10 cursor-pointer rounded-full bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#04182b]"
          >
            + Tambah Paket Tryout
          </button>
        </div>
      )}

      {/* Grid Kartu Paket Tryout */}
      {filteredTryouts.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTryouts.map((to) => (
            <article
              key={to.id}
              className="relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                {/* Header Gradasi Biru Kartu + Pita Lipat 3D di Kiri Atas */}
                <div className="relative h-36">
                  <div className="absolute top-3.5 -left-2 z-20 select-none">
                    <div className="flex items-center rounded-r-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-3.5 py-1 text-[11px] font-extrabold tracking-wide text-[#04182b] shadow-[0_4px_10px_rgba(215,174,70,0.4)]">
                      <span>{to.category}</span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="block h-0 w-0 border-t-[7px] border-t-[#7A5915] border-l-[8px] border-l-transparent"
                    />
                  </div>

                  {/* Area Dalam Cover Biru */}
                  <div
                    className={`relative flex h-full flex-col justify-between overflow-hidden rounded-t-2xl p-4 text-white ${CARD_GRADIENTS[to.themeIdx % 3]}`}
                  >
                    {to.coverUrl && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-[72%]"
                      >
                        <img
                          src={to.coverUrl}
                          alt=""
                          style={HERO_RIGHT_MASK_STYLE}
                          className="h-full w-full object-cover object-center opacity-85"
                        />
                      </div>
                    )}

                    {/* Baris Atas Kanan */}
                    <div className="relative z-10 flex items-center justify-end gap-2">
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() =>
                            toggleTryoutPublishAction(to.id, !to.isPublished)
                          }
                          title="Klik untuk ubah status Published / Draft"
                          className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-extrabold backdrop-blur-xs transition ${to.isPublished
                            ? "bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/50 hover:bg-emerald-400/35"
                            : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                            }`}
                        >
                          {to.isPublished ? "● Published" : "● Draft"}
                        </button>
                      ) : (
                        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                          {to.durationMinutes} Menit
                        </span>
                      )}
                    </div>

                    <div className="relative z-10 mt-auto pt-4">
                      <p className="line-clamp-2 max-w-[78%] text-sm leading-snug font-extrabold text-white drop-shadow-2xs">
                        {to.title}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Isi Kartu: Badges Soal, Durasi, Batas Gratis, Judul & Deskripsi */}
                <div className="p-4 pb-3">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-[#072c4d]">
                      {to.questionCount} Soal CAT
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {to.durationMinutes} Menit
                    </span>
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      Gratis s/d Soal {to.freeQuestionLimit}
                    </span>
                  </div>

                  <h2 className="line-clamp-1 text-xs leading-relaxed font-extrabold text-slate-900">
                    {to.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                    {to.description}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#072c4d] text-[10px] font-bold text-white uppercase"
                      >
                        {getAuthorInitial(to.authorName)}
                      </span>
                      <span className="truncate text-[11px] font-bold text-slate-700">
                        {to.authorName || "Tim Mentor Alumni"}
                      </span>
                    </div>

                    {!isAdmin && to.hasFinishedAttempt && (
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                        Skor: {to.lastScore ?? 0}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* ==================== FOOTER KARTU: TOMBOL LENGKAP ADMIN VS PESERTA ==================== */}
              {isAdmin ? (
                <div className="border-t border-slate-100 bg-slate-50/70 p-3">
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={`/dashboard/tryouts/${to.slug}`}
                      className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#072c4d] px-2.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-[#04182b]"
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                      <span>Buka Tryout</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => openEditModal(to)}
                      className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-800 shadow-2xs transition hover:border-[#072c4d] hover:text-[#072c4d]"
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                      <span>Edit &amp; Soal</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        toggleTryoutPublishAction(to.id, !to.isPublished)
                      }
                      className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-bold transition ${to.isPublished
                        ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        }`}
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        {to.isPublished ? (
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                          />
                        ) : (
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        )}
                      </svg>
                      <span>
                        {to.isPublished ? "Jadikan Draft" : "Publish"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteTryout(to)}
                      className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 text-[11px] font-bold text-red-700 transition hover:bg-red-100"
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLeaderboardTryout(to)}
                      aria-label={`Lihat peringkat ${to.title}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#0c4f82]/30 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#072c4d] shadow-2xs transition hover:border-[#0c4f82] hover:bg-sky-50"
                    >
                      <svg
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[#D7AE46]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M8 21h8" />
                        <path d="M12 17v4" />
                        <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                        <path d="M17 5h3a2 2 0 0 1 0 4h-3" />
                        <path d="M7 5H4a2 2 0 0 0 0 4h3" />
                      </svg>
                      <span>Peringkat</span>
                    </button>

                    {to.hasFinishedAttempt ? (
                      <Link
                        href={`/dashboard/tryouts/${to.slug}?view=pembahasan`}
                        aria-label={`Buka pembahasan soal ${to.title}`}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-300/80 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-800 shadow-2xs transition hover:bg-emerald-100"
                      >
                        <svg
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                        </svg>
                        <span>Pembahasan</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setLockedReviewTryout(to)}
                        aria-label={`Pembahasan ${to.title} belum terbuka`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-500 shadow-2xs transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <svg
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-slate-400"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect x="3" y="11" width="18" height="11" rx="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>Pembahasan</span>
                      </button>
                    )}
                  </div>

                  <Link
                    href={`/dashboard/tryouts/${to.slug}`}
                    aria-label={`Mulai ${to.title}`}
                    className="rounded-full bg-[#0c4f82] px-3.5 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#072c4d]"
                  >
                    Mulai Tryout
                  </Link>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="text-base font-extrabold text-slate-900">
            Belum Ada Paket Simulasi Tryout
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600">
            {isAdmin
              ? "Klik tombol '+ Tambah Paket Tryout' di kanan atas untuk membuat paket simulasi CAT pertama Anda."
              : "Admin sedang menyiapkan paket simulasi tryout terbaru. Silakan cek kembali nanti."}
          </p>
        </div>
      )}

      {/* ==================== MODAL ADMIN: EDIT TRYOUT & KELOLA SOAL CEPAT DARI KARTU ==================== */}
      {isAdmin && editingTryout && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Paket Tryout & Kelola Soal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Edit Paket Tryout &amp; Kelola Soal
                </h2>
                <p className="text-xs text-slate-600">
                  Ubah pengaturan waktu, batas nomor soal gratis, atau
                  import/tambah soal baru langsung dari sini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTryout(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form
              key={editingTryout.id}
              action={editFormAction}
              onSubmit={handleEditFormSubmit}
              onKeyDown={preventEnterKeySubmit}
              noValidate
              className="mt-5 space-y-4"
            >
              <input type="hidden" name="tryoutId" value={editingTryout.id} />
              <input
                type="hidden"
                name="questionsJson"
                value={
                  readyQuestionsForEdit.length > 0
                    ? JSON.stringify(readyQuestionsForEdit)
                    : ""
                }
              />

              <div>
                <label
                  htmlFor="edit-to-title"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Judul Paket Tryout <span className="text-red-600">*</span>
                </label>
                <input
                  id="edit-to-title"
                  type="text"
                  name="title"
                  required
                  defaultValue={editingTryout.title}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {(editClientErrors.title || editState.fieldErrors?.title) && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {editClientErrors.title || editState.fieldErrors?.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label
                    htmlFor="edit-to-cat"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Kategori <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="edit-to-cat"
                    type="text"
                    name="category"
                    required
                    defaultValue={editingTryout.category}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs uppercase text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {(editClientErrors.category ||
                    editState.fieldErrors?.category) && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        {editClientErrors.category ||
                          editState.fieldErrors?.category}
                      </p>
                    )}
                </div>

                <div>
                  <label
                    htmlFor="edit-to-author"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Pembuat Tryout <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="edit-to-author"
                    type="text"
                    name="authorName"
                    required
                    defaultValue={
                      editingTryout.authorName || "Tim Mentor Alumni"
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {(editClientErrors.authorName ||
                    editState.fieldErrors?.authorName) && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        {editClientErrors.authorName ||
                          editState.fieldErrors?.authorName}
                      </p>
                    )}
                </div>

                <div>
                  <label
                    htmlFor="edit-to-dur"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Durasi Waktu (Menit) <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="edit-to-dur"
                    type="number"
                    name="durationMinutes"
                    min={5}
                    max={300}
                    defaultValue={editingTryout.durationMinutes}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {(editClientErrors.durationMinutes ||
                    editState.fieldErrors?.durationMinutes) && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        {editClientErrors.durationMinutes ||
                          editState.fieldErrors?.durationMinutes}
                      </p>
                    )}
                </div>

                <div>
                  <label
                    htmlFor="edit-to-limit"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Gratis s/d Soal Ke- <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="edit-to-limit"
                    type="number"
                    name="freeQuestionLimit"
                    min={0}
                    max={500}
                    defaultValue={editingTryout.freeQuestionLimit}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {(editClientErrors.freeQuestionLimit ||
                    editState.fieldErrors?.freeQuestionLimit) && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        {editClientErrors.freeQuestionLimit ||
                          editState.fieldErrors?.freeQuestionLimit}
                      </p>
                    )}
                </div>

                <div>
                  <label
                    htmlFor="edit-to-pass"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Passing Grade <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="edit-to-pass"
                    type="number"
                    name="passingScore"
                    min={0}
                    max={1000}
                    defaultValue={editingTryout.passingScore}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {(editClientErrors.passingScore ||
                    editState.fieldErrors?.passingScore) && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        {editClientErrors.passingScore ||
                          editState.fieldErrors?.passingScore}
                      </p>
                    )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-to-desc"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Deskripsi Singkat <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="edit-to-desc"
                  name="description"
                  rows={2}
                  required
                  defaultValue={editingTryout.description}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {(editClientErrors.description ||
                  editState.fieldErrors?.description) && (
                    <p className="mt-1 text-xs font-semibold text-red-700">
                      {editClientErrors.description ||
                        editState.fieldErrors?.description}
                    </p>
                  )}
              </div>

              <CoverImageField
                inputId="edit-to-cover"
                cover={editCover}
                setCover={setEditCover}
                previewBadge={editingTryout.category || "SKD CAT"}
                previewTitle="Preview Tampilan Card Biru Tryout"
              />

              {/* Daftar Soal yang Sudah Tersimpan di Paket Tryout Ini */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-extrabold text-slate-900">
                  Soal Tersimpan Saat Ini ({editingTryout.questions.length} Soal)
                </p>
                {editingTryout.questions.length > 0 ? (
                  <div className="mt-2.5 max-h-52 space-y-1.5 overflow-y-auto pr-1">
                    {editingTryout.questions.map((q) => (
                      <div
                        key={q.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="rounded-md bg-[#072c4d] px-2 py-0.5 text-[10px] font-extrabold text-white">
                            #{q.sortOrder}
                          </span>
                          <span className="rounded-md bg-[#F3D77D]/30 px-1.5 py-0.5 text-[10px] font-extrabold text-[#8A6418]">
                            {q.section}
                          </span>
                          <span className="truncate text-xs font-semibold text-slate-800">
                            {q.content}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteQuestionAction(
                              q.id,
                              editingTryout.id,
                              editingTryout.slug,
                            );
                            setEditingTryout((prev) =>
                              prev
                                ? {
                                  ...prev,
                                  questions: prev.questions
                                    .filter((item) => item.id !== q.id)
                                    .map((item, i) => ({
                                      ...item,
                                      sortOrder: i + 1,
                                    })),
                                }
                                : null,
                            );
                          }}
                          className="shrink-0 cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    Belum ada soal tersimpan di paket tryout ini.
                  </p>
                )}
              </div>

              {/* Tambah / Import Soal Baru ke Paket Ini */}
              <QuestionListBuilder
                questions={editNewQuestions}
                setQuestions={setEditNewQuestions}
                startNumber={editingTryout.questions.length + 1}
                showValidation={editAttempted}
                topError={
                  editClientErrors.questions ||
                  editState.fieldErrors?.questions
                }
              />

              <label
                htmlFor="edit-to-publish"
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 select-none"
              >
                <input
                  id="edit-to-publish"
                  type="checkbox"
                  name="isPublished"
                  defaultChecked={editingTryout.isPublished}
                  className="h-4 w-4 rounded accent-[#072c4d]"
                />
                <span>Tampilkan paket tryout ini ke peserta (Published)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTryout(null)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isEditPending}
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
                >
                  {isEditPending ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL KONFIRMASI HAPUS TRYOUT (ADMIN) ==================== */}
      <ConfirmActionModal
        open={Boolean(isAdmin && confirmDeleteTryout)}
        title="Hapus Paket Tryout Ini?"
        description={
          confirmDeleteTryout ? (
            <>
              Anda yakin ingin menghapus paket{" "}
              <strong>{confirmDeleteTryout.title}</strong> beserta seluruh{" "}
              <strong>{confirmDeleteTryout.questionCount} soal CAT</strong> di
              dalamnya? Tindakan ini tidak dapat dibatalkan.
            </>
          ) : null
        }
        confirmLabel="Ya, Hapus Tryout"
        onCancel={() => setConfirmDeleteTryout(null)}
        onConfirm={() => {
          if (!confirmDeleteTryout) return;
          const id = confirmDeleteTryout.id;
          setConfirmDeleteTryout(null);
          void deleteTryoutAction(id);
        }}
      />

      {/* ==================== MODAL ADMIN: TAMBAH PAKET TRYOUT BARU ==================== */}
      {isAdmin && createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Paket Tryout Baru"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Tambah Paket Simulasi Tryout Baru
                </h2>
                <p className="text-xs text-slate-600">
                  Atur info paket, durasi timer, batas nomor soal gratis, serta
                  import soal dari Excel/CSV atau input manual.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form
              action={formAction}
              onSubmit={handleCreateFormSubmit}
              onKeyDown={preventEnterKeySubmit}
              noValidate
              className="mt-5 space-y-4"
            >
              <input
                type="hidden"
                name="questionsJson"
                value={
                  readyQuestionsForCreate.length > 0
                    ? JSON.stringify(readyQuestionsForCreate)
                    : ""
                }
              />

              <div>
                <label
                  htmlFor="to-title"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Judul Paket Tryout <span className="text-red-600">*</span>
                </label>
                <input
                  id="to-title"
                  type="text"
                  name="title"
                  required
                  placeholder="Contoh: Tryout Akbar SKD Kedinasan Paket 01 (Standar CAT)"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {(createClientErrors.title || state.fieldErrors?.title) && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {createClientErrors.title || state.fieldErrors?.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label
                    htmlFor="to-cat"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Kategori <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="to-cat"
                    type="text"
                    name="category"
                    required
                    placeholder="Contoh: SKD CAT / TIU"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs uppercase text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {(createClientErrors.category ||
                    state.fieldErrors?.category) && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        {createClientErrors.category ||
                          state.fieldErrors?.category}
                      </p>
                    )}
                </div>

                <div>
                  <label
                    htmlFor="to-author"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Pembuat Tryout <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="to-author"
                    type="text"
                    name="authorName"
                    required
                    defaultValue="Tim Mentor Alumni"
                    placeholder="Contoh: Kak Ainul"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {(createClientErrors.authorName ||
                    state.fieldErrors?.authorName) && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        {createClientErrors.authorName ||
                          state.fieldErrors?.authorName}
                      </p>
                    )}
                </div>

                <div>
                  <label
                    htmlFor="to-dur"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Durasi Waktu (Menit) <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="to-dur"
                    type="number"
                    name="durationMinutes"
                    min={5}
                    max={300}
                    defaultValue={100}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {(createClientErrors.durationMinutes ||
                    state.fieldErrors?.durationMinutes) && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        {createClientErrors.durationMinutes ||
                          state.fieldErrors?.durationMinutes}
                      </p>
                    )}
                </div>

                <div>
                  <label
                    htmlFor="to-limit"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Gratis s/d Soal Ke- <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="to-limit"
                    type="number"
                    name="freeQuestionLimit"
                    min={0}
                    max={500}
                    defaultValue={5}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {(createClientErrors.freeQuestionLimit ||
                    state.fieldErrors?.freeQuestionLimit) && (
                      <p className="mt-1 text-xs font-semibold text-red-700">
                        {createClientErrors.freeQuestionLimit ||
                          state.fieldErrors?.freeQuestionLimit}
                      </p>
                    )}
                </div>

              </div>

              <SectionPassingGradesEditor
                onTotalChange={(total) => {
                  setHasSectionGrades(total !== null);
                  if (total !== null && passInputRef.current) {
                    passInputRef.current.value = String(total);
                  }
                }}
              />

              <div>
                <label
                  htmlFor="to-desc"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Deskripsi Singkat <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="to-desc"
                  name="description"
                  rows={2}
                  required
                  placeholder="Ringkasan kisi-kisi soal yang diujikan di dalam paket tryout ini..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {(createClientErrors.description ||
                  state.fieldErrors?.description) && (
                    <p className="mt-1 text-xs font-semibold text-red-700">
                      {createClientErrors.description ||
                        state.fieldErrors?.description}
                    </p>
                  )}
              </div>

              <CoverImageField
                inputId="to-cover-file"
                cover={createCover}
                setCover={setCreateCover}
                previewBadge="PREVIEW CARD"
                previewTitle="Gambar Menyatu di Sisi Kanan Card Biru"
              />

              {/* ==================== DAFTAR SOAL & IMPORT EXCEL/CSV DENGAN PREVIEW EDIT ==================== */}
              <QuestionListBuilder
                questions={questionSlots}
                setQuestions={setQuestionSlots}
                startNumber={1}
                showValidation={createAttempted}
                topError={
                  createClientErrors.questions ||
                  state.fieldErrors?.questions
                }
              />

              <label
                htmlFor="to-publish"
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 select-none"
              >
                <input
                  id="to-publish"
                  type="checkbox"
                  name="isPublished"
                  defaultChecked
                  className="h-4 w-4 rounded accent-[#072c4d]"
                />
                <span>Langsung tampilkan ke peserta (Published)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
                >
                  {isPending
                    ? "Menyimpan..."
                    : `Simpan Paket Tryout (${readyQuestionsForCreate.length} Soal)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL PESERTA: PODIUM & PERINGKAT TRYOUT ==================== */}
      <ParticipantLeaderboardModal
        open={Boolean(leaderboardTryout)}
        tryoutId={leaderboardTryout?.id ?? null}
        tryoutSlug={leaderboardTryout?.slug}
        tryoutTitle={leaderboardTryout?.title}
        onClose={() => setLeaderboardTryout(null)}
      />

      {/* ==================== MODAL INFO: PEMBAHASAN TERBUKA SETELAH SELESAI MENGERJAKAN ==================== */}
      <ConfirmActionModal
        open={Boolean(lockedReviewTryout)}
        title="Pembahasan Belum Terbuka"
        description={
          lockedReviewTryout ? (
            <span>
              Anda belum memiliki hasil pengerjaan pada paket{" "}
              <strong>{lockedReviewTryout.title}</strong>. Selesaikan dan
              kumpulkan simulasi tryout ini minimal 1 kali terlebih dahulu untuk
              membuka kunci jawaban &amp; pembahasan lengkapnya.
            </span>
          ) : null
        }
        confirmLabel="Mulai Tryout Sekarang"
        cancelLabel="Tutup"
        variant="primary"
        onCancel={() => setLockedReviewTryout(null)}
        onConfirm={() => {
          const targetSlug = lockedReviewTryout?.slug;
          setLockedReviewTryout(null);
          if (targetSlug) {
            router.push(`/dashboard/tryouts/${targetSlug}`);
          }
        }}
      />
    </div>
  );
}
