/** Telas que exigem telefone verificado; sessão de grupo volta para o seu grupo. */
import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/hooks/useAuth";

export default function FullSessionRoute() {
  const { scope, groupId } = useAuth();
  if (scope === "group" && groupId) return <Navigate to={`/grupos/${groupId}`} replace />;
  return <Outlet />;
}
