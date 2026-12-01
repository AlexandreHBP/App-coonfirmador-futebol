/** Vou jogar / Não vou jogar + quantidade de avulsos (0, 1, 2, 3+). */
import { Button } from "@/components/common";
import type { AttendanceStatus, MatchSummary } from "@/types/models/match";

interface MyAttendanceSectionProps {
  summary: MatchSummary;
  busy?: boolean;
  onChange: (status: AttendanceStatus, guestsCount: number) => void | Promise<void>;
}

const OPTIONS = [0, 1, 2, 3];

export default function MyAttendanceSection({ summary, busy = false, onChange }: MyAttendanceSectionProps) {
  const match = summary.match;
  const mine = summary.myAttendance;
  const disabled = busy || !match || !match.canPlayerChange;
  const guests = mine?.status === "going" ? mine.guestsCount : 0;

  return (
    <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4" aria-label="Minha presença">
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant={mine?.status === "going" ? "success" : "secondary"}
          disabled={disabled}
          aria-pressed={mine?.status === "going"}
          onClick={() => onChange("going", guests)}
        >
          ✅ Vou jogar
        </Button>
        <Button
          variant={mine?.status === "not_going" ? "danger" : "secondary"}
          disabled={disabled}
          aria-pressed={mine?.status === "not_going"}
          onClick={() => onChange("not_going", 0)}
        >
          ❌ Não vou
        </Button>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-gray-700">Quantos avulsos você leva?</p>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Avulsos">
          {OPTIONS.map((n) => {
            const selected = n === 3 ? guests >= 3 : guests === n;
            return (
              <button
                key={n}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onChange("going", n)}
                className={`min-h-12 rounded-xl text-base font-semibold ring-1 transition disabled:opacity-50 ${
                  selected ? "bg-brand-500 text-white ring-brand-500" : "bg-white text-gray-700 ring-gray-300"
                }`}
              >
                {n === 3 ? "3+" : n}
              </button>
            );
          })}
        </div>
        {guests >= 3 && (
          <div className="mt-3 flex items-center justify-center gap-4">
            <button type="button" aria-label="Menos um avulso" disabled={disabled || guests <= 3} onClick={() => onChange("going", guests - 1)} className="size-12 rounded-full text-xl ring-1 ring-gray-300 disabled:opacity-40">−</button>
            <span className="text-lg font-semibold" aria-live="polite">{guests} avulsos</span>
            <button type="button" aria-label="Mais um avulso" disabled={disabled || guests >= 10} onClick={() => onChange("going", guests + 1)} className="size-12 rounded-full text-xl ring-1 ring-gray-300 disabled:opacity-40">+</button>
          </div>
        )}
      </div>
    </section>
  );
}
