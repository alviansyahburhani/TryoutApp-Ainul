import crypto from "node:crypto";
import net from "node:net";
import tls from "node:tls";

export type MailDeliveryProvider = "resend" | "smtp" | "none";

export interface SendPasswordResetEmailInput {
  to: string;
  name?: string | null;
  resetUrl: string;
}

export class MailDeliveryError extends Error {
  readonly code: "AUTH_FAILED" | "CONNECTION_FAILED" | "PROVIDER_REJECTED" | "NOT_CONFIGURED";

  constructor(
    code: "AUTH_FAILED" | "CONNECTION_FAILED" | "PROVIDER_REJECTED" | "NOT_CONFIGURED",
    message: string,
  ) {
    super(message);
    this.name = "MailDeliveryError";
    this.code = code;
  }
}

export function getConfiguredMailProvider(): MailDeliveryProvider {
  if (process.env.RESEND_API_KEY?.trim()) {
    return "resend";
  }
  if (process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()) {
    return "smtp";
  }
  return "none";
}

export function isEmailConfigured(): boolean {
  return getConfiguredMailProvider() !== "none";
}

export function resolveAppBaseUrl(requestHeaders?: Headers): string {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.APP_URL,
    process.env.AUTH_URL,
    process.env.NEXTAUTH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];

  for (const raw of candidates) {
    const cleaned = raw?.trim().replace(/\/+$/, "");
    if (cleaned && /^https?:\/\//i.test(cleaned)) {
      return cleaned;
    }
  }

  if (requestHeaders) {
    const host = (
      requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host")
    )?.trim();
    if (host) {
      const proto =
        requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
        (host.startsWith("localhost") || host.startsWith("127.0.0.1")
          ? "http"
          : "https");
      return `${proto}://${host}`.replace(/\/+$/, "");
    }
  }

  return "http://localhost:3000";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseFromHeader(rawFrom: string, fallbackEmail: string): {
  envelopeFrom: string;
  mimeFrom: string;
} {
  const trimmed = rawFrom.trim();
  const angleMatch = trimmed.match(/^(.*?)<\s*([^<>\s]+@[^<>\s]+)\s*>$/);
  if (angleMatch) {
    const rawDisplay = angleMatch[1].trim().replace(/^["']|["']$/g, "");
    const email = angleMatch[2].trim();
    if (!rawDisplay) {
      return { envelopeFrom: email, mimeFrom: `<${email}>` };
    }
    const encodedDisplay = `=?UTF-8?B?${Buffer.from(rawDisplay, "utf8").toString("base64")}?=`;
    return {
      envelopeFrom: email,
      mimeFrom: `${encodedDisplay} <${email}>`,
    };
  }

  if (/^[^<>\s]+@[^<>\s]+$/.test(trimmed)) {
    const encodedBrand = `=?UTF-8?B?${Buffer.from("ABDI Institute", "utf8").toString("base64")}?=`;
    return {
      envelopeFrom: trimmed,
      mimeFrom: `${encodedBrand} <${trimmed}>`,
    };
  }

  const encodedBrand = `=?UTF-8?B?${Buffer.from("ABDI Institute", "utf8").toString("base64")}?=`;
  return {
    envelopeFrom: fallbackEmail,
    mimeFrom: `${encodedBrand} <${fallbackEmail}>`,
  };
}

function wrapBase64(text: string): string {
  const b64 = Buffer.from(text, "utf8").toString("base64");
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 76) {
    lines.push(b64.slice(i, i + 76));
  }
  return lines.join("\r\n");
}

function dotStuff(content: string): string {
  return content
    .split("\r\n")
    .map((line) => (line.startsWith(".") ? `.${line}` : line))
    .join("\r\n");
}

interface SmtpResponse {
  code: number;
  message: string;
}

class SmtpLineSession {
  private socket: net.Socket | tls.TLSSocket;
  private buffer = "";
  private currentReplyLines: string[] = [];
  private pendingResolve: ((res: SmtpResponse) => void) | null = null;
  private pendingReject: ((err: Error) => void) | null = null;
  private queuedResponses: SmtpResponse[] = [];
  private closedError: Error | null = null;

  constructor(socket: net.Socket | tls.TLSSocket) {
    this.socket = socket;
    this.attachListeners(socket);
  }

  private attachListeners(socket: net.Socket | tls.TLSSocket) {
    socket.on("data", this.handleData);
    socket.on("error", this.handleError);
    socket.on("close", this.handleClose);
  }

  public detachListeners() {
    this.socket.off("data", this.handleData);
    this.socket.off("error", this.handleError);
    this.socket.off("close", this.handleClose);
  }

  private handleData = (chunk: Buffer | string) => {
    this.buffer += typeof chunk === "string" ? chunk : chunk.toString("utf8");

    let newlineIndex = this.buffer.indexOf("\r\n");
    while (newlineIndex !== -1) {
      const line = this.buffer.slice(0, newlineIndex);
      this.buffer = this.buffer.slice(newlineIndex + 2);
      this.currentReplyLines.push(line);

      // Final line of an RFC 5321 response starts with 3 digits followed by space or EOL
      if (/^\d{3}(?: |$)/.test(line)) {
        const response: SmtpResponse = {
          code: Number(line.slice(0, 3)),
          message: this.currentReplyLines.join("\n"),
        };
        this.currentReplyLines = [];

        if (this.pendingResolve) {
          const resolve = this.pendingResolve;
          this.pendingResolve = null;
          this.pendingReject = null;
          resolve(response);
        } else {
          this.queuedResponses.push(response);
        }
      }

      newlineIndex = this.buffer.indexOf("\r\n");
    }
  };

  private handleError = (err: Error) => {
    this.closedError = err;
    if (this.pendingReject) {
      const reject = this.pendingReject;
      this.pendingResolve = null;
      this.pendingReject = null;
      reject(err);
    }
  };

  private handleClose = () => {
    if (!this.closedError) {
      this.closedError = new Error("Koneksi SMTP ditutup oleh server sebelum selesai.");
    }
    if (this.pendingReject) {
      const reject = this.pendingReject;
      this.pendingResolve = null;
      this.pendingReject = null;
      reject(this.closedError);
    }
  };

  public nextResponse(): Promise<SmtpResponse> {
    const queued = this.queuedResponses.shift();
    if (queued) {
      return Promise.resolve(queued);
    }
    if (this.closedError) {
      return Promise.reject(this.closedError);
    }
    return new Promise<SmtpResponse>((resolve, reject) => {
      this.pendingResolve = resolve;
      this.pendingReject = reject;
    });
  }

  public async sendCommand(
    command: string,
    expectedCodes: number[],
    errorContext: string,
  ): Promise<SmtpResponse> {
    const responsePromise = this.nextResponse();
    this.socket.write(`${command}\r\n`);
    const res = await responsePromise;

    if (!expectedCodes.includes(res.code)) {
      if (res.code === 535 || res.code === 534 || res.code === 530) {
        throw new MailDeliveryError(
          "AUTH_FAILED",
          `Autentikasi SMTP ditolak (${res.code}): periksa kembali SMTP_USER dan 16 digit App Password pada SMTP_PASS.`,
        );
      }
      throw new MailDeliveryError(
        "PROVIDER_REJECTED",
        `Gagal pada tahap ${errorContext} (kode ${res.code}): ${res.message}`,
      );
    }
    return res;
  }

  public destroy() {
    this.detachListeners();
    if (!this.socket.destroyed) {
      this.socket.destroy();
    }
  }
}

async function sendViaSmtp(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT?.trim() || "465");
  const user = process.env.SMTP_USER?.trim() || "";
  const rawPass = process.env.SMTP_PASS?.trim() || "";

  // Google App Passwords ditampilkan 4x4 dengan spasi — bersihkan spasi otomatis untuk Gmail
  const pass = host.toLowerCase().includes("gmail.com")
    ? rawPass.replace(/\s+/g, "")
    : rawPass;

  if (!user || !pass) {
    throw new MailDeliveryError(
      "NOT_CONFIGURED",
      "Kredensial SMTP_USER atau SMTP_PASS belum diatur.",
    );
  }

  const rawFrom = process.env.EMAIL_FROM?.trim() || `ABDI Institute <${user}>`;
  const { envelopeFrom, mimeFrom } = parseFromHeader(rawFrom, user);
  const implicitTls =
    port === 465 || process.env.SMTP_SECURE?.trim().toLowerCase() === "true";

  const timeoutMs = 20_000;
  let activeSession: SmtpLineSession | null = null;

  const deliveryPromise = (async () => {
    let socket: net.Socket | tls.TLSSocket;

    if (implicitTls) {
      socket = await new Promise<tls.TLSSocket>((resolve, reject) => {
        const s = tls.connect(
          { host, port, servername: host },
          () => resolve(s),
        );
        s.once("error", (err) =>
          reject(
            new MailDeliveryError(
              "CONNECTION_FAILED",
              `Tidak dapat terhubung ke ${host}:${port} (${err.message}).`,
            ),
          ),
        );
      });
    } else {
      socket = await new Promise<net.Socket>((resolve, reject) => {
        const s = net.createConnection({ host, port }, () => resolve(s));
        s.once("error", (err) =>
          reject(
            new MailDeliveryError(
              "CONNECTION_FAILED",
              `Tidak dapat terhubung ke ${host}:${port} (${err.message}).`,
            ),
          ),
        );
      });
    }

    activeSession = new SmtpLineSession(socket);

    const greeting = await activeSession.nextResponse();
    if (greeting.code !== 220) {
      throw new MailDeliveryError(
        "CONNECTION_FAILED",
        `Server SMTP menolak koneksi awal (${greeting.code}): ${greeting.message}`,
      );
    }

    const ehlo = await activeSession.sendCommand(
      "EHLO abdi-institute.local",
      [250],
      "EHLO",
    );

    // Upgrade ke TLS jika menggunakan port 587 / STARTTLS
    if (!implicitTls && (port === 587 || /STARTTLS/i.test(ehlo.message))) {
      await activeSession.sendCommand("STARTTLS", [220], "STARTTLS");
      activeSession.detachListeners();

      const upgradedSocket = await new Promise<tls.TLSSocket>((resolve, reject) => {
        const tlsSocket = tls.connect(
          { socket: socket as net.Socket, servername: host },
          () => resolve(tlsSocket),
        );
        tlsSocket.once("error", (err) =>
          reject(
            new MailDeliveryError(
              "CONNECTION_FAILED",
              `Gagal mengaktifkan STARTTLS ke ${host}:${port} (${err.message}).`,
            ),
          ),
        );
      });

      activeSession = new SmtpLineSession(upgradedSocket);
      await activeSession.sendCommand(
        "EHLO abdi-institute.local",
        [250],
        "EHLO setelah STARTTLS",
      );
    }

    // AUTH LOGIN
    await activeSession.sendCommand("AUTH LOGIN", [334], "AUTH LOGIN");
    await activeSession.sendCommand(
      Buffer.from(user, "utf8").toString("base64"),
      [334],
      "SMTP_USER",
    );
    await activeSession.sendCommand(
      Buffer.from(pass, "utf8").toString("base64"),
      [235],
      "SMTP_PASS",
    );

    // Envelope & Payload MIME
    await activeSession.sendCommand(
      `MAIL FROM:<${envelopeFrom}>`,
      [250],
      "MAIL FROM",
    );
    await activeSession.sendCommand(
      `RCPT TO:<${params.to}>`,
      [250, 251],
      "RCPT TO",
    );
    await activeSession.sendCommand("DATA", [354], "DATA");

    const boundary = `abdi_${crypto.randomBytes(12).toString("hex")}`;
    const senderDomain = envelopeFrom.split("@")[1] || "abdi-institute.local";
    const encodedSubject = `=?UTF-8?B?${Buffer.from(params.subject, "utf8").toString("base64")}?=`;

    const mimeMessage = [
      `From: ${mimeFrom}`,
      `To: <${params.to}>`,
      `Subject: ${encodedSubject}`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${crypto.randomUUID()}@${senderDomain}>`,
      "MIME-Version: 1.0",
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      "",
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      "Content-Transfer-Encoding: base64",
      "",
      wrapBase64(params.text),
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      "Content-Transfer-Encoding: base64",
      "",
      wrapBase64(params.html),
      `--${boundary}--`,
      "",
    ].join("\r\n");

    await activeSession.sendCommand(
      `${dotStuff(mimeMessage)}\r\n.`,
      [250],
      "pengiriman isi email",
    );

    try {
      await activeSession.sendCommand("QUIT", [221, 250], "QUIT");
    } catch {
      // Abaikan jika server langsung menutup socket saat QUIT
    }
  })();

  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(
        new MailDeliveryError(
          "CONNECTION_FAILED",
          `Waktu koneksi ke ${host}:${port} habis (lebih dari 20 detik). Pastikan koneksi internet aktif dan port ${port} tidak diblokir jaringan.`,
        ),
      );
    }, timeoutMs);
  });

  try {
    await Promise.race([deliveryPromise, timeoutPromise]);
  } finally {
    if (timeoutHandle) clearTimeout(timeoutHandle);
    if (activeSession) {
      (activeSession as SmtpLineSession).destroy();
    }
  }
}

async function sendViaResend(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new MailDeliveryError(
      "NOT_CONFIGURED",
      "RESEND_API_KEY belum diatur.",
    );
  }

  const from =
    process.env.EMAIL_FROM?.trim() ||
    "ABDI Institute <onboarding@resend.dev>";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      text: params.text,
      html: params.html,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new MailDeliveryError(
      "PROVIDER_REJECTED",
      `Resend API menolak pengiriman (${res.status}): ${errBody}`,
    );
  }
}

function buildPasswordResetEmailTemplate(input: {
  recipientName: string;
  resetUrl: string;
}): { subject: string; text: string; html: string } {
  const safeName = escapeHtml(input.recipientName);
  const safeUrl = escapeHtml(input.resetUrl);
  const year = new Date().getFullYear();

  const subject = "Atur Ulang Password Akun Anda — ABDI Institute";

  const text = [
    `Halo ${input.recipientName},`,
    "",
    "Kami menerima permintaan untuk mengatur ulang password akun ABDI Institute Anda.",
    "Silakan buka tautan berikut untuk membuat password baru (berlaku selama 15 menit):",
    "",
    input.resetUrl,
    "",
    "Jika Anda tidak merasa melakukan permintaan ini, abaikan email ini. Password akun Anda tetap aman dan tidak berubah.",
    "",
    "Salam hangat,",
    "Tim ABDI Institute",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 12px 32px rgba(4,24,43,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#04182b 0%,#072c4d 60%,#0c4f82 100%);padding:28px 32px;border-bottom:3px solid #D7AE46;">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#F3D77D;">
                ABDI INSTITUTE
              </p>
              <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;font-weight:800;color:#ffffff;">
                Pengaturan Ulang Password
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1e293b;">
                Halo <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.65;color:#475569;">
                Kami menerima permintaan untuk mengatur ulang password akun <strong>ABDI Institute</strong> Anda. Klik tombol di bawah ini untuk membuat password baru:
              </p>

              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
                <tr>
                  <td align="center" style="border-radius:12px;background-color:#072c4d;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;border-radius:12px;background:linear-gradient(135deg,#072c4d 0%,#0c4f82 100%);border:1px solid #D7AE46;font-size:14px;font-weight:700;color:#F3D77D;text-decoration:none;">
                      Atur Password Baru
                    </a>
                  </td>
                </tr>
              </table>

              <div style="margin:0 0 24px;padding:14px 16px;border-radius:12px;background-color:#fffbeb;border:1px solid #fde68a;">
                <p style="margin:0;font-size:12.5px;line-height:1.55;color:#78350f;">
                  <strong>Penting:</strong> Demi keamanan akun Anda, tautan ini hanya berlaku selama <strong>15 menit</strong> dan hanya dapat digunakan satu kali.
                </p>
              </div>

              <p style="margin:0 0 8px;font-size:12.5px;line-height:1.55;color:#64748b;">
                Jika tombol di atas tidak dapat diklik, salin dan tempel tautan berikut ke peramban Anda:
              </p>
              <p style="margin:0 0 24px;padding:12px;border-radius:10px;background-color:#f8fafc;border:1px solid #e2e8f0;font-size:12px;line-height:1.5;word-break:break-all;color:#072c4d;">
                <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#0c4f82;text-decoration:underline;">${safeUrl}</a>
              </p>

              <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" />

              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                Jika Anda tidak pernah meminta pengaturan ulang password, abaikan email ini. Akun Anda tetap aman dan tidak ada perubahan apa pun yang dilakukan.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#04182b;padding:18px 32px;text-align:center;">
              <p style="margin:0;font-size:11.5px;color:#94a3b8;">
                &copy; ${year} <span style="color:#F3D77D;font-weight:700;">ABDI Institute</span>. Seluruh hak cipta dilindungi.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

export async function sendPasswordResetEmail(
  input: SendPasswordResetEmailInput,
): Promise<{ provider: Exclude<MailDeliveryProvider, "none"> }> {
  const provider = getConfiguredMailProvider();
  if (provider === "none") {
    throw new MailDeliveryError(
      "NOT_CONFIGURED",
      "Layanan pengiriman email belum dikonfigurasi pada environment variables.",
    );
  }

  const recipientName = input.name?.trim() || "Peserta ABDI Institute";
  const { subject, text, html } = buildPasswordResetEmailTemplate({
    recipientName,
    resetUrl: input.resetUrl,
  });

  if (provider === "resend") {
    await sendViaResend({
      to: input.to,
      subject,
      text,
      html,
    });
    return { provider: "resend" };
  }

  await sendViaSmtp({
    to: input.to,
    subject,
    text,
    html,
  });
  return { provider: "smtp" };
}
