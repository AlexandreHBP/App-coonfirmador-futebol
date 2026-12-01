import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { Alert, Badge, Button, Card, ConfirmModal, CopyLinkCard, PageSpinner } from "@/components/common";
import MemberForm from "@/components/forms/MemberForm";
import { useAuth } from "@/hooks/useAuth";
import { useGroup } from "@/hooks/useGroup";
import { MemberService } from "@/services/member.service";
import { getErrorMessage } from "@/utils/error.utils";
import { formatApiPhone } from "@/utils/phone.utils";
import { buildInviteMessage } from "@/utils/whatsapp.utils";
import type { Member, PersonalLink } from "@/types/models/member";

const linkUrl = (link: PersonalLink) => `${window.location.origin}/link/${link.token ?? ""}`;

export default function MembersPage() {
  const { group, groupId } = useGroup();
  const { user } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [link, setLink] = useState<PersonalLink | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);

  const load = useCallback(async () => {
    try {
      setMembers(await MemberService.findAll(groupId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (fn: () => Promise<void>) => {
    setError("");
    try {
      await fn();
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <PageSpinner />;
  return (
    <div className="space-y-4">
      <Link to={`/grupos/${groupId}/admin`} className="text-sm text-brand-600">← Administração</Link>
      <h1 className="text-xl font-semibold">Jogadores ({members.length})</h1>
      {error && <Alert tone="error">{error}</Alert>}

      <Card>
        <h2 className="mb-3 font-semibold">Adicionar jogador</h2>
        <MemberForm
          onSubmit={async (body) => {
            const created = await MemberService.create(groupId, body);
            setLink(created);
            await load();
          }}
        />
      </Card>

      {link && !link.token && (
        <Alert tone="info">
          {link.member.name} já tem conta no app e foi adicionado ao grupo. Ela entra com o código no celular ou pelo link de convite do grupo.
        </Alert>
      )}
      {link?.token && (
        <CopyLinkCard
          title={`Link pessoal de ${link.member.name} (mostrado só agora)`}
          url={linkUrl(link)}
          whatsappText={buildInviteMessage(group?.name ?? "racha", linkUrl(link))}
          whatsappPhone={link.member.phone}
        />
      )}

      <Card>
        <ul className="divide-y divide-gray-100">
          {members.map((m) => (
            <li key={m.id} className="space-y-2 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{m.name}</p>
                  <p className="text-xs text-gray-500">{formatApiPhone(m.phone)}</p>
                </div>
                <Badge tone={m.role === "admin" ? "brand" : "gray"}>{m.role === "admin" ? "Admin" : "Jogador"}</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => act(async () => { await MemberService.updateRole(groupId, m.id, m.role === "admin" ? "player" : "admin"); })}>
                  {m.role === "admin" ? "Rebaixar" : "Promover a admin"}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => act(async () => { setLink(await MemberService.regenerateLink(groupId, m.id)); })}>Novo link</Button>
                {m.userId !== user?.id && <Button size="sm" variant="danger" onClick={() => setRemoving(m)}>Remover</Button>}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <ConfirmModal
        open={!!removing}
        title="Remover jogador?"
        message={`${removing?.name ?? ""} perderá o acesso ao grupo e o link pessoal será invalidado.`}
        confirmLabel="Remover"
        danger
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          const target = removing;
          setRemoving(null);
          if (target) void act(() => MemberService.remove(groupId, target.id));
        }}
      />
    </div>
  );
}
