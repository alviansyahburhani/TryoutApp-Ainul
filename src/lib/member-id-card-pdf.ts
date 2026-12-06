import { isLifetimeDate } from "@/components/billing/billing-types";
import { generateQrMatrix } from "@/lib/qr-matrix";

export type MemberIdCardPayload = {
  id: string;
  name: string;
  email: string;
  institution?: string | null;
  domicile?: string | null;
  planName: string | null;
  subscriptionStartsAt: string | null;
  subscriptionEndsAt: string | null;
  websiteUrl?: string;
};

export function getWebsiteBaseUrl(): string {
  if (
    typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_APP_URL?.trim()
  ) {
    return process.env.NEXT_PUBLIC_APP_URL.trim();
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "https://abdi-institute.id";
}

export function getMemberCode(userId: string): string {
  const clean = userId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const tail = clean.slice(-6).padStart(6, "0");
  return `PRO-${tail}`;
}

export function getMemberInitials(name: string, email: string): string {
  const clean = (name || email || "P").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function formatCardDateId(iso: string | null): string {
  if (!iso) return "-";
  if (isLifetimeDate(iso)) return "Lifetime Access";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawVerifiedStarBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
) {
  const points = 16;
  const innerR = outerR * 0.82;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = "#1d9bf0";
  ctx.fill();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = outerR * 0.24;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - outerR * 0.36, cy + outerR * 0.02);
  ctx.lineTo(cx - outerR * 0.08, cy + outerR * 0.3);
  ctx.lineTo(cx + outerR * 0.4, cy - outerR * 0.26);
  ctx.stroke();
  ctx.restore();
}

function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  let clean = text.trim() || "-";
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  while (clean.length > 3 && ctx.measureText(clean + "…").width > maxWidth) {
    clean = clean.slice(0, -1).trim();
  }
  return clean + "…";
}

function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  matrix: boolean[][],
  boxX: number,
  boxY: number,
  boxSize: number,
) {
  const count = matrix.length;
  const quietModules = 3;
  const totalModules = count + quietModules * 2;
  const cell = boxSize / totalModules;

  // Kotak latar putih bersih dengan border halus untuk kontras kamera maksimal
  drawRoundedRectPath(ctx, boxX, boxY, boxSize, boxSize, 24);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#04182b";
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (matrix[r][c]) {
        const px = Math.floor(boxX + (c + quietModules) * cell);
        const py = Math.floor(boxY + (r + quietModules) * cell);
        const pw = Math.ceil(cell);
        const ph = Math.ceil(cell);
        ctx.fillRect(px, py, pw, ph);
      }
    }
  }
}

/**
 * Menggambar desain ID Card Member Pro resolusi tinggi (990 x 1350 px) ke <canvas>
 * dengan Format Terstruktur + QR Code Link Website langsung.
 */
function renderIdCardToCanvas(data: MemberIdCardPayload): HTMLCanvasElement {
  const W = 990;
  const H = 1350;
  const PAD = 26;
  const CARD_X = PAD;
  const CARD_Y = PAD;
  const CARD_W = W - PAD * 2;
  const CARD_H = H - PAD * 2;
  const HEADER_H = 440;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung Canvas 2D.");
  }

  // Bingkai luar gelap
  ctx.fillStyle = "#04182b";
  ctx.fillRect(0, 0, W, H);

  // Clip area kartu utama dengan sudut membulat besar
  ctx.save();
  drawRoundedRectPath(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, 66);
  ctx.clip();

  // 1. Latar Bawah Kartu (Putih Kebiruan Lembut)
  const bodyGrad = ctx.createLinearGradient(
    0,
    CARD_Y + HEADER_H,
    0,
    CARD_Y + CARD_H,
  );
  bodyGrad.addColorStop(0, "#f2f8ff");
  bodyGrad.addColorStop(1, "#ffffff");
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(CARD_X, CARD_Y, CARD_W, CARD_H);

  // 2. Latar Header Atas (Ocean Blue + Motif Kotak Geometris)
  const headerGrad = ctx.createLinearGradient(
    CARD_X,
    CARD_Y,
    CARD_X + CARD_W,
    CARD_Y + HEADER_H,
  );
  headerGrad.addColorStop(0, "#0e5b96");
  headerGrad.addColorStop(0.55, "#072c4d");
  headerGrad.addColorStop(1, "#04182b");
  ctx.fillStyle = headerGrad;
  ctx.fillRect(CARD_X, CARD_Y, CARD_W, HEADER_H);

  // Motif kotak-kotak geometris (checkerboard)
  const tileSize = 156;
  const cols = Math.ceil(CARD_W / tileSize);
  const rows = Math.ceil(HEADER_H / tileSize);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2 === 0) {
        ctx.fillStyle =
          r === 0 ? "rgba(56, 189, 248, 0.14)" : "rgba(255, 255, 255, 0.06)";
        ctx.fillRect(
          CARD_X + c * tileSize,
          CARD_Y + r * tileSize,
          tileSize,
          tileSize,
        );
      }
    }
  }

  // Label kecil identitas platform di bagian atas header
  ctx.fillStyle = "#F3D77D";
  ctx.font = "800 24px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("ABDI INSTITUTE", CARD_X + 66, CARD_Y + 74);

  ctx.fillStyle = "rgba(186, 230, 253, 0.85)";
  ctx.font = "700 20px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("OFFICIAL PRO ID CARD", CARD_X + CARD_W - 66, CARD_Y + 72);
  ctx.textAlign = "left";

  // 3 Lingkaran Ikon Kecil di Kanan Bawah Header
  const miniIconY = CARD_Y + HEADER_H - 60;
  const miniIconCentersX = [
    CARD_X + CARD_W - 224,
    CARD_X + CARD_W - 148,
    CARD_X + CARD_W - 72,
  ];

  miniIconCentersX.forEach((icx, idx) => {
    ctx.beginPath();
    ctx.arc(icx, miniIconY, 28, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.fill();

    ctx.strokeStyle = "#0c4f82";
    ctx.fillStyle = "#0c4f82";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (idx === 0) {
      ctx.strokeRect(icx - 10, miniIconY - 11, 20, 22);
      ctx.beginPath();
      ctx.moveTo(icx - 4, miniIconY - 4);
      ctx.lineTo(icx + 5, miniIconY - 4);
      ctx.moveTo(icx - 4, miniIconY + 3);
      ctx.lineTo(icx + 5, miniIconY + 3);
      ctx.stroke();
    } else if (idx === 1) {
      ctx.beginPath();
      ctx.moveTo(icx - 9, miniIconY + 1);
      ctx.lineTo(icx - 2, miniIconY + 8);
      ctx.lineTo(icx + 10, miniIconY - 7);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#B88928";
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const rad = p % 2 === 0 ? 12 : 5.5;
        const ang = -Math.PI / 2 + (p * Math.PI) / 5;
        const sx = icx + Math.cos(ang) * rad;
        const sy = miniIconY + Math.sin(ang) * rad;
        if (p === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    }
  });

  // 3. Lingkaran Berbingkai Putih Tebal dengan Inisial Peserta
  const avatarCx = CARD_X + 174;
  const avatarCy = CARD_Y + HEADER_H;
  const outerRingR = 110;
  const innerCircleR = 92;

  ctx.save();
  ctx.shadowColor = "rgba(4, 24, 43, 0.16)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, outerRingR, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  const initialsGrad = ctx.createLinearGradient(
    avatarCx - innerCircleR,
    avatarCy - innerCircleR,
    avatarCx + innerCircleR,
    avatarCy + innerCircleR,
  );
  initialsGrad.addColorStop(0, "#1166a8");
  initialsGrad.addColorStop(1, "#072c4d");
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, innerCircleR, 0, Math.PI * 2);
  ctx.fillStyle = initialsGrad;
  ctx.fill();

  const initials = getMemberInitials(data.name, data.email);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 80px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(initials, avatarCx, avatarCy + 4);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // 4. Pill Badge Kanan ("MEMBER PRO") sejajar dengan Nama
  const pillW = 284;
  const pillH = 78;
  const pillX = CARD_X + CARD_W - 66 - pillW;
  const pillY = CARD_Y + HEADER_H + 138;

  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = "#072c4d";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(pillX + 46, pillY + pillH / 2, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#F3D77D";
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 26px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MEMBER PRO", pillX + pillW / 2 + 14, pillY + pillH / 2 + 1);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // 5. Nama Lengkap Peserta + Centang Biru Verified + Kode Member di Kiri
  const contentLeftX = CARD_X + 66;
  const maxNameW = pillX - contentLeftX - 72;
  ctx.fillStyle = "#04182b";
  ctx.font = "800 46px system-ui, -apple-system, Segoe UI, sans-serif";

  const displayName = truncateTextToWidth(
    ctx,
    data.name || "Peserta Pro",
    maxNameW,
  );
  const nameY = CARD_Y + HEADER_H + 174;
  ctx.fillText(displayName, contentLeftX, nameY);

  const measuredNameW = ctx.measureText(displayName).width;
  drawVerifiedStarBadge(ctx, contentLeftX + measuredNameW + 30, nameY - 15, 20);

  const memberCode = getMemberCode(data.id);
  ctx.fillStyle = "#64748b";
  ctx.font = "600 25px system-ui, -apple-system, Segoe UI, sans-serif";
  const subHandle = truncateTextToWidth(
    ctx,
    `@${memberCode} • ${data.email}`,
    pillX - contentLeftX - 20,
  );
  ctx.fillText(subHandle, contentLeftX, nameY + 44);

  // 6. FORMAT DATA TERSTRUKTUR (Kiri) + QR CODE LINK WEBSITE (Kanan)
  const sectionTopY = nameY + 92;
  const sectionH = 310;
  const qrBoxSize = 238;
  const qrBoxX = CARD_X + CARD_W - 66 - qrBoxSize;
  const qrBoxY = sectionTopY + 8;

  // Kotak Format Data Terstruktur di Sebelah Kiri
  const infoCardW = qrBoxX - contentLeftX - 28;
  drawRoundedRectPath(ctx, contentLeftX, sectionTopY, infoCardW, sectionH, 28);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#dbeafe";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const structuredRows: { label: string; value: string; accent?: boolean }[] = [
    {
      label: "ID MEMBER",
      value: `#${memberCode}`,
    },
    {
      label: "PAKET AKTIF",
      value: data.planName?.trim() || "Member Pro",
      accent: true,
    },
    {
      label: "INSTANSI",
      value: data.institution?.trim() || "-",
    },
    {
      label: "DOMISILI",
      value: data.domicile?.trim() || "-",
    },
  ];

  const labelX = contentLeftX + 28;
  const colonX = contentLeftX + 188;
  const valueX = contentLeftX + 208;
  const maxValW = contentLeftX + infoCardW - valueX - 24;

  structuredRows.forEach((row, idx) => {
    const rowY = sectionTopY + 62 + idx * 66;

    if (idx > 0) {
      ctx.strokeStyle = "#f1f5f9";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(labelX, rowY - 38);
      ctx.lineTo(contentLeftX + infoCardW - 24, rowY - 38);
      ctx.stroke();
    }

    ctx.fillStyle = "#64748b";
    ctx.font = "700 21px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(row.label, labelX, rowY);
    ctx.fillText(":", colonX, rowY);

    ctx.fillStyle = row.accent ? "#0c4f82" : "#0f172a";
    ctx.font = "800 24px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(
      truncateTextToWidth(ctx, row.value, maxValW),
      valueX,
      rowY,
    );
  });

  // QR Code Website di Sebelah Kanan
  const targetUrl = data.websiteUrl || getWebsiteBaseUrl();
  const qrMatrix = generateQrMatrix(targetUrl);
  drawQrOnCanvas(ctx, qrMatrix, qrBoxX, qrBoxY, qrBoxSize);

  ctx.fillStyle = "#072c4d";
  ctx.font = "800 20px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "SCAN WEBSITE",
    qrBoxX + qrBoxSize / 2,
    qrBoxY + qrBoxSize + 36,
  );
  ctx.textAlign = "left";

  // 7. Garis Pemisah Halus & 2 Kolom Masa Berlaku di Bagian Paling Bawah
  const footerDividerY = CARD_Y + CARD_H - 155;
  ctx.strokeStyle = "#dbeafe";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(contentLeftX, footerDividerY);
  ctx.lineTo(CARD_X + CARD_W - 66, footerDividerY);
  ctx.stroke();

  const statBaselineY = CARD_Y + CARD_H - 80;
  const startLabel = formatCardDateId(data.subscriptionStartsAt);
  const endLabel = formatCardDateId(data.subscriptionEndsAt);

  // Kolom Kiri: Mulai Aktif
  ctx.fillStyle = "#072c4d";
  ctx.font = "800 31px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(startLabel, contentLeftX, statBaselineY);
  const startW = ctx.measureText(startLabel).width;
  ctx.fillStyle = "#64748b";
  ctx.font = "600 25px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Mulai Aktif", contentLeftX + startW + 12, statBaselineY);

  // Kolom Kanan: Berlaku s/d
  const rightColX = CARD_X + Math.floor(CARD_W * 0.53);
  ctx.fillStyle = "#9A701C";
  ctx.font = "800 31px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(endLabel, rightColX, statBaselineY);
  const endW = ctx.measureText(endLabel).width;
  ctx.fillStyle = "#64748b";
  ctx.font = "600 25px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Berlaku s/d", rightColX + endW + 12, statBaselineY);

  ctx.restore();
  return canvas;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binStr = window.atob(base64);
  const len = binStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

/**
 * Membungkus gambar JPEG beresolusi tinggi ke dokumen standar PDF 1.4 halaman tunggal
 * dan langsung men-downloadnya sebagai file `.pdf`.
 */
export function downloadMemberIdCardPdf(data: MemberIdCardPayload) {
  const canvas = renderIdCardToCanvas(data);
  const imgW = canvas.width;
  const imgH = canvas.height;

  const pdfPageW = 330;
  const pdfPageH = 450;

  const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.96);
  const base64Payload = jpegDataUrl.split(",")[1] ?? "";
  const jpegBytes = base64ToUint8Array(base64Payload);

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let currentOffset = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    currentOffset += bytes.byteLength;
  };
  const pushAscii = (str: string) => {
    pushBytes(encoder.encode(str));
  };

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
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.byteLength} >>\nstream\n`,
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
  pushAscii("xref\n0 6\n");
  pushAscii("0000000000 65535 f \n");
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
  const safeName = (data.name || "peserta")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const link = document.createElement("a");
  link.href = url;
  link.download = `id-card-pro-${safeName || "member"}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
