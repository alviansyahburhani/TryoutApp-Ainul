"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  requestPasswordResetAction,
  type ActionState,
} from "@/app/actions/auth-actions";

const initialState: ActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    initialState,
  );
  const [email, setEmail] = useState("");
  const emailError = state.fieldErrors?.email ?? state.error;

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-slate-900">Forgot Password</h1>
      <p className="mt-1.5 text-xs text-slate-600">
        Masukkan alamat email akunmu dan kami akan mengirimkan tautan pengaturan ulang password ke kotak masuk emailmu (berlaku 15 menit).
      </p>

      {state.success && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 space-y-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900"
        >
          <p className="font-semibold">{state.success}</p>
          {state.resetUrl && (
            <div className="rounded-lg bg-white p-2.5 text-slate-800 shadow-xs">
              <p className="font-bold text-[#072c4d]">
                [Dev Mode] Link Token Reset Password:
              </p>
              <Link
                href={state.resetUrl}
                className="mt-1 inline-block break-all font-semibold underline hover:text-[#04182b]"
              >
                Klik di sini untuk Reset Password
              </Link>
            </div>
          )}
        </div>
      )}

      <form action={formAction} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="forgot-email" className="sr-only">
            Alamat Email
          </label>
          <div
            className={`flex h-12 items-center gap-3 rounded-xl border px-3.5 transition focus-within:bg-white focus-within:ring-2 ${
              emailError
                ? "border-red-500 bg-red-50/40 focus-within:border-red-600 focus-within:ring-red-500/20"
                : "border-slate-200 bg-slate-100 focus-within:border-[#072c4d] focus-within:ring-[#072c4d]/25"
            }`}
          >
            <svg
              className={`h-5 w-5 shrink-0 ${emailError ? "text-red-600" : "text-slate-600"}`}
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />
            </svg>
            <input
              id="forgot-email"
              type="email"
              name="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              aria-required="true"
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "forgot-email-error" : undefined}
              placeholder="Email Address"
              className="h-full w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none"
            />
          </div>
          {emailError && (
            <p
              id="forgot-email-error"
              role="alert"
              aria-live="assertive"
              className="mt-1.5 pl-1 text-xs font-semibold text-red-700"
            >
              {emailError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="h-12 w-full cursor-pointer rounded-xl bg-[#072c4d] text-sm font-bold text-white shadow-md transition hover:bg-[#04182b] disabled:opacity-60"
        >
          {isPending ? "Mengirim Tautan Reset..." : "Send Reset Link"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-600">
        Ingat password kamu?{" "}
        <Link
          href="/login"
          className="font-bold text-[#072c4d] underline-offset-2 hover:underline"
        >
          Kembali ke Sign in
        </Link>
      </p>
    </div>
  );
}
