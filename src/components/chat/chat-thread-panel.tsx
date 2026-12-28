"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  formatRupiah,
  getOrderStatusBadge,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import {
  compressImageFileToWebp,
  uploadFileClient,
  validateClientImageFile,
} from "@/lib/client-upload";
import {
  formatChatDayDivider,
  formatChatTimeShort,
  type ChatMessageItem,
} from "@/components/chat/chat-types";
import { SystemOrderBubbleCard } from "@/components/chat/chat-order-cards";

export function ChatThreadPanel({
  viewerRole,
  messages,
  activeOrder = null,
  emptyStateTitle,
  emptyStateDesc,
  placeholderText,
  onSendMessage,
  onOpenProof,
  onOpenInvoice,
  onRequestUploadOrderProof,
  onApproveOrder,
  onRequestRejectOrder,
}: {
  viewerRole: "ADMIN" | "PARTICIPANT";
  messages: ChatMessageItem[];
  activeOrder?: AdminOrderItem | null;
  emptyStateTitle: string;
  emptyStateDesc: string;
  placeholderText: string;
  onSendMessage: (payload: {
    body: string;
    attachmentUrl: string | null;
  }) => Promise<boolean>;
  onOpenProof: (url: string, caption?: string) => void;
  onOpenInvoice: (order: AdminOrderItem) => void;
  onRequestUploadOrderProof?: (order: AdminOrderItem) => void;
  onApproveOrder?: (orderId: string) => void;
  onRequestRejectOrder?: (order: AdminOrderItem) => void;
}) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachMenuWrapRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef<number>(0);

  const [text, setText] = useState("");
  const [stagedImageUrl, setStagedImageUrl] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [stagedFileName, setStagedFileName] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [sending, setSending] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);

  const hasActionableInvoice = Boolean(
    viewerRole === "PARTICIPANT" &&
    activeOrder &&
    onRequestUploadOrderProof &&
    (activeOrder.status === "PENDING" ||
      activeOrder.status === "WAITING_VERIFICATION" ||
      activeOrder.status === "REJECTED"),
  );

  useEffect(() => {
    if (!attachMenuOpen) return;

    function handlePointerDown(ev: MouseEvent) {
      if (
        attachMenuWrapRef.current &&
        !attachMenuWrapRef.current.contains(ev.target as Node)
      ) {
        setAttachMenuOpen(false);
      }
    }
    function handleKeyDown(ev: globalThis.KeyboardEvent) {
      if (ev.key === "Escape") {
        setAttachMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [attachMenuOpen]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  // Auto-scroll ke pesan paling bawah saat pertama buka atau ada pesan baru masuk
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const prevCount = prevMsgCountRef.current;
    const nextCount = messages.length;
    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight;

    if (prevCount === 0 || nextCount > prevCount) {
      if (prevCount === 0 || distanceFromBottom < 260) {
        requestAnimationFrame(() => {
          el.scrollTop = el.scrollHeight;
        });
      }
    }
    prevMsgCountRef.current = nextCount;
  }, [messages]);

  async function uploadImageFile(file: File) {
    setComposerError(null);
    setStagedImageUrl(null);

    const validationErr = await validateClientImageFile(file);
    if (validationErr) {
      setLocalPreviewUrl(null);
      setComposerError(validationErr);
      return;
    }

    // Preview langsung tampil instan (0 ms) ala WhatsApp sebelum upload selesai
    setLocalPreviewUrl(URL.createObjectURL(file));
    setStagedFileName(file.name || "lampiran-gambar.jpg");
    setUploadingImage(true);
    try {
      const compressed = await compressImageFileToWebp(file, 1280, 0.74);
      const res = await uploadFileClient({ file: compressed, folder: "proofs" });
      if (!res.ok) {
        setLocalPreviewUrl(null);
        setStagedFileName("");
        setComposerError(res.error);
        return;
      }
      setStagedImageUrl(res.url);
    } catch {
      setLocalPreviewUrl(null);
      setStagedFileName("");
      setComposerError(
        "Terjadi kesalahan jaringan saat mengunggah gambar.",
      );
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await uploadImageFile(file);
  }

  async function handlePasteClipboard(e: ClipboardEvent<HTMLTextAreaElement>) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item.type.startsWith("image/")) {
        const pastedFile = item.getAsFile();
        if (pastedFile) {
          e.preventDefault();
          await uploadImageFile(pastedFile);
          break;
        }
      }
    }
  }

  async function submitCurrentMessage() {
    if (sending || uploadingImage) return;
    const cleanText = text.trim();
    if (!cleanText && !stagedImageUrl) return;

    setComposerError(null);
    setSending(true);

    const payloadBody = cleanText;
    const payloadImg = stagedImageUrl;

    // Bersihkan input lebih dulu agar responsif (Optimistic feel)
    setText("");
    setStagedImageUrl(null);
    setLocalPreviewUrl(null);
    setStagedFileName("");

    const ok = await onSendMessage({
      body: payloadBody,
      attachmentUrl: payloadImg,
    });

    if (!ok) {
      // Kembalikan teks & gambar jika gagal terkirim agar pengguna tidak kehilangan ketikan
      setText(payloadBody);
      setStagedImageUrl(payloadImg);
    }
    setSending(false);
  }

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void submitCurrentMessage();
  }

  function handleTextareaKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitCurrentMessage();
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#f4f7fb]">
      {/* Area Gelembung Percakapan */}
      <div
        ref={scrollContainerRef}
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-4 sm:px-6"
      >
        {messages.length === 0 ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center px-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#072c4d]/10 text-[#072c4d]">
              <svg
                className="h-7 w-7"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <h3 className="mt-3 text-sm font-extrabold text-slate-900">
              {emptyStateTitle}
            </h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              {emptyStateDesc}
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const currentDayLabel = formatChatDayDivider(msg.createdAtIso);
            const prevDayLabel =
              idx > 0
                ? formatChatDayDivider(messages[idx - 1].createdAtIso)
                : "";
            const showDayDivider = currentDayLabel !== prevDayLabel;

            // Pesan milik sisi penampil berada di kanan, lawan bicara di kiri
            const isMine = msg.senderRole === viewerRole;

            return (
              <div key={msg.id}>
                {showDayDivider && (
                  <div className="my-3 flex justify-center">
                    <span className="rounded-full border border-slate-200/80 bg-white/90 px-3 py-1 text-[10px] font-extrabold text-slate-500 shadow-2xs">
                      {currentDayLabel}
                    </span>
                  </div>
                )}

                {msg.type === "SYSTEM" ? (
                  <SystemOrderBubbleCard
                    msg={msg}
                    onOpenInvoice={onOpenInvoice}
                  />
                ) : (
                  <div
                    className={`flex ${isMine ? "justify-end" : "justify-start"
                      }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs sm:max-w-[74%] ${isMine
                        ? "rounded-br-md bg-[#072c4d] text-white"
                        : "rounded-bl-md border border-slate-200/90 bg-white text-slate-900"
                        } ${msg.optimistic ? "opacity-75" : ""}`}
                    >
                      {/* Nama pengirim pada gelembung masuk */}
                      {!isMine && (
                        <p className="mb-1 text-[11px] font-extrabold text-[#0c4f82]">
                          {msg.senderRole === "ADMIN"
                            ? `${msg.senderName} (Admin)`
                            : msg.senderName}
                        </p>
                      )}

                      {/* Label Khusus Jika Pesan Adalah Bukti Pembayaran */}
                      {msg.type === "PAYMENT_PROOF" && msg.order && (
                        <div
                          className={`mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 ${isMine
                            ? "bg-white/12 text-white"
                            : "border border-amber-200 bg-amber-50/80 text-slate-900"
                            }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[10px] font-extrabold tracking-wide uppercase opacity-85">
                              Bukti Pembayaran
                            </p>
                            <p className="font-mono text-[11px] font-black">
                              #{msg.order.invoiceNo} •{" "}
                              {formatRupiah(msg.order.totalAmount)}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${getOrderStatusBadge(msg.order.status).className
                              }`}
                          >
                            {getOrderStatusBadge(msg.order.status).label}
                          </span>
                        </div>
                      )}

                      {/* Lampiran Foto / Bukti Transfer */}
                      {msg.attachmentUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenProof(
                              msg.attachmentUrl!,
                              msg.order
                                ? `Bukti Pembayaran #${msg.order.invoiceNo}`
                                : `Lampiran dari ${msg.senderName}`,
                            )
                          }
                          className="group relative mb-1.5 block overflow-hidden rounded-xl border border-black/10 bg-black/5 text-left"
                        >
                          <img
                            src={msg.attachmentUrl}
                            alt="Lampiran gambar chat"
                            className="max-h-64 w-auto max-w-full rounded-xl object-contain transition group-hover:brightness-95"
                          />
                          <span className="absolute right-2 bottom-2 rounded-lg bg-slate-950/70 px-2 py-0.5 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100">
                            Perbesar Gambar
                          </span>
                        </button>
                      )}

                      {/* Isi Teks Pesan */}
                      {msg.body && (
                        <p className="leading-relaxed whitespace-pre-wrap break-words">
                          {msg.body}
                        </p>
                      )}

                      {/* Tombol Cepat Accept / Tolak untuk Admin langsung di bawah Foto Bukti Bayar */}
                      {viewerRole === "ADMIN" &&
                        msg.type === "PAYMENT_PROOF" &&
                        msg.order &&
                        (msg.order.status === "WAITING_VERIFICATION" ||
                          msg.order.status === "PENDING") && (
                          <div className="mt-2.5 flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-200 pt-2">
                            {onRequestRejectOrder && (
                              <button
                                type="button"
                                onClick={() => onRequestRejectOrder(msg.order!)}
                                className="h-8 cursor-pointer rounded-lg border border-red-300 bg-red-50 px-3 text-[11px] font-extrabold text-red-800 transition hover:bg-red-100"
                              >
                                Tolak
                              </button>
                            )}
                            {onApproveOrder && (
                              <button
                                type="button"
                                onClick={() => onApproveOrder(msg.order!.id)}
                                className="h-8 cursor-pointer rounded-lg bg-emerald-600 px-3.5 text-[11px] font-extrabold text-white shadow-2xs transition hover:bg-emerald-700"
                              >
                                Accept (Setujui)
                              </button>
                            )}
                          </div>
                        )}

                      {/* Tombol Lihat Invoice langsung pada bubble bukti bayar yang sudah LUNAS */}
                      {msg.type === "PAYMENT_PROOF" &&
                        msg.order &&
                        msg.order.status === "PAID" && (
                          <div
                            className={`mt-2 border-t pt-2 ${isMine ? "border-white/15" : "border-slate-200"
                              }`}
                          >
                            <button
                              type="button"
                              onClick={() => onOpenInvoice(msg.order!)}
                              className={`h-8 w-full cursor-pointer rounded-lg px-3 text-[11px] font-extrabold transition ${isMine
                                ? "bg-white text-[#072c4d] hover:bg-sky-50"
                                : "bg-[#072c4d] text-white hover:bg-[#04182b]"
                                }`}
                            >
                              Lihat Invoice Resmi (PDF)
                            </button>
                          </div>
                        )}

                      {/* Jam & Indikator Status Dibaca */}
                      <div
                        className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${isMine ? "text-sky-200/85" : "text-slate-400"
                          }`}
                      >
                        <span>{formatChatTimeShort(msg.createdAtIso)}</span>
                        {isMine && (
                          <span className="font-bold">
                            {msg.optimistic
                              ? "• Mengirim..."
                              : msg.readAtIso
                                ? "• Dibaca"
                                : "• Terkirim"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bar Input Pesan Sederhana (1 Tombol Upload Gambar + Paste Ctrl+V + Ketik Teks) */}
      <form
        onSubmit={handleFormSubmit}
        className="border-t border-slate-200 bg-white px-3.5 py-3 sm:px-5"
      >
        {composerError && (
          <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
            <span>{composerError}</span>
            <button
              type="button"
              onClick={() => setComposerError(null)}
              className="cursor-pointer px-1 font-extrabold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Preview Gambar Instan Ala WhatsApp */}
        {(localPreviewUrl || stagedImageUrl) && (
          <div className="mb-2.5 flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={localPreviewUrl || stagedImageUrl || ""}
                alt="Preview lampiran"
                className={`h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-white object-cover ${uploadingImage ? "opacity-70" : "opacity-100"
                  }`}
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900">
                  {stagedFileName || "Gambar siap dikirim"}
                </p>
                {uploadingImage ? (
                  <p className="text-[11px] font-bold text-[#0c4f82]">
                    Menyiapkan gambar...
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Tambahkan keterangan jika perlu, lalu klik Kirim.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStagedImageUrl(null);
                setLocalPreviewUrl(null);
                setStagedFileName("");
              }}
              aria-label="Batalkan gambar"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-xs font-extrabold text-slate-600 shadow-2xs hover:bg-red-50 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileInputChange}
            className="hidden"
          />

          {/* Tombol Galeri Pintar: Langsung pilih foto jika tidak ada invoice aktif, atau buka 2 pilihan ala WhatsApp tepat di ATAS tombol */}
          <div ref={attachMenuWrapRef} className="relative shrink-0">
            {attachMenuOpen && hasActionableInvoice && activeOrder && (
              <div
                role="menu"
                aria-label="Pilihan lampiran gambar"
                style={{
                  bottom: "calc(100% + 10px)",
                  left: 0,
                  width: "18.5rem",
                }}
                className="absolute z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl"
              >
                <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                  Pilih Jenis Gambar
                </p>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAttachMenuOpen(false);
                    onRequestUploadOrderProof?.(activeOrder);
                  }}
                  className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-2.5 text-left transition hover:bg-amber-100/85"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] text-[#04182b] shadow-2xs">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="2" y1="10" x2="22" y2="10" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-slate-900">
                      {activeOrder.status === "PENDING"
                        ? "Unggah Bukti Pembayaran"
                        : activeOrder.status === "REJECTED"
                          ? activeOrder.totalAmount === 0
                            ? "Unggah Ulang Bukti Syarat"
                            : "Unggah Ulang Bukti Bayar"
                          : activeOrder.totalAmount === 0
                            ? "Ganti Bukti Syarat Klaim"
                            : "Ganti Bukti Pembayaran"}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-amber-950/85">
                      #{activeOrder.invoiceNo} •{" "}
                      {activeOrder.totalAmount === 0
                        ? "Rp 0 (Klaim Gratis)"
                        : formatRupiah(activeOrder.totalAmount)}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAttachMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="mt-1.5 flex w-full cursor-pointer items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-left transition hover:bg-slate-100"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100/80 text-[#072c4d]">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-slate-800">
                      Upload Gambar
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Tanya soal, screenshot kendala, atau diskusi
                    </p>
                  </div>
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={uploadingImage || sending}
              aria-haspopup={hasActionableInvoice ? "menu" : undefined}
              aria-expanded={hasActionableInvoice ? attachMenuOpen : undefined}
              onClick={() => {
                if (hasActionableInvoice) {
                  setAttachMenuOpen((prev) => !prev);
                } else {
                  fileInputRef.current?.click();
                }
              }}
              title={
                hasActionableInvoice
                  ? "Pilih: Unggah Bukti Pesanan atau Kirim Gambar Chat"
                  : "Lampirkan gambar chat"
              }
              aria-label={
                hasActionableInvoice
                  ? "Pilihan lampirkan gambar atau unggah bukti pesanan"
                  : "Lampirkan gambar chat"
              }
              className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-[#072c4d] hover:bg-sky-50 hover:text-[#072c4d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {hasActionableInvoice &&
                activeOrder &&
                (activeOrder.status === "PENDING" ||
                  activeOrder.status === "REJECTED") && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#D7AE46] ring-2 ring-white"
                  />
                )}
              {uploadingImage ? (
                <img
                  src="/logo.webp"
                  alt=""
                  width={20}
                  height={20}
                  aria-hidden="true"
                  className="h-5 w-5 animate-pulse rounded-full object-contain"
                />
              ) : (
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
              )}
            </button>
          </div>

          {/* Kotak Ketik Pesan (Mendukung Paste Screenshot Ctrl+V) */}
          <textarea
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            onPaste={handlePasteClipboard}
            placeholder={
              uploadingImage ? "Mengunggah gambar..." : placeholderText
            }
            aria-label="Tulis pesan chat"
            className="max-h-32 min-h-[44px] min-w-0 flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-900 placeholder-slate-400 transition focus:border-[#072c4d] focus:bg-white focus:outline-none"
          />

          {/* Tombol Kirim */}
          <button
            type="submit"
            disabled={
              sending || uploadingImage || (!text.trim() && !stagedImageUrl)
            }
            className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold text-[#04182b] shadow-2xs transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45 sm:px-5"
          >
            <span>Kirim</span>
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}
