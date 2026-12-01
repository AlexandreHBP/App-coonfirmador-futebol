import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Alert, Badge, Button, Card, PageSpinner } from "@/components/common";
import { GroupService } from "@/services/group.service";
import { formatDateTime } from "@/utils/date.utils";
import { getErrorMessage } from "@/utils/error.utils";
import type { MyGroupItem } from "@/types/models/group";

export default function MyGroupsPage() {
  const [groups, setGroups] = useState<MyGroupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    GroupService.listMine()
      .then((page) => setGroups(page.items))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSpinner />;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Meus rachas</h1>
        <Link to="/grupos/novo"><Button size="sm">+ Criar racha</Button></Link>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {!error && groups.length === 0 && (
        <Card className="text-center text-sm text-gray-600">
          Você ainda não está em nenhum racha. Crie o seu ou abra o link de convite que recebeu.
        </Card>
      )}
      {groups.map((g) => (
        <Link key={g.id} to={`/grupos/${g.id}`} className="block">
          <Card className="transition hover:border-brand-300">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">{g.name}</h2>
              <Badge tone={g.myRole === "admin" ? "brand" : "gray"}>{g.myRole === "admin" ? "Admin" : "Jogador"}</Badge>
            </div>
            <p className="mt-1 text-sm text-gray-500">{g.memberCount} jogadores</p>
            {g.nextMatch ? (
              <p className="mt-2 text-sm text-gray-700">
                ⚽ {formatDateTime(g.nextMatch.scheduledAt, g.timezone)}{" "}
                <span className="text-gray-500">
                  {g.nextMatch.myStatus === "going" ? "· você vai" : g.nextMatch.myStatus === "not_going" ? "· você não vai" : "· sem resposta"}
                </span>
              </p>
            ) : (
              <p className="mt-2 text-sm text-gray-400">Nenhum jogo marcado</p>
            )}
          </Card>
        </Link>
      ))}
    </div>
  );
}
