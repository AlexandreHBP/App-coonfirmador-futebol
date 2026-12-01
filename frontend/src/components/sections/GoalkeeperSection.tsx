/** Cartões Goleiro 1 e Goleiro 2: livre / ocupado por alguém / você. */
import { Badge, Button } from "@/components/common";
import type { GoalkeeperSlotNumber, MatchSummary } from "@/types/models/match";

interface GoalkeeperSectionProps {
  summary: MatchSummary;
  currentUserId: number;
  busy?: boolean;
  onClaim: (slot: GoalkeeperSlotNumber) => void | Promise<void>;
  onRelease: (slot: GoalkeeperSlotNumber) => void | Promise<void>;
}

export default function GoalkeeperSection({ summary, currentUserId, busy = false, onClaim, onRelease }: GoalkeeperSectionProps) {
  const canChange = !!summary.match?.canPlayerChange;
  const isAdmin = summary.myRole === "admin";
  return (
    <section aria-label="Goleiros" className="grid grid-cols-2 gap-3">
      {summary.goalkeeperSlots.map(({ slot, user }) => {
        const mine = user?.id === currentUserId;
        return (
          <div key={slot} className="rounded-2xl border border-gray-200 bg-white p-3" data-testid={`goalkeeper-${slot}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-800">🧤 Goleiro {slot}</span>
              <Badge tone={user ? "warning" : "success"}>{user ? "Ocupado" : "Livre"}</Badge>
            </div>
            {user ? (
              <>
                <p className="mb-2 truncate text-sm text-gray-700">{mine ? "Você" : user.name}</p>
                {((mine && canChange) || (isAdmin && summary.match?.canAdminChange)) && (
                  <Button size="sm" variant="secondary" fullWidth disabled={busy} onClick={() => onRelease(slot)}>
                    Liberar vaga
                  </Button>
                )}
              </>
            ) : (
              <Button size="sm" fullWidth disabled={busy || !canChange} onClick={() => onClaim(slot)}>
                Assumir
              </Button>
            )}
          </div>
        );
      })}
    </section>
  );
}
