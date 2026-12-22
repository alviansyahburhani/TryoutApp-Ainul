import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth-guard";
import {
  loadAdminTryoutLeaderboardOptions,
  loadTryoutLeaderboardData,
} from "@/lib/leaderboard-data";
import { AdminLeaderboardClient } from "@/components/leaderboard/admin-leaderboard-client";

export const metadata: Metadata = {
  title: "Peringkat Tryout | Admin Dashboard",
  description:
    "Pantau papan peringkat skor simulasi tryout peserta, rincian skor per jenis soal, waktu pengerjaan, dan kelola reset skor.",
};

export const dynamic = "force-dynamic";

export default async function AdminLeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tryout?: string }>;
}) {
  await requireAdminUser();
  const { tryout: requestedTryout } = await searchParams;

  const tryoutOptions = await loadAdminTryoutLeaderboardOptions();

  // Pilih paket tryout berdasarkan query ?tryout= (mendukung id maupun slug),
  // atau default ke paket tryout yang sudah memiliki peserta selesai terbanyak / paket pertama.
  const matchedOption = requestedTryout
    ? tryoutOptions.find(
        (t) => t.id === requestedTryout || t.slug === requestedTryout,
      )
    : undefined;

  const defaultOption =
    tryoutOptions.find((t) => t.finishedParticipantsCount > 0) ??
    tryoutOptions[0] ??
    null;

  const selectedOption = matchedOption ?? defaultOption;

  const leaderboard = selectedOption
    ? await loadTryoutLeaderboardData(selectedOption.id, {
        includeAdmins: true,
        includeWrongAnswerDetails: true,
      })
    : null;

  return (
    <AdminLeaderboardClient
      tryoutOptions={tryoutOptions}
      selectedTryoutId={selectedOption?.id ?? null}
      leaderboard={leaderboard}
    />
  );
}
