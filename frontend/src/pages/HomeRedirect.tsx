import { Navigate } from "react-router";
import { PageSpinner } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";

export default function HomeRedirect() {
  const { isAuthenticated, scope, groupId, loading } = useAuth();
  if (loading) return <PageSpinner />;
  if (!isAuthenticated) return <Navigate to="/entrar" replace />;
  return <Navigate to={scope === "group" && groupId ? `/grupos/${groupId}` : "/grupos"} replace />;
}
