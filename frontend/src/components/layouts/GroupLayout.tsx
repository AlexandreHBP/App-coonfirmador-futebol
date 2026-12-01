/** Carrega o grupo da URL e fornece GroupProvider às telas do grupo. */
import { Link, Outlet, useParams } from "react-router";
import { Alert, PageSpinner } from "@/components/common";
import MobileLayout from "./MobileLayout";
import { GroupProvider } from "@/contexts/GroupProvider";
import { useGroup } from "@/hooks/useGroup";

function GroupGate() {
  const { loading, notFound, error } = useGroup();
  if (loading) return <PageSpinner />;
  if (notFound) {
    return (
      <Alert tone="warning">
        Grupo não encontrado. <Link to="/grupos" className="font-medium underline">Voltar aos meus rachas</Link>
      </Alert>
    );
  }
  if (error) return <Alert tone="error">{error}</Alert>;
  return <Outlet />;
}

export default function GroupLayout() {
  const { groupId } = useParams();
  const id = Number(groupId);
  return (
    <GroupProvider key={id} groupId={id}>
      <MobileLayout>
        <GroupGate />
      </MobileLayout>
    </GroupProvider>
  );
}
