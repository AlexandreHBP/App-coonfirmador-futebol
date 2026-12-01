/** "Mostrar votos": quem escolheu cada opção. */
import { useState } from "react";
import { Button } from "@/components/common";
import type { MatchSummary, VoteItem } from "@/types/models/match";

function VoteList({ title, votes }: { title: string; votes: VoteItem[] }) {
  return (
    <div>
      <h4 className="mb-1 text-sm font-semibold text-gray-800">{title} ({votes.length})</h4>
      {votes.length === 0 ? (
        <p className="text-xs text-gray-400">Ninguém ainda.</p>
      ) : (
        <ul className="space-y-1">
          {votes.map((v) => (
            <li key={v.userId} className="flex justify-between rounded-lg bg-gray-50 px-3 py-2 text-sm">
              <span>{v.name}</span>
              {v.guestsCount > 0 && <span className="text-gray-500">+{v.guestsCount} avulso{v.guestsCount > 1 ? "s" : ""}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function VotesSection({ votes }: { votes: MatchSummary["votes"] }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="Votos">
      <Button variant="secondary" fullWidth onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? "Ocultar votos" : "Mostrar votos"}
      </Button>
      {open && (
        <div className="mt-3 space-y-4 rounded-2xl border border-gray-200 bg-white p-4">
          <VoteList title="Vou jogar" votes={votes.going} />
          <VoteList title="Goleiro 1" votes={votes.goalkeeper1} />
          <VoteList title="Goleiro 2" votes={votes.goalkeeper2} />
          <VoteList title="Não vou jogar" votes={votes.notGoing} />
        </div>
      )}
    </section>
  );
}
