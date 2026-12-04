import { useState } from "react";
import { Link } from "react-router";
import { Alert, Button, Card, PageSpinner } from "@/components/common";
import DeadlineBannerSection from "@/components/sections/DeadlineBannerSection";
import GoalkeeperSection from "@/components/sections/GoalkeeperSection";
import MatchHeaderSection from "@/components/sections/MatchHeaderSection";
import MatchTotalsSection from "@/components/sections/MatchTotalsSection";
import MyAttendanceSection from "@/components/sections/MyAttendanceSection";
import VotesSection from "@/components/sections/VotesSection";
import { useAuth } from "@/hooks/useAuth";
import { useGroup } from "@/hooks/useGroup";
import { useMatchSummary } from "@/hooks/useMatchSummary";
import { MatchService } from "@/services/match.service";
import { getErrorMessage } from "@/utils/error.utils";
import { applyOptimisticAttendance } from "@/utils/match.utils";
import type { AttendanceStatus, GoalkeeperSlotNumber, MatchSummary } from "@/types/models/match";

export default function CurrentMatchPage() {
  const { groupId, isAdmin } = useGroup();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const { summary, setSummary, loading, error: loadError, refetch } = useMatchSummary(groupId, { paused: busy });
  const [error, setError] = useState("");

  if (loading && !summary) return <PageSpinner />;
  if (!summary) return <Alert tone="error">{loadError || "Não foi possível carregar o jogo."}</Alert>;

  const match = summary.match;
  if (!match) {
    return (
      <Card className="space-y-3 text-center">
        <p className="text-gray-700">Nenhum jogo marcado por enquanto.</p>
        {isAdmin && <Link to={`/grupos/${groupId}/admin`}><Button>Marcar jogo</Button></Link>}
      </Card>
    );
  }

  const run = async (optimistic: MatchSummary | null, request: () => Promise<MatchSummary>) => {
    const previous = summary;
    setBusy(true);
    setError("");
    if (optimistic) setSummary(optimistic);
    try {
      setSummary(await request());
    } catch (err) {
      setSummary(previous);
      setError(getErrorMessage(err));
      void refetch();
    } finally {
      setBusy(false);
    }
  };

  const vote = (status: AttendanceStatus, guestsCount: number) =>
    run(applyOptimisticAttendance(summary, status, guestsCount), () =>
      MatchService.upsertMyAttendance(groupId, match.id, { status, guestsCount }),
    );
  const claim = (slot: GoalkeeperSlotNumber) => run(null, () => MatchService.claimGoalkeeper(groupId, match.id, slot));
  const release = (slot: GoalkeeperSlotNumber) => run(null, () => MatchService.releaseGoalkeeper(groupId, match.id, slot));

  return (
    <div className="space-y-4">
      <MatchHeaderSection match={match} />
      <DeadlineBannerSection match={match} myAttendance={summary.myAttendance} />
      {error && <Alert tone="error">{error}</Alert>}
      <MyAttendanceSection summary={summary} busy={busy} onChange={vote} />
      <GoalkeeperSection summary={summary} currentUserId={user?.id ?? 0} busy={busy} onClaim={claim} onRelease={release} />
      <MatchTotalsSection totals={summary.totals} />
      <VotesSection votes={summary.votes} />
    </div>
  );
}
