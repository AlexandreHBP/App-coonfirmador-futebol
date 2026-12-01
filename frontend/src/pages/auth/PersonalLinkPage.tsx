import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Alert, Spinner } from "@/components/common";
import AuthLayout from "@/components/layouts/AuthLayout";
import { useAuth } from "@/hooks/useAuth";

export default function PersonalLinkPage() {
  const { token } = useParams();
  const { loginWithLink } = useAuth();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    loginWithLink(token)
      .then((auth) => navigate(auth.groupId ? `/grupos/${auth.groupId}` : "/", { replace: true }))
      .catch(() => setFailed(true));
  }, [token, loginWithLink, navigate]);

  return (
    <AuthLayout title={failed ? "Link inválido" : "Entrando…"}>
      {failed ? (
        <div className="space-y-3">
          <Alert tone="error">Este link expirou ou foi substituído. Peça um novo link ao administrador do grupo.</Alert>
          <Link to="/entrar" className="block text-center text-sm font-medium text-brand-600">Entrar com meu celular</Link>
        </div>
      ) : (
        <div className="flex justify-center py-4 text-brand-500"><Spinner className="size-8" /></div>
      )}
    </AuthLayout>
  );
}
