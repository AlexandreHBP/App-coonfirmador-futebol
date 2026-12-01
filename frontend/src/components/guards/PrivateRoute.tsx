import { Navigate, Outlet, useLocation } from "react-router";
import { PageSpinner } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";

export default function PrivateRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageSpinner />;
  if (!isAuthenticated) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/entrar?redirect=${redirect}`} replace />;
  }
  return <Outlet />;
}
