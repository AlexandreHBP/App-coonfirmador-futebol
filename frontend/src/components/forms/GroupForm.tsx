import { useState, type FormEvent } from "react";
import { Alert, Button, Input } from "@/components/common";
import { getErrorMessage } from "@/utils/error.utils";
import type { CreateGroupBody, Group } from "@/types/models/group";

interface GroupFormProps {
  initial?: Group;
  submitLabel: string;
  onSubmit: (body: CreateGroupBody) => Promise<void>;
}

const TIMEZONES = [
  ["America/Sao_Paulo", "Brasília"],
  ["America/Manaus", "Manaus"],
  ["America/Cuiaba", "Cuiabá"],
  ["America/Belem", "Belém"],
  ["America/Fortaleza", "Fortaleza"],
  ["America/Rio_Branco", "Rio Branco"],
  ["America/Noronha", "Fernando de Noronha"],
];

export default function GroupForm({ initial, submitLabel, onSubmit }: GroupFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [timezone, setTimezone] = useState(initial?.timezone ?? "America/Sao_Paulo");
  const [location, setLocation] = useState(initial?.defaultLocation ?? "");
  const [deadline, setDeadline] = useState(String(initial?.defaultDeadlineMinutes ?? 120));
  const [reminder, setReminder] = useState(String(initial?.defaultReminderMinutes ?? 180));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Informe o nome do grupo.");
    const d = Number(deadline);
    const r = Number(reminder);
    if (!Number.isInteger(d) || d < 0 || d > 10080 || !Number.isInteger(r) || r < 0 || r > 10080) {
      return setError("Prazos devem ser números de minutos entre 0 e 10080.");
    }
    setLoading(true);
    setError("");
    setSaved(false);
    try {
      await onSubmit({
        name: name.trim(),
        timezone,
        defaultLocation: location.trim() || undefined,
        defaultDeadlineMinutes: d,
        defaultReminderMinutes: r,
      });
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Input label="Nome do racha" placeholder="Racha da Quinta" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
      <div>
        <label htmlFor="tz" className="mb-1.5 block text-sm font-medium text-gray-700">Fuso horário</label>
        <select id="tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className="min-h-12 w-full rounded-xl border border-gray-300 bg-white px-3">
          {TIMEZONES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <Input label="Local padrão (opcional)" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={150} />
      <Input label="Prazo para responder (minutos antes do jogo)" type="number" inputMode="numeric" min={0} value={deadline} onChange={(e) => setDeadline(e.target.value)} hint="Padrão: 120 (2 horas antes)" />
      <Input label="Lembrete (minutos antes do prazo)" type="number" inputMode="numeric" min={0} value={reminder} onChange={(e) => setReminder(e.target.value)} hint="Padrão: 180 (3 horas antes do prazo)" />
      {error && <Alert tone="error">{error}</Alert>}
      {saved && <Alert tone="success">Salvo!</Alert>}
      <Button type="submit" fullWidth loading={loading}>{submitLabel}</Button>
    </form>
  );
}
