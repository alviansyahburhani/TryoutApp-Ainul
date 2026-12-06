import { generateQrMatrix } from "@/lib/qr-matrix";
import {
  formatBillingDateOnly,
  formatBillingDateTime,
  formatPlanDurationLabel,
  formatRupiah,
  isLifetimeDate,
  isLifetimeDuration,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import { getWebsiteBaseUrl } from "@/lib/member-id-card-pdf";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Menggambar siluet struk tiket modern:
 * sudut atas membulat, cekungan setengah lingkaran kiri-kanan di garis pemisah pertama,
 * dan tepi bawah bergerigi setengah lingkaran (scalloped receipt edge).
 */
function traceReceiptCardPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  topRadius: number,
  notchY: number,
  notchR: number,
) {
  const bottomY = y + h;
  const scallopCount = 8;
  const stepW = w / scallopCount;
  const scR = 24;

  ctx.beginPath();
  ctx.moveTo(x + topRadius, y);
  ctx.lineTo(x + w - topRadius, y);
  ctx.arcTo(x + w, y, x + w, y + topRadius, topRadius);

  // Sisi kanan + cekungan tiket kanan
  ctx.lineTo(x + w, notchY - notchR);
  ctx.arc(x + w, notchY, notchR, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x + w, bottomY);

  // Tepi bawah bergerigi (dari kanan ke kiri)
  for (let i = scallopCount - 1; i >= 0; i -= 1) {
    const cx = x + i * stepW + stepW / 2;
    ctx.lineTo(cx + scR, bottomY);
    ctx.arc(cx, bottomY, scR, 0, Math.PI, true);
  }
  ctx.lineTo(x, bottomY);

  // Sisi kiri + cekungan tiket kiri
  ctx.lineTo(x, notchY + notchR);
  ctx.arc(x, notchY, notchR, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(x, y + topRadius);
  ctx.arcTo(x, y, x + topRadius, y, topRadius);
  ctx.closePath();
}

function trimCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  let clean = (text || "-").trim();
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  while (clean.length > 3 && ctx.measureText(clean + "…").width > maxWidth) {
    clean = clean.slice(0, -1).trim();
  }
  return clean + "…";
}

function drawReceiptQrBox(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  size: number,
) {
  const matrix = generateQrMatrix(url);
  const count = matrix.length;
  const quiet = 3;
  const total = count + quiet * 2;
  const cell = size / total;

  drawRoundedRect(ctx, x, y, size, size, 24);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "rgba(12, 79, 130, 0.35)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#072c4d";
  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
      if (matrix[r][c]) {
        ctx.fillRect(
          Math.floor(x + (c + quiet) * cell),
          Math.floor(y + (r + quiet) * cell),
          Math.ceil(cell),
          Math.ceil(cell),
        );
      }
    }
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binStr = window.atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i += 1) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

/**
 * Mencetak Struk Invoice Resmi (`LUNAS`) beresolusi tinggi dengan proporsi vertikal modern,
 * tepi & garis aksen biru `#0c4f82`, QR Code, dan tepi bawah bergerigi ke format `.pdf`.
 */
export function downloadOfficialInvoicePdf(order: AdminOrderItem) {
  const hasNote = Boolean(order.userNote?.trim());
  const W = 940;
  const H = hasNote ? 1560 : 1480;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D tidak tersedia.");

  // Background abu-abu lembut ala desain struk modern
  ctx.fillStyle = "#eef2f6";
  ctx.fillRect(0, 0, W, H);

  const cardX = 80;
  const cardY = 64;
  const cardW = W - cardX * 2; // 780
  const cardH = H - cardY * 2;
  const notchY = 390;
  const notchR = 24;

  // Bayangan lembut + Badan Putih Struk
  ctx.save();
  ctx.shadowColor = "rgba(7, 44, 77, 0.12)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  traceReceiptCardPath(ctx, cardX, cardY, cardW, cardH, 38, notchY, notchR);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  // Garis tepi biru halus mengelilingi seluruh kontur struk (termasuk cekungan & gerigi)
  traceReceiptCardPath(ctx, cardX, cardY, cardW, cardH, 38, notchY, notchR);
  ctx.strokeStyle = "rgba(12, 79, 130, 0.32)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // ==================== 1. PUNCAK STRUK ====================
  const centerX = W / 2;

  // Lencana Sukses Bulat di Puncak
  drawRoundedRect(ctx, centerX - 52, cardY + 62, 104, 104, 28);
  ctx.fillStyle = "#f0f9ff";
  ctx.fill();
  ctx.strokeStyle = "rgba(12, 79, 130, 0.28)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Ikon Lingkaran Centang Hijau
  ctx.beginPath();
  ctx.arc(centerX, cardY + 114, 26, 0, Math.PI * 2);
  ctx.strokeStyle = "#059669";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(centerX - 11, cardY + 115);
  ctx.lineTo(centerX - 3, cardY + 123);
  ctx.lineTo(centerX + 13, cardY + 105);
  ctx.strokeStyle = "#059669";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 42px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Pembayaran Lunas!", centerX, cardY + 226);

  ctx.fillStyle = "#64748b";
  ctx.font = "500 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    "Paket Pro ABDI Institute Anda telah resmi diaktifkan",
    centerX,
    cardY + 266,
  );
  ctx.textAlign = "left";

  // Garis Putus-Putus Biru #0c4f82 Pertama di Antara Sobekan Kiri-Kanan
  const leftPad = cardX + 56;
  const rightPad = cardX + cardW - 56;
  const innerW = rightPad - leftPad;

  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = "rgba(12, 79, 130, 0.42)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cardX + notchR + 24, notchY);
  ctx.lineTo(cardX + cardW - notchR - 24, notchY);
  ctx.stroke();
  ctx.restore();

  // ==================== 2. GRID 2 KOLOM RINCIAN TRANSAKSI ====================
  let y = notchY + 72;

  // Baris 1: NO. INVOICE (Kiri) & TOTAL NOMINAL (Kanan)
  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 18px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("NO. INVOICE", leftPad, y);
  ctx.textAlign = "right";
  ctx.fillText("TOTAL NOMINAL", rightPad, y);
  ctx.textAlign = "left";

  y += 38;
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 25px ui-monospace, SFMono-Regular, Consolas, monospace";
  ctx.fillText(`#${order.invoiceNo}`, leftPad, y);

  // Badge kecil LUNAS + Nominal
  const amountText = formatRupiah(order.totalAmount);
  ctx.font = "900 28px system-ui, -apple-system, Segoe UI, sans-serif";
  const amountW = ctx.measureText(amountText).width;

  drawRoundedRect(ctx, rightPad - amountW - 118, y - 27, 98, 34, 17);
  ctx.fillStyle = "#dcfce7";
  ctx.fill();
  ctx.fillStyle = "#166534";
  ctx.font = "900 16px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("LUNAS", rightPad - amountW - 69, y - 4);

  ctx.textAlign = "right";
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 28px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(amountText, rightPad, y);
  ctx.textAlign = "left";

  // Baris 2: TANGGAL & WAKTU (Kiri) & METODE BAYAR (Kanan)
  y += 70;
  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 18px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("TANGGAL & WAKTU", leftPad, y);
  ctx.textAlign = "right";
  ctx.fillText("METODE BAYAR", rightPad, y);
  ctx.textAlign = "left";

  y += 36;
  ctx.fillStyle = "#1e293b";
  ctx.font = "700 23px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    formatBillingDateTime(order.verifiedAtIso || order.createdAtIso),
    leftPad,
    y,
  );
  ctx.textAlign = "right";
  ctx.fillText(
    trimCanvasText(ctx, order.paymentMethodName || "Aktivasi Admin", 300),
    rightPad,
    y,
  );
  ctx.textAlign = "left";

  // Baris 3: PAKET LANGGANAN (Kiri) & MASA AKTIF (Kanan)
  y += 70;
  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 18px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("PAKET LANGGANAN", leftPad, y);
  ctx.textAlign = "right";
  ctx.fillText("MASA AKTIF", rightPad, y);
  ctx.textAlign = "left";

  y += 36;
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 23px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    trimCanvasText(
      ctx,
      `${order.planName} (${formatPlanDurationLabel(order.planDurationDays)})`,
      330,
    ),
    leftPad,
    y,
  );

  const startLabel = formatBillingDateOnly(
    order.subscriptionStartsAtIso || order.verifiedAtIso || order.createdAtIso,
  );
  const endLabel = formatBillingDateOnly(order.subscriptionEndsAtIso);
  const periodDisplay =
    isLifetimeDuration(order.planDurationDays) ||
    isLifetimeDate(order.subscriptionEndsAtIso)
      ? "Lifetime Access"
      : order.subscriptionEndsAtIso
        ? `${startLabel} – ${endLabel}`
        : startLabel;
  ctx.textAlign = "right";
  ctx.fillStyle = "#1e293b";
  ctx.font = "700 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    periodDisplay,
    rightPad,
    y,
  );
  ctx.textAlign = "left";

  // ==================== 3. KOTAK PILL IDENTITAS PESERTA ====================
  y += 48;
  const pillH = 148;
  drawRoundedRect(ctx, leftPad, y, innerW, pillH, 28);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "rgba(12, 79, 130, 0.32)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Lingkaran ABDI di kiri pill
  const avatarCx = leftPad + 58;
  const avatarCy = y + pillH / 2;
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, 34, 0, Math.PI * 2);
  ctx.fillStyle = "#072c4d";
  ctx.fill();

  ctx.fillStyle = "#F3D77D";
  ctx.font = "900 18px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ABDI", avatarCx, avatarCy + 1);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const infoX = leftPad + 114;
  const maxInfoW = innerW - 140;

  ctx.fillStyle = "#0f172a";
  ctx.font = "800 25px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(trimCanvasText(ctx, order.userName, maxInfoW), infoX, y + 52);

  ctx.fillStyle = "#64748b";
  ctx.font = "600 21px system-ui, -apple-system, Segoe UI, sans-serif";
  const contactText = order.userWhatsapp
    ? `${order.userEmail} • +${order.userWhatsapp}`
    : order.userEmail;
  ctx.fillText(trimCanvasText(ctx, contactText, maxInfoW), infoX, y + 88);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 19px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    `Verifikasi: ${trimCanvasText(ctx, order.verifiedByName || "Administrator", maxInfoW - 120)}`,
    infoX,
    y + 120,
  );

  y += pillH;

  if (hasNote && order.userNote) {
    y += 24;
    drawRoundedRect(ctx, leftPad, y, innerW, 60, 16);
    ctx.fillStyle = "#f8fafc";
    ctx.fill();
    ctx.strokeStyle = "rgba(12, 79, 130, 0.24)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = "#475569";
    ctx.font = "600 20px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(
      trimCanvasText(ctx, `Catatan: ${order.userNote}`, innerW - 44),
      leftPad + 22,
      y + 38,
    );
    y += 60;
  }

  // ==================== 4. GARIS PUTUS-PUTUS KEDUA & QR CODE ====================
  const secondDividerY = y + 48;
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = "rgba(12, 79, 130, 0.42)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(leftPad, secondDividerY);
  ctx.lineTo(rightPad, secondDividerY);
  ctx.stroke();
  ctx.restore();

  const websiteUrl = getWebsiteBaseUrl();
  const qrSize = 210;
  const qrX = centerX - qrSize / 2;
  const qrY = secondDividerY + 42;
  drawReceiptQrBox(ctx, websiteUrl, qrX, qrY, qrSize);

  ctx.textAlign = "center";
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 21px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    "Dokumen Elektronik Sah • ABDI INSTITUTE",
    centerX,
    qrY + qrSize + 44,
  );
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 18px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(websiteUrl, centerX, qrY + qrSize + 76);
  ctx.textAlign = "left";

  // Konversi ke PDF 1.4 Proporsi Struk Vertikal Ramping
  const pdfPageW = 360;
  const pdfPageH = Math.round((H / W) * pdfPageW);
  const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.95);
  const jpegBytes = base64ToUint8Array(jpegDataUrl.split(",")[1] ?? "");

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let currentOffset = 0;

  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    currentOffset += b.byteLength;
  };
  const pushAscii = (s: string) => pushBytes(encoder.encode(s));

  pushAscii("%PDF-1.4\n");
  pushBytes(new Uint8Array([0x25, 0xff, 0xff, 0xff, 0xff, 0x0a]));

  offsets[1] = currentOffset;
  pushAscii("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  offsets[2] = currentOffset;
  pushAscii("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  offsets[3] = currentOffset;
  pushAscii(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfPageW} ${pdfPageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
  );

  offsets[4] = currentOffset;
  pushAscii(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.byteLength} >>\nstream\n`,
  );
  pushBytes(jpegBytes);
  pushAscii("\nendstream\nendobj\n");

  const contentStream = encoder.encode(
    `q\n${pdfPageW} 0 0 ${pdfPageH} 0 0 cm\n/Im0 Do\nQ\n`,
  );
  offsets[5] = currentOffset;
  pushAscii(`5 0 obj\n<< /Length ${contentStream.byteLength} >>\nstream\n`);
  pushBytes(contentStream);
  pushAscii("\nendstream\nendobj\n");

  const xrefStart = currentOffset;
  pushAscii("xref\n0 6\n0000000000 65535 f \n");
  for (let i = 1; i <= 5; i += 1) {
    pushAscii(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushAscii(
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`,
  );

  const pdfBytes = new Uint8Array(currentOffset);
  let cursor = 0;
  for (const chunk of chunks) {
    pdfBytes.set(chunk, cursor);
    cursor += chunk.byteLength;
  }

  const blob = new Blob([pdfBytes.buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `invoice-${order.invoiceNo.toLowerCase()}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
