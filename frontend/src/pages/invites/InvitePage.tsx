import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Alert, Button, PageSpinner } from "@/components/common";
import PhoneLoginForm from "@/components/forms/PhoneLoginForm";
import QuickJoinForm from "@/components/forms/QuickJoinForm";
import AuthLayout from "@/components/layouts/AuthLayout";
import { useAuth } from "@/hooks/useAuth";
import { GroupService } from "@/services/group.service";
import { getErrorMessage } from "@/utils/error.utils";
import type { InvitePreview } from "@/types/models/group";

type Mode = "choose" | "phone" | "quick";

export default function InvitePage() {
  const { code = "" } = useParams();
  const { scope, isAuthenticated, loginWithOtp, setSession } = useAuth();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<Mode>("choose");
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    GroupService.previewInvite(code)
      .then(setPreview)
      .catch(() => setError("Convite inválido ou desativado."))
      .finally(() => setLoading(false));
  }, [code]);

  const join = async () => {
    setJoining(true);
    setError("");
    try {
      const group = await GroupService.join(code);
      navigate(`/grupos/${group.id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <PageSpinner />;

  return (
    <AuthLayout title={preview ? `Convite: ${preview.groupName}` : "Convite"} subtitle={preview ? `${preview.memberCount} jogadores no racha` : undefined}>
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      {preview && isAuthenticated && scope === "full" && (
        <Button fullWidth loading={joining} onClick={join}>Entrar no grupo</Button>
      )}
      {preview && !(isAuthenticated && scope === "full") && mode === "choose" && (
        <div className="space-y-3">
          <Button fullWidth onClick={() => setMode("phone")}>Entrar com meu telefone</Button>
          <Button fullWidth variant="secondary" onClick={() => setMode("quick")}>Entrada rápida (nome + celular)</Button>
        </div>
      )}
      {preview && mode === "phone" && !(isAuthenticated && scope === "full") && (
        <PhoneLoginForm
          verifyOtp={async (body) => {
            await loginWithOtp(body);
            await join();
          }}
        />
      )}
      {preview && mode === "quick" && !(isAuthenticated && scope === "full") && (
        <QuickJoinForm
          onSubmit={async (body) => {
            const auth = await GroupService.quickJoin(code, body);
            setSession(auth);
            navigate(auth.groupId ? `/grupos/${auth.groupId}` : "/", { replace: true });
          }}
        />
      )}
      {mode !== "choose" && !(isAuthenticated && scope === "full") && (
        <Button variant="ghost" fullWidth className="mt-3" onClick={() => setMode("choose")}>Voltar</Button>
      )}
    </AuthLayout>
  );
}
