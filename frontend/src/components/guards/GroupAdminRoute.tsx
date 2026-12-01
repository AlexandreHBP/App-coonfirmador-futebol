/** Só UX: o backend é quem barra ações de administrador. */
import { Navigate, Outlet } from "react-router";
import { PageSpinner } from "@/components/common";
import { useGroup } from "@/hooks/useGroup";

export default function GroupAdminRoute() {
  const { isAdmin, loading, groupId } = useGroup();
  if (loading) return <PageSpinner />;
  if (!isAdmin) return <Navigate to={`/grupos/${groupId}`} replace />;
  return <Outlet />;
}
