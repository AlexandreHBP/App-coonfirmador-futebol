import { MetricCard } from "@/components/common";
import type { MatchTotals } from "@/types/models/match";

export default function MatchTotalsSection({ totals }: { totals: MatchTotals }) {
  return (
    <section aria-label="Resumo" className="rounded-2xl border border-gray-200 bg-white p-4">
      <h3 className="mb-3 text-base font-semibold text-gray-900">Resumo</h3>
      <div className="grid grid-cols-3 gap-2">
        <MetricCard label="Total presentes" value={totals.totalPresent} highlight />
        <MetricCard label="Vão jogar" value={totals.confirmed} />
        <MetricCard label="Avulsos" value={totals.guests} />
        <MetricCard label="Goleiros" value={totals.goalkeepers} />
        <MetricCard label="Não vão" value={totals.notGoing} />
        <MetricCard label="Sem resposta" value={totals.pending} />
      </div>
    </section>
  );
}
