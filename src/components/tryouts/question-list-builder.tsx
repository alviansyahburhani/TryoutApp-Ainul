"use client";

import {
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type Dispatch,
  type SetStateAction,
} from "react";
import type {
  QuestionDraftInput,
  QuestionOptionDraft,
} from "@/app/actions/tryout-actions";
import { MATH_QUICK_BUTTONS, MathText } from "@/components/tryouts/math-text";

export function createEmptyQuestionDraft(
  defaultSection = "TWK",
): QuestionDraftInput {
  const isWeighted = defaultSection.toUpperCase().includes("TKP");
  return {
    section: defaultSection.toUpperCase(),
    type: isWeighted ? "WEIGHTED_CHOICE" : "SINGLE_CHOICE",
    content: "",
    imageUrl: "",
    explanation: "",
    points: 5,
    options: (["A", "B", "C", "D", "E"] as const).map((label, idx) => ({
      label,
      content: "",
      imageUrl: "",
      isCorrect: idx === 0,
      score: isWeighted ? 5 - idx : idx === 0 ? 5 : 0,
    })),
  };
}

async function uploadImageAsset(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("folder", "modules");

  const res = await fetch("/api/upload", {
    method: "POST",
    body: form,
  });
  const data = await res.json();
  if (!res.ok || !data?.url) {
    throw new Error(data?.error || "Gagal mengunggah gambar.");
  }
  return String(data.url);
}

/**
 * Mem-parsing baris CSV / TSV (termasuk hasil copy-paste dari Microsoft Excel atau file .csv).
 * Format kolom:
 * No | Kategori (TWK/TIU/TKP) | Pertanyaan | Opsi A | Opsi B | Opsi C | Opsi D | Opsi E | Kunci / Skor | Pembahasan
 * - Untuk TWK/TIU: kolom Kunci diisi huruf `A`, `B`, `C`, `D`, atau `E`.
 * - Untuk TKP (Berbobot): kolom Kunci boleh diisi `A:5,B:4,C:3,D:2,E:1` atau `5,4,3,2,1` atau huruf skor tertinggi `A`.
 */
function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseQuestionsFromCsvText(rawText: string): QuestionDraftInput[] {
  const cleanLines = rawText
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (cleanLines.length === 0) return [];

  // Deteksi pemisah: Tab (Excel), Semicolon (;), atau Koma (,)
  const sample = cleanLines[0];
  const delimiter = sample.includes("\t")
    ? "\t"
    : sample.split(";").length > sample.split(",").length
      ? ";"
      : ",";

  const parsedQuestions: QuestionDraftInput[] = [];

  for (let i = 0; i < cleanLines.length; i++) {
    const cols = splitCsvLine(cleanLines[i], delimiter);
    if (cols.length < 7) continue;

    // Lewati baris header
    const firstColLower = cols[0].toLowerCase();
    const secondColLower = (cols[1] || "").toLowerCase();
    if (
      firstColLower === "no" ||
      firstColLower === "nomor" ||
      secondColLower === "section" ||
      secondColLower === "kategori"
    ) {
      continue;
    }

    // Jika kolom 0 adalah nomor urut ("1", "2"), geser indeks pembacaan
    const hasLeadingNo = /^[0-9]+$/.test(cols[0]) && cols.length >= 8;
    const offset = hasLeadingNo ? 1 : 0;

    const section = (cols[offset] || "TWK").trim().toUpperCase() || "TWK";
    const content = (cols[offset + 1] || "").trim();
    const optTexts = [
      cols[offset + 2] || "",
      cols[offset + 3] || "",
      cols[offset + 4] || "",
      cols[offset + 5] || "",
      cols[offset + 6] || "",
    ];
    const keyRaw = (cols[offset + 7] || "A").trim().toUpperCase();
    const explanation = (cols[offset + 8] || "").trim();

    if (!content) continue;

    const isWeighted =
      section.includes("TKP") ||
      keyRaw.includes(":") ||
      /^[1-5]([,/][1-5]){4}$/.test(keyRaw);

    const labels = ["A", "B", "C", "D", "E"] as const;
    const scoreMap: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, E: 1 };

    if (isWeighted) {
      if (keyRaw.includes(":")) {
        // Format A:5,B:4,C:3,D:2,E:1
        for (const pair of keyRaw.split(/[,|]/)) {
          const [k, v] = pair.split(":");
          const cleanK = (k || "").trim();
          const numV = Number((v || "").trim());
          if (cleanK && !Number.isNaN(numV)) {
            scoreMap[cleanK] = numV;
          }
        }
      } else if (/^[1-5]([,/][1-5]){4}$/.test(keyRaw)) {
        // Format 5,4,3,2,1
        const nums = keyRaw.split(/[,/]/).map((n) => Number(n.trim()));
        labels.forEach((lbl, idx) => {
          scoreMap[lbl] = nums[idx] || 1;
        });
      } else if (labels.includes(keyRaw as "A")) {
        // Hanya 1 huruf diberikan untuk TKP -> huruf tersebut skor 5
        labels.forEach((lbl, idx) => {
          scoreMap[lbl] = lbl === keyRaw ? 5 : Math.max(1, 4 - idx);
        });
      }
    }

    const options: QuestionOptionDraft[] = labels.map((label, idx) => {
      const isCorrect = isWeighted
        ? scoreMap[label] === 5
        : keyRaw.startsWith(label);
      const score = isWeighted ? (scoreMap[label] ?? 1) : isCorrect ? 5 : 0;

      return {
        label,
        content: optTexts[idx] || `Pilihan ${label}`,
        imageUrl: "",
        isCorrect,
        score,
      };
    });

    parsedQuestions.push({
      section,
      type: isWeighted ? "WEIGHTED_CHOICE" : "SINGLE_CHOICE",
      content,
      imageUrl: "",
      explanation,
      points: 5,
      options,
    });
  }

  return parsedQuestions;
}

export function downloadSampleQuestionsCsv() {
  const sampleCsv = [
    'No,Kategori,Pertanyaan,Opsi A,Opsi B,Opsi C,Opsi D,Opsi E,Kunci_atau_Skor,Pembahasan',
    '1,TWK,"Semboyan Bhinneka Tunggal Ika tertulis dalam kitab Sutasoma karangan...","Mpu Prapanca","Mpu Tantular","Mpu Kanwa","Mpu Sedah","Mpu Panuluh",B,"Kitab Sutasoma dikarang oleh Mpu Tantular pada masa Kerajaan Majapahit."',
    '2,TIU,"Jika x^2 - 9 = 0 dan y = √(16), maka hubungan yang benar untuk x > 0 adalah...","x > y","x < y","x = y","2x = y","x + y = 10",B,"Untuk x > 0, x^2 = 9 sehingga x = 3. Sedangkan y = √(16) = 4. Maka x < y."',
    '3,TKP,"Ketika warga meminta bantuan layanan di luar jam istirahat namun masih di kantor, sikap Anda...","Memberikan layanan dengan ramah sesuai SOP","Meminta warga menunggu selesai istirahat","Menolak secara halus","Menyuruh rekan lain melayani","Menutup pintu ruangan","A:5,B:4,C:2,D:3,E:1","Aspek Pelayanan Publik menuntut respons cepat dan ramah sesuai prosedur."',
  ].join("\n");

  const blob = new Blob([sampleCsv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "template-soal-tryout-cat.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export type QuestionValidationIssue = {
  questionIndex: number;
  questionNumber: number;
  missingPrompt: boolean;
  missingOptionLabels: string[];
};

export function validateQuestionDrafts(
  questions: QuestionDraftInput[],
  startNumber = 1,
): QuestionValidationIssue[] {
  const issues: QuestionValidationIssue[] = [];

  questions.forEach((q, idx) => {
    const missingPrompt =
      q.content.trim().length < 2 && !Boolean(q.imageUrl?.trim());
    const missingOptionLabels = q.options
      .filter(
        (opt) =>
          opt.content.trim().length < 1 && !Boolean(opt.imageUrl?.trim()),
      )
      .map((opt) => opt.label);

    if (missingPrompt || missingOptionLabels.length > 0) {
      issues.push({
        questionIndex: idx,
        questionNumber: startNumber + idx,
        missingPrompt,
        missingOptionLabels,
      });
    }
  });

  return issues;
}

export function QuestionListBuilder({
  questions,
  setQuestions,
  startNumber = 1,
  showValidation = false,
  topError,
}: {
  questions: QuestionDraftInput[];
  setQuestions: Dispatch<SetStateAction<QuestionDraftInput[]>>;
  startNumber?: number;
  showValidation?: boolean;
  topError?: string;
}) {
  const [importNotice, setImportNotice] = useState("");
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  function handleCsvFileImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const parsed = parseQuestionsFromCsvText(text);
      if (parsed.length === 0) {
        setImportNotice(
          "Tidak ditemukan baris soal yang valid. Gunakan tombol 'Download Template CSV' sebagai acuan format.",
        );
        return;
      }

      setQuestions((prev) => {
        // Jika baru ada 1 slot kosong, timpa dengan hasil import
        const hasOnlyOneBlank =
          prev.length === 1 && !prev[0].content.trim() && !prev[0].imageUrl;
        return hasOnlyOneBlank ? parsed : [...prev, ...parsed];
      });
      setImportNotice(
        `✓ ${parsed.length} soal berhasil di-import ke daftar Preview di bawah! Anda dapat mengedit teks, rumus kuadrat, maupun menambahkan gambar sebelum disimpan.`,
      );
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function updateQuestion(
    qIdx: number,
    updater: (prev: QuestionDraftInput) => QuestionDraftInput,
  ) {
    setQuestions((prev) =>
      prev.map((item, idx) => (idx === qIdx ? updater(item) : item)),
    );
  }

  async function handleQuestionImageUpload(qIdx: number, file: File) {
    if (!file.type.startsWith("image/")) return;
    const key = `q-${qIdx}`;
    setUploadingKey(key);
    try {
      const url = await uploadImageAsset(file);
      updateQuestion(qIdx, (q) => ({ ...q, imageUrl: url }));
    } catch {
      // ignore
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleOptionImageUpload(
    qIdx: number,
    optIdx: number,
    file: File,
  ) {
    if (!file.type.startsWith("image/")) return;
    const key = `q-${qIdx}-opt-${optIdx}`;
    setUploadingKey(key);
    try {
      const url = await uploadImageAsset(file);
      updateQuestion(qIdx, (q) => ({
        ...q,
        options: q.options.map((o, idx) =>
          idx === optIdx ? { ...o, imageUrl: url } : o,
        ),
      }));
    } catch {
      // ignore
    } finally {
      setUploadingKey(null);
    }
  }

  function handlePasteQuestionImage(
    qIdx: number,
    e: ClipboardEvent<HTMLTextAreaElement>,
  ) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleQuestionImageUpload(qIdx, file);
          break;
        }
      }
    }
  }

  function handlePasteOptionImage(
    qIdx: number,
    optIdx: number,
    e: ClipboardEvent<HTMLInputElement>,
  ) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleOptionImageUpload(qIdx, optIdx, file);
          break;
        }
      }
    }
  }

  const [showCsvHelp, setShowCsvHelp] = useState(false);

  return (
    <div className="rounded-2xl border border-[#0c4f82]/30 bg-sky-50/40 p-4">
      {/* Header Bar: Import CSV/Excel + Download Template + Tambah Soal Manual */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-200/70 pb-3.5">
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-extrabold text-[#072c4d]">
              Daftar Soal &amp; Import Excel/CSV ({questions.length} Soal di
              Preview)
            </p>
            <button
              type="button"
              onClick={() => setShowCsvHelp((prev) => !prev)}
              aria-label="Panduan kolom CSV"
              title="Lihat penjelasan fungsi tiap kolom CSV"
              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-[#072c4d]/30 bg-white text-[11px] font-extrabold text-[#072c4d] transition hover:bg-[#072c4d] hover:text-white"
            >
              ?
            </button>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-600">
            Import file CSV/Excel untuk langsung mengedit preview soal, atau
            tambahkan soal manual lengkap dengan rumus kuadrat &amp; gambar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadSampleQuestionsCsv}
            className="h-8 cursor-pointer rounded-xl border border-[#072c4d]/30 bg-white px-3 text-[11px] font-bold text-[#072c4d] transition hover:bg-sky-50"
          >
            Download Template CSV
          </button>

          <label className="flex h-8 cursor-pointer items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-3 text-[11px] font-extrabold text-[#04182b] shadow-2xs transition hover:brightness-105">
            <span>Import Excel / CSV</span>
            <input
              type="file"
              accept=".csv,.txt,.tsv"
              onChange={handleCsvFileImport}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() =>
              setQuestions((prev) => [...prev, createEmptyQuestionDraft("TWK")])
            }
            className="h-8 cursor-pointer rounded-xl bg-[#072c4d] px-3 text-[11px] font-bold text-white shadow-2xs transition hover:bg-[#04182b]"
          >
            + Tambah Soal #{startNumber + questions.length}
          </button>
        </div>
      </div>

      {showCsvHelp && (
        <div className="mt-3 rounded-xl border border-sky-200 bg-white p-3.5 text-[11px] text-slate-700 shadow-2xs">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-extrabold text-[#072c4d]">
              Panduan Fungsi Kolom Template CSV / Excel
            </p>
            <button
              type="button"
              onClick={() => setShowCsvHelp(false)}
              className="cursor-pointer font-bold text-slate-400 hover:text-slate-700"
            >
              Tutup ×
            </button>
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            <p>
              <span className="font-bold text-[#072c4d]">section</span>: Sub-tes soal (contoh: <code className="rounded bg-slate-100 px-1">TWK</code>, <code className="rounded bg-slate-100 px-1">TIU</code>, <code className="rounded bg-slate-100 px-1">TKP</code>).
            </p>
            <p>
              <span className="font-bold text-[#072c4d]">question</span>: Teks pertanyaan soal (mendukung rumus LaTeX <code className="rounded bg-slate-100 px-1">$...$</code>).
            </p>
            <p>
              <span className="font-bold text-[#072c4d]">option_a s/d option_e</span>: Teks pilihan jawaban A sampai E.
            </p>
            <p>
              <span className="font-bold text-[#072c4d]">correct_answer</span>: Kunci jawaban benar untuk soal biasa (<code className="rounded bg-slate-100 px-1">A</code>–<code className="rounded bg-slate-100 px-1">E</code>).
            </p>
            <p>
              <span className="font-bold text-[#072c4d]">tkp_scores</span>: Khusus TKP, bobot nilai A–E dipisah koma (contoh: <code className="rounded bg-slate-100 px-1">5,4,3,2,1</code>).
            </p>
            <p>
              <span className="font-bold text-[#072c4d]">points</span>: Poin jika benar untuk soal non-TKP (default <code className="rounded bg-slate-100 px-1">5</code>).
            </p>
            <p className="sm:col-span-2">
              <span className="font-bold text-[#072c4d]">explanation</span>: Pembahasan jawaban yang ditampilkan setelah peserta selesai ujian (opsional).
            </p>
          </div>
        </div>
      )}

      {topError && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-800"
        >
          {topError}
        </div>
      )}

      {importNotice && (
        <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
          {importNotice}
        </div>
      )}

      {/* Daftar Kartu Editor Soal (Preview & Edit) */}
      <div className="mt-3.5 space-y-4">
        {questions.map((q, qIdx) => {
          const displayNumber = startNumber + qIdx;
          const isWeighted = q.type === "WEIGHTED_CHOICE";
          const isPromptMissing =
            showValidation &&
            q.content.trim().length < 2 &&
            !Boolean(q.imageUrl?.trim());
          const emptyOptionLabels = showValidation
            ? q.options
                .filter(
                  (o) =>
                    o.content.trim().length < 1 &&
                    !Boolean(o.imageUrl?.trim()),
                )
                .map((o) => o.label)
            : [];

          return (
            <div
              key={qIdx}
              className={`rounded-2xl border bg-white p-4 shadow-2xs ${
                isPromptMissing || emptyOptionLabels.length > 0
                  ? "border-red-400 ring-2 ring-red-100"
                  : "border-slate-200"
              }`}
            >
              {/* Baris Atas Kartu Soal: Nomor, Kategori (TWK/TIU/TKP), Tipe Skor, & Hapus */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[#072c4d] px-2.5 py-1 text-[11px] font-extrabold text-white">
                    Soal #{displayNumber}
                  </span>

                  {/* Pilihan Sub-Tes Cepat */}
                  <select
                    aria-label={`Kategori soal nomor ${displayNumber}`}
                    value={q.section}
                    onChange={(e) => {
                      const nextSec = e.target.value;
                      const nextWeighted = nextSec === "TKP";
                      updateQuestion(qIdx, (prev) => ({
                        ...prev,
                        section: nextSec,
                        type: nextWeighted
                          ? "WEIGHTED_CHOICE"
                          : "SINGLE_CHOICE",
                        options: prev.options.map((o, idx) => ({
                          ...o,
                          score: nextWeighted
                            ? o.score > 0
                              ? o.score
                              : 5 - idx
                            : o.isCorrect
                              ? prev.points || 5
                              : 0,
                        })),
                      }));
                    }}
                    className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-extrabold text-[#072c4d] focus:border-[#072c4d] focus:outline-none"
                  >
                    <option value="TWK">TWK (Benar/Salah)</option>
                    <option value="TIU">TIU (Numerik/Figural)</option>
                    <option value="TKP">TKP (Skor 1–5)</option>
                    <option value="SKD">SKD Umum</option>
                  </select>

                  {!isWeighted && (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                      <span>Poin Benar:</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={q.points}
                        onChange={(e) =>
                          updateQuestion(qIdx, (prev) => ({
                            ...prev,
                            points: Math.max(1, Number(e.target.value || 5)),
                          }))
                        }
                        className="h-7 w-14 rounded-lg border border-slate-200 bg-slate-50 px-2 text-center text-xs font-extrabold text-slate-900"
                      />
                    </div>
                  )}
                </div>

                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setQuestions((prev) =>
                        prev.filter((_, idx) => idx !== qIdx),
                      )
                    }
                    className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                  >
                    Hapus Soal #{displayNumber}
                  </button>
                )}
              </div>

              {/* Toolbar Simbol Matematika & Kuadrat 1-Klik */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[10px] font-extrabold text-slate-500 uppercase">
                    Simbol Cepat:
                  </span>
                  {MATH_QUICK_BUTTONS.map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      title={btn.title}
                      onClick={() =>
                        updateQuestion(qIdx, (prev) => ({
                          ...prev,
                          content: `${prev.content}${btn.snippet}`,
                        }))
                      }
                      className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-extrabold text-[#072c4d] transition hover:border-[#072c4d] hover:bg-sky-50"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                {/* Tombol Upload Gambar Soal */}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-[#072c4d] transition hover:bg-sky-100">
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                  <span>
                    {uploadingKey === `q-${qIdx}`
                      ? "Mengunggah..."
                      : q.imageUrl
                        ? "Ganti Gambar Soal"
                        : "+ Gambar Soal"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleQuestionImageUpload(qIdx, f);
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Input Pertanyaan (Mendukung Paste Gambar Ctrl+V langsung) */}
              <div className="mt-2">
                <textarea
                  rows={2}
                  value={q.content}
                  onPaste={(e) => handlePasteQuestionImage(qIdx, e)}
                  onChange={(e) =>
                    updateQuestion(qIdx, (prev) => ({
                      ...prev,
                      content: e.target.value,
                    }))
                  }
                  placeholder={`Tulis pertanyaan soal nomor ${displayNumber} di sini (contoh kuadrat: x^2 + y^2 = 25, atau tekan Ctrl+V untuk paste screenshot gambar soal)...`}
                  className={`w-full rounded-xl border p-3 text-xs text-slate-900 focus:bg-white focus:outline-none ${
                    isPromptMissing
                      ? "border-red-400 bg-red-50/40 focus:border-red-600"
                      : "border-slate-200 bg-slate-50 focus:border-[#072c4d]"
                  }`}
                />
                {isPromptMissing && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    Pertanyaan Soal #{displayNumber} wajib diisi (atau unggah
                    gambar soal).
                  </p>
                )}

                {/* Live Preview Render Matematika jika mengandung ^, _, \frac, atau √ */}
                {(/[\^_√]|\\frac|\\sqrt/.test(q.content) ||
                  q.content.includes("$")) && (
                  <div className="mt-1.5 rounded-lg border border-sky-100 bg-sky-50/60 px-3 py-1.5 text-xs text-slate-800">
                    <span className="mr-2 text-[10px] font-extrabold text-[#0c4f82] uppercase">
                      Preview Rumus:
                    </span>
                    <MathText text={q.content} />
                  </div>
                )}

                {/* Preview Gambar Soal jika ada */}
                {q.imageUrl && (
                  <div className="mt-2 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                    <img
                      src={q.imageUrl}
                      alt={`Gambar soal ${displayNumber}`}
                      className="max-h-36 rounded-lg border border-slate-200 bg-white object-contain"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateQuestion(qIdx, (prev) => ({
                          ...prev,
                          imageUrl: "",
                        }))
                      }
                      className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                    >
                      Hapus Gambar
                    </button>
                  </div>
                )}
              </div>

              {/* Pilihan Jawaban A, B, C, D, E (Lengkap dengan Kunci/Skor & Upload Gambar Opsi) */}
              <div className="mt-3 space-y-2">
                <p className="text-[11px] font-bold text-slate-700">
                  {isWeighted
                    ? "Pilihan Jawaban A–E & Bobot Skor TKP (1 s/d 5):"
                    : "Pilihan Jawaban A–E (Klik huruf A/B/C/D/E untuk memilih Kunci Jawaban Benar):"}
                </p>

                {q.options.map((opt, optIdx) => {
                  const isKey = isWeighted ? opt.score === 5 : opt.isCorrect;

                  return (
                    <div key={opt.label} className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        {/* Tombol Huruf Opsi (Sekaligus Pemilih Kunci Jawaban untuk TWK/TIU) */}
                        <button
                          type="button"
                          onClick={() => {
                            if (isWeighted) return;
                            updateQuestion(qIdx, (prev) => ({
                              ...prev,
                              options: prev.options.map((item, idx) => ({
                                ...item,
                                isCorrect: idx === optIdx,
                                score: idx === optIdx ? prev.points || 5 : 0,
                              })),
                            }));
                          }}
                          title={
                            isWeighted
                              ? `Opsi ${opt.label}`
                              : `Jadikan ${opt.label} sebagai Kunci Jawaban Benar`
                          }
                          className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-xs font-extrabold transition ${
                            isKey
                              ? "bg-emerald-600 text-white shadow-2xs"
                              : "border border-slate-200 bg-slate-100 text-slate-700 hover:border-[#072c4d]"
                          }`}
                        >
                          {opt.label}
                        </button>

                        {/* Input Teks Opsi (Juga bisa Paste Gambar dengan Ctrl+V) */}
                        <input
                          type="text"
                          value={opt.content}
                          onPaste={(e) =>
                            handlePasteOptionImage(qIdx, optIdx, e)
                          }
                          onChange={(e) =>
                            updateQuestion(qIdx, (prev) => ({
                              ...prev,
                              options: prev.options.map((item, idx) =>
                                idx === optIdx
                                  ? { ...item, content: e.target.value }
                                  : item,
                              ),
                            }))
                          }
                          placeholder={`Isi jawaban ${opt.label} (bisa rumus x^2 atau Ctrl+V gambar)...`}
                          className={`h-9 flex-1 rounded-xl border px-3 text-xs text-slate-900 focus:bg-white focus:outline-none ${
                            showValidation &&
                            opt.content.trim().length < 1 &&
                            !Boolean(opt.imageUrl?.trim())
                              ? "border-red-400 bg-red-50/40 focus:border-red-600"
                              : "border-slate-200 bg-slate-50 focus:border-[#072c4d]"
                          }`}
                        />

                        {/* Jika TKP (Weighted Choice): Input Skor 1-5 */}
                        {isWeighted ? (
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] font-bold text-slate-500">
                              Skor:
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={5}
                              value={opt.score}
                              onChange={(e) => {
                                const val = Math.max(
                                  1,
                                  Math.min(5, Number(e.target.value || 1)),
                                );
                                updateQuestion(qIdx, (prev) => ({
                                  ...prev,
                                  options: prev.options.map((item, idx) =>
                                    idx === optIdx
                                      ? {
                                          ...item,
                                          score: val,
                                          isCorrect: val === 5,
                                        }
                                      : item,
                                  ),
                                }));
                              }}
                              className="h-9 w-13 rounded-xl border border-slate-200 bg-slate-50 px-2 text-center text-xs font-extrabold text-[#072c4d]"
                            />
                          </div>
                        ) : (
                          isKey && (
                            <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-1 text-[10px] font-extrabold text-emerald-800">
                              ✓ Kunci
                            </span>
                          )
                        )}

                        {/* Tombol Upload Gambar pada Opsi A-E */}
                        <label
                          title={`Upload gambar untuk pilihan ${opt.label}`}
                          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-[#072c4d] hover:text-[#072c4d]"
                        >
                          <svg
                            className="h-4 w-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <rect
                              x="3"
                              y="3"
                              width="18"
                              height="18"
                              rx="2"
                              ry="2"
                            />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <polyline points="21 15 16 10 5 21" />
                          </svg>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleOptionImageUpload(qIdx, optIdx, f);
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Preview Gambar Opsi jika ada */}
                      {opt.imageUrl && (
                        <div className="ml-11 flex items-center gap-2">
                          <img
                            src={opt.imageUrl}
                            alt={`Gambar opsi ${opt.label}`}
                            className="h-16 rounded-lg border border-slate-200 bg-white object-contain p-1"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestion(qIdx, (prev) => ({
                                ...prev,
                                options: prev.options.map((item, idx) =>
                                  idx === optIdx
                                    ? { ...item, imageUrl: "" }
                                    : item,
                                ),
                              }))
                            }
                            className="cursor-pointer text-[11px] font-bold text-red-600 hover:underline"
                          >
                            Hapus Gambar Opsi {opt.label}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {emptyOptionLabels.length > 0 && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    Pilihan jawaban {emptyOptionLabels.join(", ")} pada Soal #
                    {displayNumber} masih kosong. Harap lengkapi semua opsi A–E.
                  </p>
                )}
              </div>

              {/* Input Pembahasan Soal */}
              <div className="mt-3">
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Pembahasan &amp; Cara Cepat Soal #{displayNumber} (Ditampilkan
                  setelah peserta selesai ujian)
                </label>
                <textarea
                  rows={2}
                  value={q.explanation ?? ""}
                  onChange={(e) =>
                    updateQuestion(qIdx, (prev) => ({
                      ...prev,
                      explanation: e.target.value,
                    }))
                  }
                  placeholder="Tulis penjelasan kunci jawaban dan rumus penyelesaiannya..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
