import { Badge } from "@/components/common";
import type { Match } from "@/types/models/match";
import { formatFull } from "@/utils/date.utils";

const statusLabel = { scheduled: "Marcado", finished: "Encerrado", cancelled: "Cancelado" } as const;

export default function MatchHeaderSection({ match }: { match: Match }) {
  return (
    <section className="rounded-2xl bg-brand-500 p-5 text-white">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm text-brand-100">Próximo jogo</span>
        <Badge tone={match.status === "scheduled" ? "success" : "gray"}>{statusLabel[match.status]}</Badge>
      </div>
      <h2 className="text-xl font-semibold capitalize">{formatFull(match.scheduledAt, match.timezone)}</h2>
      {match.location && <p className="mt-1 text-sm text-brand-100">📍 {match.location}</p>}
    </section>
  );
}
