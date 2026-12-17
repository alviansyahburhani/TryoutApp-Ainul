export type LandingHeroTextConfig = {
  line1: string;
  line2Prefix: string;
  line2Highlight: string;
  line3: string;
  subtitle: string;
};

export const DEFAULT_ANNOUNCEMENT_TEXT =
  "Persiapan SKD Kedinasan & Simulasi CAT Terpadu — Daftar Gratis Sekarang";

export const DEFAULT_HERO_TEXT: LandingHeroTextConfig = {
  line1: "PERSIAPAN",
  line2Prefix: "TERBAIK",
  line2Highlight: "KEDINASAN",
  line3: "& CPNS IMPIAN",
  subtitle:
    "Kuasai materi TWK, TIU, dan TKP lewat modul interaktif, simulasi ujian CAT berbasis waktu nyata, dan bimbingan langsung bersama admin serta mentor dalam satu platform.",
};

export function sanitizeHeroLine1(raw: string): string {
  return raw.replace(/[\s—–-]+$/, "").trim();
}

export function isCustomHeroTextConfig(cfg: LandingHeroTextConfig): boolean {
  return (
    sanitizeHeroLine1(cfg.line1) !== DEFAULT_HERO_TEXT.line1 ||
    cfg.line2Prefix.trim() !== DEFAULT_HERO_TEXT.line2Prefix ||
    cfg.line2Highlight.trim() !== DEFAULT_HERO_TEXT.line2Highlight ||
    cfg.line3.trim() !== DEFAULT_HERO_TEXT.line3 ||
    cfg.subtitle.trim() !== DEFAULT_HERO_TEXT.subtitle
  );
}
