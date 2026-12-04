/** Admin: criar/ajustar/encerrar o jogo, lista completa e edição de respostas. */
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { Alert, Badge, Button, Card, ConfirmModal, PageSpinner } from "@/components/common";
import MatchForm from "@/components/forms/MatchForm";
import AttendanceEditModal from "@/components/sections/AttendanceEditModal";
import MatchHeaderSection from "@/components/sections/MatchHeaderSection";
import MatchTotalsSection from "@/components/sections/MatchTotalsSection";
import { useGroup } from "@/hooks/useGroup";
import { useMatchSummary } from "@/hooks/useMatchSummary";
import { MatchService } from "@/services/match.service";
import { getErrorMessage } from "@/utils/error.utils";
import { formatApiPhone } from "@/utils/phone.utils";
import { buildListText } from "@/utils/whatsapp.utils";
import type { AdminSetAttendanceBody, AttendanceAdminItem } from "@/types/models/match";

type Confirm = "finish" | "cancel" | null;

export default function GroupAdminPage() {
  const { group, groupId } = useGroup();
  const [items, setItems] = useState<AttendanceAdminItem[]>([]);
  const [editing, setEditing] = useState(false);
  const [editItem, setEditItem] = useState<AttendanceAdminItem | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [acting, setActing] = useState(false);
  const { summary, loading, error: loadError, refetch, setSummary } = useMatchSummary(groupId, { paused: acting });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const match = summary?.match ?? null;
  const matchId = match?.id;

  const loadAttendances = useCallback(async () => {
    if (!matchId) return setItems([]);
    try {
      setItems(await MatchService.listAttendances(groupId, matchId));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [groupId, matchId]);

  useEffect(() => {
    void loadAttendances();
  }, [loadAttendances, summary?.totals.totalPresent, summary?.totals.pending]);

  if (!group) return null;
  if (loading && !summary) return <PageSpinner />;
  if (!summary) return <Alert tone="error">{loadError || "Erro ao carregar."}</Alert>;

  const timezone = group.timezone;
  const done = async (message: string) => {
    setNotice(message);
    setEditing(false);
    await refetch();
  };

  const runConfirmed = async () => {
    if (!match || !confirm) return;
    setActing(true);
    setError("");
    try {
      if (confirm === "finish") await MatchService.finish(groupId, match.id);
      else await MatchService.cancel(groupId, match.id);
      setConfirm(null);
      await done(confirm === "finish" ? "Jogo encerrado." : "Jogo cancelado e jogadores avisados.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const copyList = async () => {
    const text = buildListText(summary, group.name);
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Lista copiada!");
    } catch {
      window.prompt("Copie a lista:", text);
    }
  };

  const saveAttendance = async (userId: number, body: AdminSetAttendanceBody) => {
    if (!match) return;
    setSummary(await MatchService.adminSetAttendance(groupId, match.id, userId, body));
    await loadAttendances();
  };

  const statusBadge = (i: AttendanceAdminItem) =>
    i.status === "going" ? <Badge tone="success">Vai</Badge> : i.status === "not_going" ? <Badge tone="error">Não vai</Badge> : <Badge tone="warning">Pendente</Badge>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Administração</h1>
        <div className="flex gap-2 text-sm">
          <Link to={`/grupos/${groupId}/admin/jogadores`} className="rounded-lg bg-white px-3 py-2 ring-1 ring-gray-300">Jogadores</Link>
          <Link to={`/grupos/${groupId}/admin/config`} className="rounded-lg bg-white px-3 py-2 ring-1 ring-gray-300">Config.</Link>
        </div>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      {!match || match.status !== "scheduled" ? (
        <Card className="space-y-3">
          <h2 className="font-semibold">Marcar novo jogo</h2>
          <MatchForm
            key={match?.id ?? "new"}
            timezone={timezone}
            defaultLocation={group.defaultLocation}
            defaultDeadlineMinutes={group.defaultDeadlineMinutes}
            defaultReminderMinutes={group.defaultReminderMinutes}
            submitLabel="Criar jogo"
            onSubmit={async (body) => {
              await MatchService.create(groupId, body);
              await done("Jogo criado!");
            }}
          />
        </Card>
      ) : (
        <>
          <MatchHeaderSection match={match} />
          {editing ? (
            <Card>
              <MatchForm
                timezone={timezone}
                match={match}
                defaultDeadlineMinutes={group.defaultDeadlineMinutes}
                defaultReminderMinutes={group.defaultReminderMinutes}
                submitLabel="Salvar alterações"
                onSubmit={async (body) => {
                  await MatchService.update(groupId, match.id, body);
                  await done("Jogo atualizado. Se o horário mudou, os jogadores foram avisados.");
                }}
              />
              <Button variant="ghost" fullWidth className="mt-2" onClick={() => setEditing(false)}>Cancelar edição</Button>
            </Card>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <Button size="sm" variant="secondary" disabled={!match.canAdminChange} onClick={() => setEditing(true)}>Editar</Button>
              <Button size="sm" variant="secondary" onClick={() => setConfirm("finish")}>Encerrar</Button>
              <Button size="sm" variant="danger" onClick={() => setConfirm("cancel")}>Cancelar</Button>
            </div>
          )}
          <MatchTotalsSection totals={summary.totals} />
          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Respostas ({items.length})</h2>
              <Button size="sm" variant="secondary" onClick={copyList}>Copiar lista</Button>
            </div>
            <ul className="divide-y divide-gray-100">
              {items.map((i) => (
                <li key={i.userId} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{i.name}</p>
                    <p className="text-xs text-gray-500">
                      {formatApiPhone(i.phone)}
                      {i.guestsCount > 0 && ` · +${i.guestsCount} avulso(s)`}
                      {i.goalkeeperSlot && ` · Goleiro ${i.goalkeeperSlot}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {statusBadge(i)}
                    {match.canAdminChange && (
                      <button type="button" className="min-h-11 rounded-lg px-2 text-sm text-brand-600" onClick={() => setEditItem(i)}>Editar</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      <AttendanceEditModal item={editItem} onClose={() => setEditItem(null)} onSave={saveAttendance} />
      <ConfirmModal
        open={confirm !== null}
        title={confirm === "finish" ? "Encerrar jogo?" : "Cancelar jogo?"}
        message={confirm === "finish" ? "O jogo vai para o histórico." : "O jogo será cancelado e todos os jogadores serão avisados."}
        confirmLabel={confirm === "finish" ? "Encerrar" : "Cancelar jogo"}
        danger={confirm === "cancel"}
        loading={acting}
        onConfirm={runConfirmed}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}
