import { useNavigate } from "react-router";
import GroupForm from "@/components/forms/GroupForm";
import { Card } from "@/components/common";
import { GroupService } from "@/services/group.service";

export default function CreateGroupPage() {
  const navigate = useNavigate();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Criar racha</h1>
      <p className="text-sm text-gray-500">Você será o administrador. Depois é só convidar os jogadores.</p>
      <Card>
        <GroupForm
          submitLabel="Criar racha"
          onSubmit={async (body) => {
            const group = await GroupService.create(body);
            navigate(`/grupos/${group.id}/admin/jogadores`);
          }}
        />
      </Card>
    </div>
  );
}
