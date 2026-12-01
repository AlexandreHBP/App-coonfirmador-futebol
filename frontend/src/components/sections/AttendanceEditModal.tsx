/** Admin altera a resposta de qualquer membro (status, avulsos, goleiro). */
import { useState } from "react";
import { Alert, Button, Modal } from "@/components/common";
import { getErrorMessage } from "@/utils/error.utils";
import type { AdminSetAttendanceBody, AttendanceAdminItem, AttendanceStatus, GoalkeeperSlotNumber } from "@/types/models/match";

interface Props {
  item: AttendanceAdminItem | null;
  onClose: () => void;
  onSave: (userId: number, body: AdminSetAttendanceBody) => Promise<void>;
}

export default function AttendanceEditModal({ item, onClose, onSave }: Props) {
  return (
    <Modal open={!!item} title={item ? `Resposta de ${item.name}` : ""} onClose={onClose}>
      {item && <Body key={item.userId} item={item} onSave={onSave} onClose={onClose} />}
    </Modal>
  );
}

function Body({ item, onSave, onClose }: { item: AttendanceAdminItem; onSave: Props["onSave"]; onClose: () => void }) {
  const [status, setStatus] = useState<AttendanceStatus>(item.status === "not_going" ? "not_going" : "going");
  const [guests, setGuests] = useState(item.guestsCount);
  const [slot, setSlot] = useState<GoalkeeperSlotNumber | null>(item.goalkeeperSlot);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setLoading(true);
    setError("");
    try {
      await onSave(item.userId, {
        status,
        guestsCount: status === "going" ? guests : 0,
        goalkeeperSlot: status === "going" ? slot : null,
      });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Button variant={status === "going" ? "success" : "secondary"} onClick={() => setStatus("going")}>Vai jogar</Button>
        <Button variant={status === "not_going" ? "danger" : "secondary"} onClick={() => setStatus("not_going")}>Não vai</Button>
      </div>
      {status === "going" && (
        <>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Avulsos</span>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Menos avulsos" className="size-11 rounded-full ring-1 ring-gray-300" onClick={() => setGuests((g) => Math.max(0, g - 1))}>−</button>
              <span className="w-6 text-center text-lg font-semibold">{guests}</span>
              <button type="button" aria-label="Mais avulsos" className="size-11 rounded-full ring-1 ring-gray-300" onClick={() => setGuests((g) => Math.min(10, g + 1))}>+</button>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">Goleiro</p>
            <div className="grid grid-cols-3 gap-2">
              {([null, 1, 2] as const).map((s) => (
                <Button key={String(s)} size="sm" variant={slot === s ? "primary" : "secondary"} onClick={() => setSlot(s)}>
                  {s === null ? "Nenhum" : `Goleiro ${s}`}
                </Button>
              ))}
            </div>
          </div>
        </>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      <Button fullWidth loading={loading} onClick={save}>Salvar</Button>
    </div>
  );
}
