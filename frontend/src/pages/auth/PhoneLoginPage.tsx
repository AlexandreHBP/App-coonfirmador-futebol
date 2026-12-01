import { Navigate, useNavigate, useSearchParams } from "react-router";
import PhoneLoginForm from "@/components/forms/PhoneLoginForm";
import AuthLayout from "@/components/layouts/AuthLayout";
import { useAuth } from "@/hooks/useAuth";

/** Só aceita redirecionamentos internos. */
export function safeRedirect(value: string | null): string | null {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : null;
}

export default function PhoneLoginPage() {
  const { loginWithOtp, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));

  if (!loading && isAuthenticated) return <Navigate to={redirect ?? "/"} replace />;

  return (
    <AuthLayout title="Entrar" subtitle="Use seu celular para acessar seus rachas">
      <PhoneLoginForm
        verifyOtp={async (body) => {
          await loginWithOtp(body);
          navigate(redirect ?? "/", { replace: true });
        }}
      />
      <p className="mt-4 text-center text-xs text-gray-500">
        Recebeu um link do administrador? Basta abri-lo, não precisa de código.
      </p>
    </AuthLayout>
  );
}
