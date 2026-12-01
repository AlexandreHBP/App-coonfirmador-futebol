/**
 * Criar/ajustar jogo. Horários no fuso do grupo. O prazo e o lembrete são guardados
 * como "minutos antes" e acompanham o horário do jogo até o admin editá-los.
 */
import { useState, type FormEvent } from "react";
import { Alert, Button, Input } from "@/components/common";
import { getErrorMessage } from "@/utils/error.utils";
import { isFuture, minusMinutesIso, splitInZone, toUtcIso } from "@/utils/date.utils";
import dayjs from "dayjs";
import type { Match, MatchBody } from "@/types/models/match";

interface MatchFormProps {
  timezone: string;
  defaultLocation?: string | null;
  defaultDeadlineMinutes: number;
  defaultReminderMinutes: number;
  match?: Match;
  submitLabel: string;
  onSubmit: (body: MatchBody) => Promise<void>;
}

const toLocalInput = (iso: string, tz: string) => {
  const { date, time } = splitInZone(iso, tz);
  return `${date}T${time}`;
};
const fromLocalInput = (value: string, tz: string) => {
  const [date, time] = value.split("T");
  return toUtcIso(date, time, tz);
};
const diffMinutes = (aIso: string, bIso: string) => Math.round((dayjs(aIso).valueOf() - dayjs(bIso).valueOf()) / 60000);

export default function MatchForm(props: MatchFormProps) {
  const { timezone, match } = props;
  const [scheduled, setScheduled] = useState(match ? toLocalInput(match.scheduledAt, timezone) : "");
  const [location, setLocation] = useState(match?.location ?? props.defaultLocation ?? "");
  const [deadlineOffset, setDeadlineOffset] = useState(
    match ? diffMinutes(match.scheduledAt, match.responseDeadlineAt) : props.defaultDeadlineMinutes,
  );
  const [reminderOffset, setReminderOffset] = useState<number | null>(
    match ? (match.reminderAt ? diffMinutes(match.responseDeadlineAt, match.reminderAt) : null) : props.defaultReminderMinutes,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const scheduledIso = scheduled ? fromLocalInput(scheduled, timezone) : null;
  const deadlineIso = scheduledIso ? minusMinutesIso(scheduledIso, deadlineOffset) : null;
  const reminderIso = deadlineIso && reminderOffset !== null ? minusMinutesIso(deadlineIso, reminderOffset) : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!scheduledIso || !deadlineIso) return setError("Informe a data e o horário do jogo.");
    if (!match && !isFuture(scheduledIso)) return setError("O jogo precisa ser no futuro.");
    if (deadlineOffset < 0) return setError("O prazo não pode ser depois do jogo.");
    const body: MatchBody = {
      scheduledAt: scheduledIso,
      responseDeadlineAt: deadlineIso,
      location: location.trim() || null,
      reminderAt: reminderIso && (match || isFuture(reminderIso)) ? reminderIso : null,
    };
    setLoading(true);
    setError("");
    try {
      await props.onSubmit(body);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Input label="Data e horário do jogo" type="datetime-local" value={scheduled} onChange={(e) => setScheduled(e.target.value)} />
      <Input label="Local (opcional)" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={150} />
      {deadlineIso && (
        <Input
          label="Prazo para os jogadores responderem"
          type="datetime-local"
          value={toLocalInput(deadlineIso, timezone)}
          onChange={(e) => e.target.value && scheduledIso && setDeadlineOffset(diffMinutes(scheduledIso, fromLocalInput(e.target.value, timezone)))}
          hint="Por padrão, 2 horas antes do jogo. Depois do prazo, só o administrador altera."
        />
      )}
      {deadlineIso && (
        <div>
          <label className="mb-3 flex min-h-11 items-center gap-3 text-sm text-gray-700">
            <input
              type="checkbox"
              className="size-5"
              checked={reminderOffset !== null}
              onChange={(e) => setReminderOffset(e.target.checked ? props.defaultReminderMinutes : null)}
            />
            Lembrar quem ainda não respondeu
          </label>
          {reminderIso && (
            <Input
              label="Horário do lembrete"
              type="datetime-local"
              value={toLocalInput(reminderIso, timezone)}
              onChange={(e) => e.target.value && setReminderOffset(diffMinutes(deadlineIso, fromLocalInput(e.target.value, timezone)))}
            />
          )}
        </div>
      )}
      {match && <Alert tone="info">Se você mudar o horário do jogo, todos os jogadores serão avisados.</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      <Button type="submit" fullWidth loading={loading}>{props.submitLabel}</Button>
    </form>
  );
}
