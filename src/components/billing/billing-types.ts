export type BillingSubTab =
  | "verifikasi"
  | "paket"
  | "rekening"
  | "beri-paket";

export type UserBillingSubTab = "pilihan" | "aktif" | "invoice";

export type ParticipantActiveSubData = {
  planName: string;
  durationDays: number;
  startsAtIso: string;
  endsAtIso: string;
  daysLeft: number;
};

export type AdminPlanItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  durationDays: number;
  coversAll: boolean;
  isActive: boolean;
  sortOrder: number;
  ordersCount: number;
  subscriptionsCount: number;
};

export type AdminPaymentMethodItem = {
  id: string;
  name: string;
  accountName: string;
  accountNumber: string;
  qrisImageUrl: string | null;
  instructions: string;
  isActive: boolean;
  sortOrder: number;
  ordersCount: number;
};

export type AdminOrderItem = {
  id: string;
  invoiceNo: string;
  status:
    | "PENDING"
    | "WAITING_VERIFICATION"
    | "PAID"
    | "REJECTED"
    | "EXPIRED"
    | "CANCELLED";
  baseAmount: number;
  totalAmount: number;
  proofUrl: string | null;
  proofUploadedAtIso: string | null;
  userNote: string | null;
  rejectReason: string | null;
  createdAtIso: string;
  verifiedAtIso: string | null;
  expiresAtIso: string;
  // Relasi Peserta
  userId: string;
  userName: string;
  userEmail: string;
  userWhatsapp: string | null;
  userInstitution: string | null;
  // Relasi Paket & Metode Bayar
  planId: string;
  planName: string;
  planDurationDays: number;
  paymentMethodName: string | null;
  paymentAccountName?: string | null;
  paymentAccountNumber?: string | null;
  paymentQrisImageUrl?: string | null;
  paymentInstructions?: string | null;
  verifiedByName: string | null;
  // Relasi Masa Aktif Langganan (jika sudah PAID)
  subscriptionStartsAtIso: string | null;
  subscriptionEndsAtIso: string | null;
};

export type ParticipantOptionItem = {
  id: string;
  name: string;
  email: string;
  whatsapp: string | null;
  isPremium: boolean;
  activePlanName: string | null;
  activeEndsAtIso: string | null;
  lastGrantedByName: string | null;
  lastGrantedAtIso: string | null;
  waitingOrderInvoiceNo: string | null;
};

export function createClientIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export type BillingSummaryStats = {
  waitingVerificationCount: number;
  paidOrdersCount: number;
  totalRevenuePaid: number;
  activePlansCount: number;
  activeMethodsCount: number;
};

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatBillingDateTime(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatBillingDateOnly(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function getOrderStatusBadge(status: AdminOrderItem["status"]): {
  label: string;
  className: string;
} {
  switch (status) {
    case "WAITING_VERIFICATION":
      return {
        label: "Menunggu Accept",
        className: "bg-amber-100 text-amber-900 border border-amber-300",
      };
    case "PAID":
      return {
        label: "Pesanan Selesai (Lunas)",
        className: "bg-emerald-100 text-emerald-900 border border-emerald-300",
      };
    case "PENDING":
      return {
        label: "Proses Pembayaran",
        className: "bg-sky-100 text-[#072c4d] border border-sky-200",
      };
    case "REJECTED":
      return {
        label: "Ditolak Admin",
        className: "bg-red-100 text-red-900 border border-red-300",
      };
    case "EXPIRED":
      return {
        label: "Kedaluwarsa (Lewat Waktu)",
        className: "bg-slate-100 text-slate-600 border border-slate-200",
      };
    default:
      return {
        label: "Dibatalkan",
        className: "bg-slate-100 text-slate-600 border border-slate-200",
      };
  }
}

export function preventEnterSubmitOnInputs(e: React.KeyboardEvent) {
  if (e.key !== "Enter") return;
  const target = e.target as HTMLElement | null;
  const tag = target?.tagName?.toLowerCase();
  if (tag === "input" || tag === "select") {
    e.preventDefault();
  }
}
