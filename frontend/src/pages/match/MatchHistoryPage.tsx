import { useEffect, useState } from "react";
import { Alert, Badge, Card, PageSpinner } from "@/components/common";
import { useGroup } from "@/hooks/useGroup";
import { MatchService } from "@/services/match.service";
import { formatDateTime } from "@/utils/date.utils";
import { getErrorMessage } from "@/utils/error.utils";
import type { Match } from "@/types/models/match";

const labels = { scheduled: "Marcado", finished: "Encerrado", cancelled: "Cancelado" } as const;

export default function MatchHistoryPage() {
  const { groupId } = useGroup();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    MatchService.list(groupId)
      .then((p) => setMatches(p.items))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [groupId]);

  if (loading) return <PageSpinner />;
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Histórico de jogos</h1>
      {error && <Alert tone="error">{error}</Alert>}
      {!error && matches.length === 0 && <Card className="text-center text-sm text-gray-500">Nenhum jogo ainda.</Card>}
      {matches.map((m) => (
        <Card key={m.id} className="flex items-center justify-between">
          <div>
            <p className="font-medium">{formatDateTime(m.scheduledAt, m.timezone)}</p>
            {m.location && <p className="text-sm text-gray-500">{m.location}</p>}
          </div>
          <Badge tone={m.status === "cancelled" ? "error" : m.status === "scheduled" ? "success" : "gray"}>{labels[m.status]}</Badge>
        </Card>
      ))}
    </div>
  );
}
