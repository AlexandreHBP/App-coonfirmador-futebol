import { useState } from "react";
import { Link } from "react-router";
import { Alert, Button, Card, CopyLinkCard } from "@/components/common";
import GroupForm from "@/components/forms/GroupForm";
import { useGroup } from "@/hooks/useGroup";
import { GroupService } from "@/services/group.service";
import { getErrorMessage } from "@/utils/error.utils";
import { buildInviteMessage } from "@/utils/whatsapp.utils";
import type { InviteCode } from "@/types/models/group";

export default function GroupSettingsPage() {
  const { group, groupId, setGroup } = useGroup();
  const [invite, setInvite] = useState<InviteCode | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!group) return null;

  const generate = async () => {
    setBusy(true);
    setError("");
    try {
      setInvite(await GroupService.regenerateInvite(groupId));
      setGroup({ ...group, inviteEnabled: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    setError("");
    try {
      await GroupService.disableInvite(groupId);
      setInvite(null);
      setGroup({ ...group, inviteEnabled: false });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const inviteUrl = invite ? `${window.location.origin}/convite/${invite.code}` : "";

  return (
    <div className="space-y-4">
      <Link to={`/grupos/${groupId}/admin`} className="text-sm text-brand-600">← Administração</Link>
      <h1 className="text-xl font-semibold">Configurações</h1>
      {error && <Alert tone="error">{error}</Alert>}

      <Card className="space-y-3">
        <h2 className="font-semibold">Link de convite do grupo</h2>
        <p className="text-sm text-gray-500">Cole no grupo do WhatsApp. Quem abrir pode entrar no racha.</p>
        {invite && <CopyLinkCard title="Link de convite (mostrado só agora)" url={inviteUrl} whatsappText={buildInviteMessage(group.name, inviteUrl)} />}
        {!invite && group.inviteEnabled && <Alert tone="info">O convite está ativo. Gere outro para ver o link novamente (o anterior deixa de valer).</Alert>}
        <div className="flex gap-2">
          <Button size="sm" loading={busy} onClick={generate}>{group.inviteEnabled ? "Gerar novo link" : "Ativar convite"}</Button>
          {group.inviteEnabled && <Button size="sm" variant="danger" disabled={busy} onClick={disable}>Desligar</Button>}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Dados do grupo</h2>
        <GroupForm
          initial={group}
          submitLabel="Salvar"
          onSubmit={async (body) => setGroup(await GroupService.update(groupId, body))}
        />
      </Card>
    </div>
  );
}
