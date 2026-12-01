import { generateQrMatrix } from "@/lib/qr-matrix";
import {
  formatBillingDateOnly,
  formatBillingDateTime,
  formatRupiah,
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

function drawQrBox(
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

  drawRoundedRect(ctx, x, y, size, size, 18);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#04182b";
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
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
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

/**
 * Mencetak Invoice Resmi (`LUNAS`) beresolusi tinggi ke format `.pdf` dan langsung men-downloadnya.
 */
export function downloadOfficialInvoicePdf(order: AdminOrderItem) {
  const W = 1240;
  const H = 1620;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D tidak tersedia.");

  // Background kertas bersih
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, W, H);

  // Kotak lembar Invoice utama
  const M = 56;
  const sheetW = W - M * 2;
  const sheetH = H - M * 2;
  drawRoundedRect(ctx, M, M, sheetW, sheetH, 36);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#dbeafe";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Header Banner Ocean Blue
  const headerH = 260;
  ctx.save();
  drawRoundedRect(ctx, M, M, sheetW, headerH, 36);
  ctx.clip();
  const hGrad = ctx.createLinearGradient(M, M, M + sheetW, M + headerH);
  hGrad.addColorStop(0, "#0c4f82");
  hGrad.addColorStop(0.6, "#072c4d");
  hGrad.addColorStop(1, "#04182b");
  ctx.fillStyle = hGrad;
  ctx.fillRect(M, M, sheetW, headerH);
  ctx.restore();

  // Meratakan sudut bawah header agar lurus menyambung ke isi putih
  ctx.fillStyle = "#072c4d";
  ctx.fillRect(M, M + headerH - 36, sheetW, 36);

  // Brand Kiri Header
  ctx.fillStyle = "#f04e18";
  drawRoundedRect(ctx, M + 60, M + 58, 68, 68, 18);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 30px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TA", M + 94, M + 93);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("TRYOUT APP", M + 148, M + 92);
  ctx.fillStyle = "rgba(186, 230, 253, 0.9)";
  ctx.font = "600 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Bukti Pembayaran & Aktivasi Paket Resmi", M + 148, M + 126);

  // Judul INVOICE & Badge LUNAS di Kanan Header
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("INVOICE RESMI", M + sheetW - 60, M + 96);
  ctx.fillStyle = "#bae6fd";
  ctx.font = "700 24px ui-monospace, SFMono-Regular, Consolas, monospace";
  ctx.fillText(`#${order.invoiceNo}`, M + sheetW - 60, M + 136);
  ctx.textAlign = "left";

  // Baris Info Status & Tanggal Verifikasi
  const contentX = M + 60;
  const contentRightX = M + sheetW - 60;
  const innerW = sheetW - 120;
  let y = M + headerH + 68;

  // Badge LUNAS / PAID
  drawRoundedRect(ctx, contentX, y - 34, 230, 50, 25);
  ctx.fillStyle = order.status === "PAID" ? "#dcfce7" : "#fef3c7";
  ctx.fill();
  ctx.fillStyle = order.status === "PAID" ? "#14532d" : "#78350f";
  ctx.font = "800 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    order.status === "PAID" ? "✓ LUNAS (PAID)" : order.status,
    contentX + 115,
    y - 1,
  );
  ctx.textAlign = "left";

  ctx.fillStyle = "#64748b";
  ctx.font = "600 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(
    `Tanggal Terbit: ${formatBillingDateTime(order.verifiedAtIso || order.createdAtIso)}`,
    contentRightX,
    y - 2,
  );
  ctx.textAlign = "left";

  // 2 Kotak Informasi: Diterbitkan Untuk (Kiri) & Detail Pembayaran (Kanan)
  y += 56;
  const colW = (innerW - 32) / 2;
  const boxH = 220;

  drawRoundedRect(ctx, contentX, y, colW, boxH, 22);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawRoundedRect(ctx, contentX + colW + 32, y, colW, boxH, 22);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.stroke();

  // Isi Kotak Kiri (Peserta)
  ctx.fillStyle = "#64748b";
  ctx.font = "800 19px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("DITERBITKAN UNTUK PESERTA", contentX + 28, y + 42);

  ctx.fillStyle = "#0f172a";
  ctx.font = "800 28px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    trimCanvasText(ctx, order.userName, colW - 56),
    contentX + 28,
    y + 88,
  );

  ctx.fillStyle = "#475569";
  ctx.font = "600 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    trimCanvasText(ctx, order.userEmail, colW - 56),
    contentX + 28,
    y + 126,
  );
  ctx.fillText(
    order.userWhatsapp ? `WhatsApp: +${order.userWhatsapp}` : "WhatsApp: -",
    contentX + 28,
    y + 162,
  );
  if (order.userInstitution) {
    ctx.fillStyle = "#64748b";
    ctx.font = "600 20px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(
      trimCanvasText(ctx, order.userInstitution, colW - 56),
      contentX + 28,
      y + 196,
    );
  }

  // Isi Kotak Kanan (Metode & Verifikator)
  const rightBoxX = contentX + colW + 32;
  ctx.fillStyle = "#64748b";
  ctx.font = "800 19px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("INFORMASI VERIFIKASI", rightBoxX + 28, y + 42);

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 23px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    `Metode: ${order.paymentMethodName || "Aktivasi Langsung Admin"}`,
    rightBoxX + 28,
    y + 88,
  );
  ctx.fillStyle = "#475569";
  ctx.font = "600 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    `Diverifikasi oleh: ${trimCanvasText(ctx, order.verifiedByName || "Administrator", colW - 210)}`,
    rightBoxX + 28,
    y + 128,
  );
  ctx.fillText(
    `Mulai Aktif: ${formatBillingDateOnly(order.subscriptionStartsAtIso || order.verifiedAtIso)}`,
    rightBoxX + 28,
    y + 166,
  );
  ctx.fillStyle = "#0c4f82";
  ctx.font = "800 22px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    `Berlaku s/d: ${formatBillingDateOnly(order.subscriptionEndsAtIso)}`,
    rightBoxX + 28,
    y + 200,
  );

  // Tabel Rincian Item Paket
  y += boxH + 52;
  drawRoundedRect(ctx, contentX, y, innerW, 66, 16);
  ctx.fillStyle = "#072c4d";
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 21px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("DESKRIPSI PAKET LANGGANAN", contentX + 28, y + 41);
  ctx.fillText("DURASI", contentX + innerW - 390, y + 41);
  ctx.textAlign = "right";
  ctx.fillText("NOMINAL", contentRightX - 28, y + 41);
  ctx.textAlign = "left";

  // Baris Item
  const itemRowY = y + 66;
  drawRoundedRect(ctx, contentX, itemRowY, innerW, 130, 16);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.font = "800 27px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    trimCanvasText(ctx, order.planName, innerW - 460),
    contentX + 28,
    itemRowY + 54,
  );
  ctx.fillStyle = "#64748b";
  ctx.font = "500 21px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    trimCanvasText(
      ctx,
      order.userNote
        ? `Catatan: ${order.userNote}`
        : "Akses penuh seluruh bab modul PDF, simulasi CAT, & ID Card Member Pro",
      innerW - 460,
    ),
    contentX + 28,
    itemRowY + 92,
  );

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 24px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    `${order.planDurationDays} Hari`,
    contentX + innerW - 390,
    itemRowY + 68,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#072c4d";
  ctx.font = "900 28px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    formatRupiah(order.totalAmount),
    contentRightX - 28,
    itemRowY + 68,
  );
  ctx.textAlign = "left";

  // Kotak Total Pembayaran
  const totalBoxY = itemRowY + 158;
  const totalBoxW = 470;
  const totalBoxX = contentRightX - totalBoxW;
  drawRoundedRect(ctx, totalBoxX, totalBoxY, totalBoxW, 96, 20);
  ctx.fillStyle = "#f0f9ff";
  ctx.fill();
  ctx.strokeStyle = "#bae6fd";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#072c4d";
  ctx.font = "800 23px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("TOTAL PEMBAYARAN", totalBoxX + 28, totalBoxY + 56);
  ctx.textAlign = "right";
  ctx.fillStyle = "#f04e18";
  ctx.font = "900 32px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    formatRupiah(order.totalAmount),
    contentRightX - 28,
    totalBoxY + 58,
  );
  ctx.textAlign = "left";

  // Footer Bawah: QR Code Website + Catatan Sah Elektronik
  const footerY = M + sheetH - 250;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, footerY - 28);
  ctx.lineTo(contentRightX, footerY - 28);
  ctx.stroke();

  const websiteUrl = getWebsiteBaseUrl();
  drawQrBox(ctx, websiteUrl, contentX, footerY, 176);

  ctx.fillStyle = "#0f172a";
  ctx.font = "800 23px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Dokumen Bukti Lunas Elektronik Sah", contentX + 206, footerY + 52);

  ctx.fillStyle = "#64748b";
  ctx.font = "500 21px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(
    "Invoice ini diterbitkan otomatis oleh sistem Tryout App setelah pembayaran",
    contentX + 206,
    footerY + 92,
  );
  ctx.fillText(
    "diverifikasi oleh Administrator dan berlaku tanpa tanda tangan basah.",
    contentX + 206,
    footerY + 124,
  );
  ctx.fillStyle = "#0c4f82";
  ctx.font = "700 20px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(websiteUrl, contentX + 206, footerY + 160);

  // Konversi ke PDF 1.4 Halaman A4-Portrait Proporsional
  const pdfPageW = 420;
  const pdfPageH = 549;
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
  for (let i = 1; i <= 5; i++) {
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
