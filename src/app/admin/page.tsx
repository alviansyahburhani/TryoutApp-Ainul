import { redirect } from "next/navigation";

/**
 * Karena kita menggunakan 1 Dashboard Terpadu (/dashboard) dengan Role-Based Authorization,
 * akses ke /admin langsung diarahkan ke /dashboard.
 */
export default function AdminRedirectPage() {
  redirect("/dashboard");
}
