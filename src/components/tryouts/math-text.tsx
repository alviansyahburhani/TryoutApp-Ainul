"use client";

import type { ReactNode } from "react";

/**
 * Mengubah teks soal/opsi yang mengandung notasi matematika:
 * - Pangkat/kuadrat seperti `x^2`, `10^5`, `cm^3`, `(a+b)^2` -> dirender menjadi <sup>
 * - Subskrip seperti `H_2O`, `x_1`, `U_n` -> dirender menjadi <sub>
 * - Pecahan `\frac{a}{b}` -> dirender menjadi pecahan bertingkat a/b
 * - Akar `\sqrt{x}` atau `√(x)` -> dirender menjadi simbol akar dengan garis atas
 * - Simbol LaTeX umum (`\pi`, `\times`, `\div`, `\le`, `\ge`, `\neq`, `\pm`)
 */
function normalizeMathSymbols(raw: string): string {
  return raw
    .replace(/\$/g, "")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\pi/g, "π")
    .replace(/\\le(q)?/g, "≤")
    .replace(/\\ge(q)?/g, "≥")
    .replace(/\\ne(q)?/g, "≠")
    .replace(/\\pm/g, "±")
    .replace(/\\degree/g, "°");
}

function renderInlineMathTokens(text: string): ReactNode[] {
  const cleaned = normalizeMathSymbols(text);
  // Tokenize \frac{a}{b}, \sqrt{x}, ^{...}, ^n, _{...}, _n
  const pattern =
    /(\\frac\{[^{}]+\}\{[^{}]+\}|\\sqrt\{[^{}]+\}|√\([^()]+\)|\^\{[^{}]+\}|\^[0-9a-zA-Z+-]+|_\{[^{}]+\}|_[0-9a-zA-Z+-]+)/g;

  const parts = cleaned.split(pattern);

  return parts.map((part, idx) => {
    if (!part) return null;

    // 1. Pecahan \frac{pembilang}{penyebut}
    const fracMatch = part.match(/^\\frac\{([^{}]+)\}\{([^{}]+)\}$/);
    if (fracMatch) {
      return (
        <span
          key={idx}
          className="mx-1 inline-flex flex-col items-center justify-center align-middle text-[0.85em] leading-none font-bold"
        >
          <span className="border-b border-current px-1 pb-0.5">
            {fracMatch[1]}
          </span>
          <span className="px-1 pt-0.5">{fracMatch[2]}</span>
        </span>
      );
    }

    // 2. Akar \sqrt{...} atau √(...)
    const sqrtLatex = part.match(/^\\sqrt\{([^{}]+)\}$/);
    const sqrtParen = part.match(/^√\(([^()]+)\)$/);
    const sqrtInner = sqrtLatex?.[1] ?? sqrtParen?.[1];
    if (sqrtInner) {
      return (
        <span key={idx} className="inline-flex items-baseline font-semibold">
          <span>√</span>
          <span className="border-t border-current px-0.5">{sqrtInner}</span>
        </span>
      );
    }

    // 3. Pangkat / Kuadrat ^{...} atau ^2
    if (part.startsWith("^")) {
      const exp = part.startsWith("^{") ? part.slice(2, -1) : part.slice(1);
      return (
        <sup key={idx} className="text-[0.75em] font-extrabold">
          {exp}
        </sup>
      );
    }

    // 4. Subskrip _{...} atau _2
    if (part.startsWith("_")) {
      const sub = part.startsWith("_{") ? part.slice(2, -1) : part.slice(1);
      return (
        <sub key={idx} className="text-[0.75em] font-extrabold">
          {sub}
        </sub>
      );
    }

    return <span key={idx}>{part}</span>;
  });
}

export function MathText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const lines = (text || "").split("\n");

  return (
    <span className={className}>
      {lines.map((line, lineIdx) => (
        <span key={lineIdx}>
          {renderInlineMathTokens(line)}
          {lineIdx < lines.length - 1 && <br />}
        </span>
      ))}
    </span>
  );
}

export const MATH_QUICK_BUTTONS: Array<{
  label: string;
  title: string;
  snippet: string;
}> = [
  { label: "x²", title: "Kuadrat (Pangkat 2)", snippet: "^2" },
  { label: "x³", title: "Kubik (Pangkat 3)", snippet: "^3" },
  { label: "xⁿ", title: "Pangkat n", snippet: "^{n}" },
  { label: "xₙ", title: "Subskrip n", snippet: "_{1}" },
  { label: "√x", title: "Akar Kuadrat", snippet: "√(25)" },
  { label: "a/b", title: "Pecahan Bertingkat", snippet: "\\frac{1}{2}" },
  { label: "×", title: "Kali", snippet: " × " },
  { label: "÷", title: "Bagi", snippet: " ÷ " },
  { label: "π", title: "Pi", snippet: "π" },
  { label: "°", title: "Derajat", snippet: "°" },
  { label: "≤", title: "Kurang dari atau sama dengan", snippet: " ≤ " },
  { label: "≥", title: "Lebih dari atau sama dengan", snippet: " ≥ " },
  { label: "≠", title: "Tidak sama dengan", snippet: " ≠ " },
];
