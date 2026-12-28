"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { sendChatMessageAction } from "@/app/actions/chat-actions";
import type { AdminOrderItem } from "@/components/billing/billing-types";
import { InvoicePreviewModal } from "@/components/billing/invoice-preview-modal";
import { OrderProofUploadModal } from "@/components/billing/order-proof-upload-modal";
import { ActiveOrderTopStrip } from "@/components/chat/chat-order-cards";
import { ChatThreadPanel } from "@/components/chat/chat-thread-panel";
import {
  dedupeMessagesById,
  replaceOptimisticMessage,
  type ChatMessageItem,
  type ParticipantChatInitialData,
} from "@/components/chat/chat-types";

export function ParticipantSupportChat({
  initialData,
}: {
  initialData: ParticipantChatInitialData;
}) {
  const [messages, setMessages] = useState<ChatMessageItem[]>(
    initialData.messages,
  );
  const [activeOrder, setActiveOrder] = useState<AdminOrderItem | null>(
    initialData.activeOrder,
  );
  const [isPremium, setIsPremium] = useState<boolean>(initialData.isPremium);
  const [activePlanName, setActivePlanName] = useState<string | null>(
    initialData.activePlanName,
  );

  const [toastBanner, setToastBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [lightboxData, setLightboxData] = useState<{
    url: string;
    caption: string;
  } | null>(null);
  const [invoiceModalOrder, setInvoiceModalOrder] =
    useState<AdminOrderItem | null>(null);
  const [proofUploadOrder, setProofUploadOrder] =
    useState<AdminOrderItem | null>(null);

  async function refreshRoomNow() {
    try {
      const res = await fetch("/api/chat/sync?markRead=1", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.ok || !data.room) return;
      setMessages(dedupeMessagesById(data.room.messages));
      setActiveOrder(data.room.activeOrder ?? null);
      setIsPremium(Boolean(data.room.isPremium));
      setActivePlanName(data.room.activePlanName ?? null);
    } catch {
      // Abaikan gangguan sesaat
    }
  }

  useEffect(() => {
    let active = true;

    async function syncRoom() {
      if (
        typeof document !== "undefined" &&
        document.visibilityState !== "visible"
      ) {
        return;
      }
      try {
        const res = await fetch("/api/chat/sync?markRead=1", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data?.ok) return;

        if (data.unreadCounts) {
          window.dispatchEvent(
            new CustomEvent("tryout:unread-sync", {
              detail: data.unreadCounts,
            }),
          );
        }

        if (data.room) {
          setMessages((prev) => {
            const serverList: ChatMessageItem[] = data.room.messages;
            const optimisticLeft = prev.filter((m) => m.optimistic);
            if (optimisticLeft.length === 0) {
              return dedupeMessagesById(serverList);
            }
            return dedupeMessagesById([...serverList, ...optimisticLeft]);
          });
          setActiveOrder(data.room.activeOrder ?? null);
          setIsPremium(Boolean(data.room.isPremium));
          setActivePlanName(data.room.activePlanName ?? null);
        }
      } catch {
        // Abaikan gangguan sinyal sesaat
      }
    }

    void syncRoom();

    const timer = window.setInterval(() => {
      void syncRoom();
    }, 3500);

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        void syncRoom();
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  async function handleSendMessage(payload: {
    body: string;
    attachmentUrl: string | null;
  }): Promise<boolean> {
    const tempId = `opt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nowIso = new Date().toISOString();

    const optimisticMsg: ChatMessageItem = {
      id: tempId,
      conversationId: initialData.conversationId || "pending",
      senderId: initialData.currentUserId,
      senderName: initialData.currentUserName,
      senderRole: "PARTICIPANT",
      senderImage: null,
      type: payload.attachmentUrl ? "IMAGE" : "TEXT",
      body: payload.body || null,
      attachmentUrl: payload.attachmentUrl,
      orderId: null,
      order: null,
      readAtIso: null,
      createdAtIso: nowIso,
      optimistic: true,
    };

    setMessages((prev) => [...prev, optimisticMsg]);

    const res = await sendChatMessageAction({
      body: payload.body,
      attachmentUrl: payload.attachmentUrl,
    });

    if (!res.ok || !res.messageItem) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setToastBanner({
        type: "error",
        text: res.error || "Pesan gagal dikirim. Silakan coba lagi.",
      });
      return false;
    }

    setMessages((prev) =>
      replaceOptimisticMessage(prev, tempId, res.messageItem!),
    );
    if (res.updatedActiveOrder !== undefined) {
      setActiveOrder(res.updatedActiveOrder ?? null);
    }
    return true;
  }

  return (
    <div className="min-w-0 space-y-3">
      {/* Notifikasi Status Otomatis */}
      {toastBanner && (
        <div
          role="alert"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xs ${
            toastBanner.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-950"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <span>{toastBanner.text}</span>
          <button
            type="button"
            onClick={() => setToastBanner(null)}
            className="cursor-pointer rounded-lg px-2 py-1 font-extrabold hover:bg-black/5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Kotak Utama Ruang Chat Terpadu Peserta */}
      <section className="flex h-[calc(100vh-6rem)] min-h-[530px] max-h-[860px] min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
        {/* Header Ruang Chat Otomatis Menyesuaikan Status PRO / FREE */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#0c4f82_0%,#072c4d_100%)] text-xs font-black text-white shadow-2xs">
              {isPremium ? "PRO" : "AD"}
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                  {isPremium
                    ? "Chat Admin & Konsultasi Mentor"
                    : "Chat Admin & Konfirmasi Pembayaran"}
                </h1>
                {isPremium ? (
                  <span className="rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-2.5 py-0.5 text-[10px] font-black text-[#04182b] shadow-2xs">
                    MEMBER PRO{activePlanName ? ` • ${activePlanName}` : ""}
                  </span>
                ) : (
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-600">
                    AKUN FREE
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-slate-500">
                {isPremium
                  ? "Bebas diskusi soal/materi bersama Mentor (bisa paste screenshot soal Ctrl+V) maupun bantuan langganan di satu tempat."
                  : "Tanyakan seputar paket, konsultasi, atau bantuan kendala akun langsung kepada Admin."}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {!isPremium && (
              <Link
                href="/dashboard/billing"
                className="inline-flex h-9 items-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-3.5 text-xs font-extrabold whitespace-nowrap text-[#04182b] shadow-2xs transition hover:brightness-105"
              >
                Upgrade Pro
              </Link>
            )}

            <Link
              href="/dashboard/billing/invoice"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-extrabold whitespace-nowrap text-[#072c4d] shadow-2xs transition hover:border-[#072c4d] hover:bg-sky-50"
            >
              <svg
                className="h-4 w-4 text-[#B88928]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
              <span>Pesanan &amp; Invoice</span>
            </Link>
          </div>
        </header>

        {/* Banner Tipis Pesanan Aktif (Jika Sedang Ada Order Proses Pembayaran / Menunggu Accept) */}
        {activeOrder && (
          <ActiveOrderTopStrip
            order={activeOrder}
            viewerRole="PARTICIPANT"
            onOpenProof={(url, caption) =>
              setLightboxData({ url, caption: caption || "Bukti Pembayaran" })
            }
            onOpenInvoice={(ord) => setInvoiceModalOrder(ord)}
            onUploadProof={(ord) => setProofUploadOrder(ord)}
          />
        )}

        {/* Thread Pesan + 1 Bar Input Chat Simpel */}
        <ChatThreadPanel
          viewerRole="PARTICIPANT"
          messages={messages}
          activeOrder={activeOrder}
          emptyStateTitle={
            isPremium
              ? "Mulai Konsultasi Soal atau Hubungi Admin"
              : "Halo! Ada yang bisa dibantu oleh Admin?"
          }
          emptyStateDesc={
            isPremium
              ? "Sebagai Member Pro, Anda bebas menanyakan materi modul, pembahasan soal sulit, maupun bantuan akun langsung di ruangan ini."
              : "Ketik pertanyaan atau lampirkan gambar untuk berdiskusi langsung dengan Admin."
          }
          placeholderText={
            isPremium
              ? "Tulis pertanyaan materi/soal atau pesan ke Admin & Mentor (bisa Ctrl+V gambar)..."
              : "Tulis pesan atau pertanyaan untuk Admin (Enter untuk kirim)..."
          }
          onSendMessage={handleSendMessage}
          onOpenProof={(url, caption) =>
            setLightboxData({ url, caption: caption || "Lampiran Gambar" })
          }
          onOpenInvoice={(ord) => setInvoiceModalOrder(ord)}
          onRequestUploadOrderProof={(ord) => setProofUploadOrder(ord)}
        />
      </section>

      {/* Modal Zoom Gambar */}
      {lightboxData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Gambar"
          onClick={() => setLightboxData(null)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-hidden rounded-3xl bg-white p-4 shadow-2xl sm:p-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <p className="truncate text-xs font-extrabold text-slate-800 sm:text-sm">
                {lightboxData.caption}
              </p>
              <button
                type="button"
                onClick={() => setLightboxData(null)}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>
            <div className="mt-3 overflow-auto rounded-2xl bg-slate-50 p-2">
              <img
                src={lightboxData.url}
                alt={lightboxData.caption}
                className="mx-auto max-h-[72vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview & Unduh PDF Invoice Resmi */}
      {invoiceModalOrder && (
        <InvoicePreviewModal
          order={invoiceModalOrder}
          onClose={() => setInvoiceModalOrder(null)}
        />
      )}

      {/* Modal Resmi Upload / Ganti Bukti Pesanan dari Pita Atas Ruang Chat */}
      {proofUploadOrder && (
        <OrderProofUploadModal
          key={proofUploadOrder.id}
          order={proofUploadOrder}
          onClose={() => setProofUploadOrder(null)}
          onSuccess={(msg) => {
            setProofUploadOrder(null);
            setToastBanner({ type: "success", text: msg });
            void refreshRoomNow();
          }}
        />
      )}
    </div>
  );
}
