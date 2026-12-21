"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLoadingOverlay } from "@/components/brand-loading-overlay";
import { ConfirmActionModal } from "@/components/confirm-action-modal";
import {
  approveOrderAction,
  rejectOrderAction,
} from "@/app/actions/billing-admin-actions";
import {
  deleteAdminChatInboxAction,
  sendChatMessageAction,
} from "@/app/actions/chat-actions";
import {
  createClientIdempotencyKey,
  preventEnterSubmitOnInputs,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import { InvoicePreviewModal } from "@/components/billing/invoice-preview-modal";
import { ActiveOrderTopStrip } from "@/components/chat/chat-order-cards";
import { ChatThreadPanel } from "@/components/chat/chat-thread-panel";
import {
  dedupeMessagesById,
  formatRelativeChatListTime,
  getChatInitials,
  replaceOptimisticMessage,
  type AdminChatInitialData,
  type AdminConversationSummary,
  type ChatMessageItem,
} from "@/components/chat/chat-types";

type InboxFilterKey =
  | "ALL"
  | "PRO"
  | "FREE"
  | "UNREAD"
  | "WAITING_ACCEPT";

export function AdminSupportChat({
  initialData,
  initialMobileOpenThread = false,
}: {
  initialData: AdminChatInitialData;
  initialMobileOpenThread?: boolean;
}) {
  const router = useRouter();

  const [conversations, setConversations] = useState<
    AdminConversationSummary[]
  >(initialData.conversations);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(
    initialData.selectedUserId,
  );
  const [messages, setMessages] = useState<ChatMessageItem[]>(
    initialData.selectedMessages,
  );
  const selectedUserIdRef = useRef<string | null>(initialData.selectedUserId);
  const syncSeqRef = useRef(0);
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(
    initialMobileOpenThread,
  );
  const [loadingThread, setLoadingThread] = useState(false);

  const [listFilter, setListFilter] = useState<InboxFilterKey>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [isBusyAction, setIsBusyAction] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [rejectTarget, setRejectTarget] = useState<AdminOrderItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [lightboxData, setLightboxData] = useState<{
    url: string;
    caption: string;
  } | null>(null);
  const [invoiceModalOrder, setInvoiceModalOrder] =
    useState<AdminOrderItem | null>(null);
  const [confirmDeleteInboxTarget, setConfirmDeleteInboxTarget] = useState<{
    userId: string;
    userName: string;
    pendingOrderInvoiceNo: string | null;
  } | null>(null);

  const selectedConversation = useMemo(
    () => conversations.find((c) => c.userId === selectedUserId) ?? null,
    [conversations, selectedUserId],
  );

  const counts = useMemo(() => {
    let pro = 0;
    let free = 0;
    let unread = 0;
    let waitingAccept = 0;
    for (const c of conversations) {
      if (c.isPremium) pro += 1;
      else free += 1;
      if (c.unreadCount > 0) unread += 1;
      if (c.activeOrder?.status === "WAITING_VERIFICATION") waitingAccept += 1;
    }
    return { pro, free, unread, waitingAccept };
  }, [conversations]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((c) => {
      if (listFilter === "PRO" && !c.isPremium) return false;
      if (listFilter === "FREE" && c.isPremium) return false;
      if (listFilter === "UNREAD" && c.unreadCount <= 0) return false;
      if (
        listFilter === "WAITING_ACCEPT" &&
        c.activeOrder?.status !== "WAITING_VERIFICATION"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.userName.toLowerCase().includes(q) ||
        c.userEmail.toLowerCase().includes(q) ||
        (c.userWhatsapp ?? "").toLowerCase().includes(q) ||
        (c.activeOrder?.invoiceNo ?? "").toLowerCase().includes(q) ||
        c.lastMessagePreview.toLowerCase().includes(q)
      );
    });
  }, [conversations, listFilter, searchQuery]);

  function updateSelectedUser(nextUserId: string | null) {
    selectedUserIdRef.current = nextUserId;
    setSelectedUserId(nextUserId);
  }

  async function fetchWorkspaceSnapshot(
    targetUserId: string | null,
    markRead = false,
  ) {
    const reqSeq = ++syncSeqRef.current;
    try {
      const shouldMarkRead = Boolean(targetUserId) && markRead;
      const qs = new URLSearchParams({
        markRead: shouldMarkRead ? "1" : "0",
      });
      if (targetUserId) {
        qs.set("userId", targetUserId);
      }

      const res = await fetch(`/api/chat/sync?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.ok || !data.workspace) return;

      // Abaikan respons usang jika pengguna sudah berpindah / menutup / menghapus chat saat request berlangsung
      if (reqSeq !== syncSeqRef.current) return;

      if (data.unreadCounts) {
        window.dispatchEvent(
          new CustomEvent("tryout:unread-sync", {
            detail: data.unreadCounts,
          }),
        );
      }

      setConversations(data.workspace.conversations);

      if (targetUserId && selectedUserIdRef.current === targetUserId) {
        if (data.workspace.selectedUserId === targetUserId) {
          setMessages((prev) => {
            const serverMsgs: ChatMessageItem[] =
              data.workspace.selectedMessages;
            const opt = prev.filter((m) => m.optimistic);
            return opt.length > 0
              ? dedupeMessagesById([...serverMsgs, ...opt])
              : dedupeMessagesById(serverMsgs);
          });
        } else if (data.workspace.selectedUserId === null) {
          updateSelectedUser(null);
          setMessages([]);
        }
      }
    } catch {
      // Abaikan gangguan sinyal sesaat
    }
  }

  useEffect(() => {
    let mounted = true;

    async function tick() {
      if (
        !mounted ||
        (typeof document !== "undefined" &&
          document.visibilityState !== "visible")
      ) {
        return;
      }
      const currentTarget = selectedUserIdRef.current;
      await fetchWorkspaceSnapshot(currentTarget, Boolean(currentTarget));
    }

    const interval = window.setInterval(() => {
      void tick();
    }, 3500);

    function handleVis() {
      if (document.visibilityState === "visible") {
        void tick();
      }
    }
    document.addEventListener("visibilitychange", handleVis);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSelectParticipant(userId: string) {
    setMobileShowThread(true);
    if (userId === selectedUserIdRef.current) return;

    updateSelectedUser(userId);
    setMessages([]);
    setLoadingThread(true);
    setConversations((prev) =>
      prev.map((c) => (c.userId === userId ? { ...c, unreadCount: 0 } : c)),
    );
    await fetchWorkspaceSnapshot(userId, true);
    setLoadingThread(false);
  }

  function handleCloseConversation() {
    syncSeqRef.current += 1;
    updateSelectedUser(null);
    setMessages([]);
    setMobileShowThread(false);
  }

  async function handleAdminSendMessage(payload: {
    body: string;
    attachmentUrl: string | null;
  }): Promise<boolean> {
    if (!selectedUserId) return false;

    const tempId = `opt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nowIso = new Date().toISOString();

    const optimisticMsg: ChatMessageItem = {
      id: tempId,
      conversationId: selectedConversation?.conversationId || "pending",
      senderId: initialData.currentAdminId,
      senderName: initialData.currentAdminName,
      senderRole: "ADMIN",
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
      targetUserId: selectedUserId,
      body: payload.body,
      attachmentUrl: payload.attachmentUrl,
    });

    if (!res.ok || !res.messageItem) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setFeedback({
        type: "error",
        text: res.error || "Gagal mengirim pesan ke peserta.",
      });
      return false;
    }

    setMessages((prev) =>
      replaceOptimisticMessage(prev, tempId, res.messageItem!),
    );
    void fetchWorkspaceSnapshot(selectedUserId, true);
    return true;
  }

  function requestDeleteChatInbox(targetUserId?: string | null) {
    const uid = targetUserId ?? selectedUserIdRef.current;
    if (!uid || isBusyAction) return;
    const conv = conversations.find((c) => c.userId === uid);
    const activeOrd = conv?.activeOrder;
    const pendingInvoice =
      activeOrd &&
      (activeOrd.status === "WAITING_VERIFICATION" ||
        activeOrd.status === "PENDING")
        ? activeOrd.invoiceNo
        : null;
    setConfirmDeleteInboxTarget({
      userId: uid,
      userName: conv?.userName || "Peserta",
      pendingOrderInvoiceNo: pendingInvoice,
    });
  }

  async function executeDeleteChatInbox(uid: string) {
    if (!uid || isBusyAction) return;

    setFeedback(null);
    setIsBusyAction(true);
    syncSeqRef.current += 1;
    try {
      const res = await deleteAdminChatInboxAction({
        participantUserId: uid,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menghapus chat peserta.",
        });
        return;
      }
      syncSeqRef.current += 1;
      setConversations((prev) => prev.filter((c) => c.userId !== uid));
      if (selectedUserIdRef.current === uid) {
        updateSelectedUser(null);
        setMessages([]);
        setMobileShowThread(false);
      }
      setFeedback({
        type: "success",
        text: "Percakapan berhasil dihapus.",
      });
      await fetchWorkspaceSnapshot(selectedUserIdRef.current, false);
    } finally {
      setIsBusyAction(false);
    }
  }

  async function handleApproveFromChat(orderId: string) {
    setFeedback(null);
    setIsBusyAction(true);
    try {
      const res = await approveOrderAction({
        orderId,
        idempotencyKey: createClientIdempotencyKey(),
      });
      if (res.ok) {
        setFeedback({
          type: "success",
          text:
            res.message ||
            "Pembayaran disetujui! Status peserta kini berubah menjadi PRO & Invoice PDF telah dikirim ke chat.",
        });
        await fetchWorkspaceSnapshot(selectedUserId, true);
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menyetujui pembayaran.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menyetujui pembayaran.",
      });
    } finally {
      setIsBusyAction(false);
    }
  }

  async function handleConfirmRejectFromChat() {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 4) {
      setRejectError(
        "Mohon isi alasan penolakan minimal 4 karakter agar jelas bagi peserta.",
      );
      return;
    }
    const targetOrderId = rejectTarget.id;
    const reasonText = rejectReason.trim();
    setRejectTarget(null);
    setRejectReason("");
    setRejectError("");

    setFeedback(null);
    setIsBusyAction(true);
    try {
      const res = await rejectOrderAction({
        orderId: targetOrderId,
        reason: reasonText,
      });
      if (res.ok) {
        setFeedback({
          type: "success",
          text:
            res.message ||
            "Pembayaran telah ditolak & alasan penolakan terkirim ke Chat peserta.",
        });
        await fetchWorkspaceSnapshot(selectedUserId, true);
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menolak pembayaran.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat menolak pembayaran.",
      });
    } finally {
      setIsBusyAction(false);
    }
  }

  return (
    <div className="min-w-0 space-y-3">
      {/* Overlay Blur Loader dengan Logo Utama */}
      {isBusyAction && <BrandLoadingOverlay />}

      {feedback && (
        <div
          role="alert"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xs ${feedback.type === "success"
            ? "border-emerald-300 bg-emerald-50 text-emerald-950"
            : "border-red-300 bg-red-50 text-red-900"
            }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer rounded-lg px-2 py-1 font-extrabold hover:bg-black/5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Workspace Split-Pane Responsif Satu Tempat Terpadu */}
      <section className="flex h-[calc(100vh-6rem)] min-h-[540px] max-h-[860px] min-w-0 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
        {/* ================= PANEL KIRI: DAFTAR PERCAKAPAN PESERTA ================= */}
        <aside
          aria-label="Daftar percakapan peserta"
          className={`w-full shrink-0 flex-col border-slate-200 bg-white lg:flex lg:w-88 lg:border-r xl:w-96 ${mobileShowThread ? "hidden" : "flex"
            }`}
        >
          {/* Header Pencarian & Filter PRO / FREE / Unread / Menunggu Accept */}
          <div className="border-b border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  Inbox Peserta
                </h1>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700">
                  {conversations.length}
                </span>
              </div>

              <Link
                href="/dashboard/billing"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-extrabold text-[#072c4d] transition hover:border-[#072c4d] hover:bg-sky-50"
              >
                Tabel Invoice
              </Link>
            </div>

            <div className="relative mt-3">
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari peserta, WA, atau #INV..."
                aria-label="Cari percakapan peserta"
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Filter Cepat: Semua | PRO | FREE | Belum Dibaca | Menunggu Accept */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setListFilter("ALL")}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${listFilter === "ALL"
                  ? "bg-[#072c4d] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
              >
                Semua
              </button>

              <button
                type="button"
                onClick={() => setListFilter("PRO")}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${listFilter === "PRO"
                  ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] text-[#04182b] shadow-2xs"
                  : "bg-[#F3D77D]/25 text-[#8A6418] hover:bg-[#F3D77D]/40"
                  }`}
              >
                PRO ({counts.pro})
              </button>

              <button
                type="button"
                onClick={() => setListFilter("FREE")}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${listFilter === "FREE"
                  ? "bg-slate-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
              >
                FREE ({counts.free})
              </button>

              <button
                type="button"
                onClick={() => setListFilter("UNREAD")}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${listFilter === "UNREAD"
                  ? "bg-[#072c4d] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
              >
                Belum Dibaca ({counts.unread})
              </button>

              {counts.waitingAccept > 0 && (
                <button
                  type="button"
                  onClick={() => setListFilter("WAITING_ACCEPT")}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${listFilter === "WAITING_ACCEPT"
                    ? "bg-amber-500 text-slate-950"
                    : "bg-amber-100 text-amber-950 hover:bg-amber-200"
                    }`}
                >
                  Menunggu Accept ({counts.waitingAccept})
                </button>
              )}
            </div>
          </div>

          {/* Daftar Baris Peserta dengan Badge PRO / FREE yang Tegas */}
          <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <p className="text-xs font-bold text-slate-700">
                  Belum ada percakapan pada filter ini.
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Pesan konsultasi maupun bukti transfer dari peserta akan
                  langsung muncul di urutan teratas.
                </p>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const active = c.userId === selectedUserId;
                const isWaitingAccept =
                  c.activeOrder?.status === "WAITING_VERIFICATION";

                return (
                  <div
                    key={c.conversationId}
                    className={`group relative flex w-full items-start transition ${active
                      ? "bg-sky-50/90"
                      : isWaitingAccept
                        ? "bg-amber-50/35 hover:bg-amber-50/60"
                        : "bg-white hover:bg-slate-50"
                      }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleSelectParticipant(c.userId)}
                      className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 py-3.5 pr-10 pl-4 text-left"
                    >
                      {c.userImage ? (
                        <img
                          src={c.userImage}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#072c4d] text-xs font-extrabold text-white">
                          {getChatInitials(c.userName, c.userEmail)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <p className="truncate text-xs font-extrabold text-slate-900">
                              {c.userName}
                            </p>
                            {/* Badge Pembeda PRO vs FREE */}
                            {c.isPremium ? (
                              <span className="shrink-0 rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-2 py-0.5 text-[9px] font-black tracking-wide text-[#04182b] shadow-2xs">
                                PRO
                              </span>
                            ) : (
                              <span className="shrink-0 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[9px] font-extrabold tracking-wide text-slate-600">
                                FREE
                              </span>
                            )}
                          </div>
                          <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                            {formatRelativeChatListTime(c.lastMessageAtIso)}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center justify-between gap-2">
                          <p
                            className={`truncate text-xs ${c.unreadCount > 0
                              ? "font-extrabold text-slate-900"
                              : "text-slate-500"
                              }`}
                          >
                            {c.lastMessagePreview}
                          </p>

                          {c.unreadCount > 0 && (
                            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-1.5 text-[10px] font-black text-[#04182b]">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>

                        {isWaitingAccept && (
                          <span className="mt-1.5 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                            Menunggu Accept • #{c.activeOrder?.invoiceNo}
                          </span>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        requestDeleteChatInbox(c.userId);
                      }}
                      disabled={isBusyAction}
                      aria-label={`Hapus percakapan ${c.userName} dari Inbox`}
                      title="Hapus dari Inbox"
                      className="absolute right-2.5 bottom-3 flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border border-transparent text-slate-400 opacity-70 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 disabled:opacity-40"
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"
                        />
                      </svg>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* ================= PANEL KANAN: RUANG CHAT PESERTA TERPILIH ================= */}
        <div
          className={`min-w-0 flex-1 flex-col ${mobileShowThread ? "flex" : "hidden lg:flex"
            }`}
        >
          {!selectedConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center bg-[#f4f7fb] px-6 text-center">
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
              <p className="mt-3 text-sm font-extrabold text-slate-900">
                Pilih Percakapan Peserta di Sebelah Kiri
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Seluruh konsultasi member PRO maupun tanya-jawab &amp; bukti
                pembayaran member FREE terkumpul rapi di satu tempat ini.
              </p>
            </div>
          ) : (
            <>
              {/* Header Identitas Peserta + Status PRO/FREE + Progres Tryout */}
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Kembali ke daftar percakapan"
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 lg:hidden"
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
                  </button>

                  {selectedConversation.userImage ? (
                    <img
                      src={selectedConversation.userImage}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#072c4d] text-xs font-extrabold text-white">
                      {getChatInitials(
                        selectedConversation.userName,
                        selectedConversation.userEmail,
                      )}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="truncate text-sm font-extrabold text-slate-900">
                        {selectedConversation.userName}
                      </h2>
                      {selectedConversation.isPremium ? (
                        <span className="rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-2.5 py-0.5 text-[10px] font-black text-[#04182b] shadow-2xs">
                          PRO • {selectedConversation.activePlanName || "Aktif"}
                        </span>
                      ) : (
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-600">
                          FREE
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="truncate">
                        {selectedConversation.userEmail}
                      </span>
                      {selectedConversation.userWhatsapp && (
                        <a
                          href={`https://wa.me/${selectedConversation.userWhatsapp}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-extrabold text-emerald-700 underline"
                        >
                          +{selectedConversation.userWhatsapp}
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Info Progres Tryout (Membantu saat Membalas Konsultasi Soal) + Invoice */}
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {selectedConversation.finishedTryoutsCount > 0 && (
                    <span className="rounded-xl border border-sky-200 bg-sky-50/80 px-3 py-1.5 text-[11px] font-bold text-[#072c4d]">
                      {selectedConversation.finishedTryoutsCount}x Tryout •
                      Tertinggi:{" "}
                      <strong>
                        {selectedConversation.highestTryoutScore ?? 0}
                      </strong>{" "}
                      • Rata:{" "}
                      <strong>
                        {selectedConversation.averageTryoutScore ?? 0}
                      </strong>
                    </span>
                  )}

                  {selectedConversation.latestPaidOrder &&
                    selectedConversation.latestPaidOrder.totalAmount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setInvoiceModalOrder(
                            selectedConversation.latestPaidOrder!,
                          )
                        }
                        className="h-8 cursor-pointer rounded-xl border border-[#072c4d] bg-white px-3 text-[11px] font-extrabold whitespace-nowrap text-[#072c4d] transition hover:bg-sky-50"
                      >
                        Invoice (PDF)
                      </button>
                    )}
                  <button
                    type="button"
                    disabled={isBusyAction}
                    onClick={() =>
                      requestDeleteChatInbox(selectedConversation.userId)
                    }
                    aria-label={`Hapus percakapan ${selectedConversation.userName}`}
                    title="Hapus chat & bersihkan file lampiran"
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 text-[11px] font-extrabold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                  >
                    <svg
                      className="h-3.5 w-3.5 shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"
                      />
                    </svg>
                    <span>Hapus Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseConversation}
                    aria-label="Tutup percakapan"
                    title="Tutup percakapan"
                    className="h-8 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100"
                  >
                    Tutup
                  </button>
                </div>
              </header>

              {/* Strip Aksi Cepat Order Aktif untuk Admin */}
              {selectedConversation.activeOrder && (
                <ActiveOrderTopStrip
                  order={selectedConversation.activeOrder}
                  viewerRole="ADMIN"
                  onOpenProof={(url, caption) =>
                    setLightboxData({
                      url,
                      caption: caption || "Bukti Pembayaran Peserta",
                    })
                  }
                  onOpenInvoice={(ord) => setInvoiceModalOrder(ord)}
                  onApproveOrder={(orderId) => void handleApproveFromChat(orderId)}
                  onRequestRejectOrder={(ord) => {
                    setRejectTarget(ord);
                    setRejectReason("");
                    setRejectError("");
                  }}
                />
              )}

              {loadingThread ? (
                <div className="flex flex-1 items-center justify-center bg-[#f4f7fb]">
                  <BrandLoadingOverlay
                    inline
                    size="sm"
                    label="Memuat percakapan..."
                  />
                </div>
              ) : (
                <ChatThreadPanel
                  key={selectedConversation.userId}
                  viewerRole="ADMIN"
                  messages={messages}
                  activeOrder={selectedConversation.activeOrder}
                  emptyStateTitle={`Belum ada pesan bersama ${selectedConversation.userName}`}
                  emptyStateDesc="Tulis sapaan, pembahasan soal, atau konfirmasi di kolom bawah."
                  placeholderText={`Balas ${selectedConversation.userName} (Enter untuk kirim, bisa paste gambar Ctrl+V)...`}
                  onSendMessage={handleAdminSendMessage}
                  onOpenProof={(url, caption) =>
                    setLightboxData({
                      url,
                      caption: caption || "Lampiran Gambar",
                    })
                  }
                  onOpenInvoice={(ord) => setInvoiceModalOrder(ord)}
                  onApproveOrder={(orderId) =>
                    void handleApproveFromChat(orderId)
                  }
                  onRequestRejectOrder={(ord) => {
                    setRejectTarget(ord);
                    setRejectReason("");
                    setRejectError("");
                  }}
                />
              )}
            </>
          )}
        </div>
      </section>

      {/* Modal Alasan Penolakan Pembayaran */}
      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tolak Verifikasi Pembayaran"
          onKeyDown={preventEnterSubmitOnInputs}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              Tolak Pembayaran #{rejectTarget.invoiceNo}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Alasan penolakan ini otomatis dikirim sebagai kartu pemberitahuan
              ke ruang Chat <strong>{rejectTarget.userName}</strong>.
            </p>

            <div className="mt-4">
              <label
                htmlFor="chat-reject-reason"
                className="block text-xs font-bold text-slate-700"
              >
                Alasan Penolakan <span className="text-red-600">*</span>
              </label>
              <textarea
                id="chat-reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectError) setRejectError("");
                }}
                placeholder="Contoh: Foto struk belum terlihat jelas atau nominal belum sesuai."
                className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:outline-none ${rejectError
                  ? "border-red-500 bg-red-50/40"
                  : "border-slate-300 focus:border-[#072c4d]"
                  }`}
              />
              {rejectError && (
                <p className="mt-1 text-[11px] font-bold text-red-600">
                  {rejectError}
                </p>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmRejectFromChat()}
                className="h-10 cursor-pointer rounded-xl bg-red-600 px-5 text-xs font-extrabold text-white hover:bg-red-700"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Zoom Gambar Bukti / Lampiran */}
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

      <ConfirmActionModal
        open={Boolean(confirmDeleteInboxTarget)}
        title="Hapus Percakapan Ini?"
        description={
          confirmDeleteInboxTarget ? (
            <>
              Yakin ingin menghapus seluruh pesan dan foto pada percakapan
              dengan{" "}
              <strong className="text-slate-900">
                {confirmDeleteInboxTarget.userName}
              </strong>
              ? Percakapan yang sudah dihapus tidak dapat dikembalikan lagi.
            </>
          ) : null
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        disabled={isBusyAction}
        onCancel={() => setConfirmDeleteInboxTarget(null)}
        onConfirm={() => {
          if (!confirmDeleteInboxTarget) return;
          const uid = confirmDeleteInboxTarget.userId;
          setConfirmDeleteInboxTarget(null);
          void executeDeleteChatInbox(uid);
        }}
      />
    </div>
  );
}
