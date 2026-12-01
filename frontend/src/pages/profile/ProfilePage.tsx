import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Alert, Button, Card, Input } from "@/components/common";
import PhoneLoginForm from "@/components/forms/PhoneLoginForm";
import { useAuth } from "@/hooks/useAuth";
import { AuthService } from "@/services/auth.service";
import { getErrorMessage } from "@/utils/error.utils";
import { formatApiPhone } from "@/utils/phone.utils";

export default function ProfilePage() {
  const { user, scope, loginWithOtp, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setMessage({ tone: "error", text: "Informe seu nome." });
    setSaving(true);
    try {
      updateUser(await AuthService.updateProfile(name.trim()));
      setMessage({ tone: "success", text: "Nome atualizado." });
    } catch (err) {
      setMessage({ tone: "error", text: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Meu perfil</h1>
      <Card>
        <form onSubmit={save} className="space-y-3" noValidate>
          <Input label="Nome" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} disabled={scope === "group"} />
          <p className="text-sm text-gray-500">Celular: {formatApiPhone(user?.phone ?? null)}</p>
          {message && <Alert tone={message.tone}>{message.text}</Alert>}
          {scope === "group" ? (
            <p className="text-sm text-gray-500">Para alterar o nome, confirme seu celular com um código (abaixo).</p>
          ) : (
            <Button type="submit" fullWidth loading={saving}>Salvar</Button>
          )}
        </form>
      </Card>

      {scope === "group" && (
        <Card className="space-y-3">
          <h2 className="font-semibold">Confirmar meu telefone</h2>
          <p className="text-sm text-gray-500">Seu acesso por link vale só para um grupo. Confirme seu celular com um código para ver todos os seus rachas.</p>
          {verifying ? (
            <PhoneLoginForm
              initialPhone={user?.phone ?? ""}
              lockPhone
              verifyOtp={async (body) => {
                await loginWithOtp(body);
                navigate("/grupos", { replace: true });
              }}
            />
          ) : (
            <Button fullWidth variant="secondary" onClick={() => setVerifying(true)}>Confirmar com código</Button>
          )}
        </Card>
      )}

      <Button fullWidth variant="secondary" onClick={() => { logout(); navigate("/entrar", { replace: true }); }}>Sair</Button>
    </div>
  );
}
