/**
 * Entrada por telefone: celular -> código de 6 dígitos -> (nome, se a conta for nova).
 * A verificação é feita pelo `verifyOtp` recebido, para a tela decidir o que fazer depois.
 */
import { useState, type FormEvent } from "react";
import { Alert, Button, Input, OtpInput, PhoneInput } from "@/components/common";
import { AuthService } from "@/services/auth.service";
import { getErrorMessage, getErrorStatus } from "@/utils/error.utils";
import { isValidPhone, maskPhone, toApiPhone } from "@/utils/phone.utils";
import type { VerifyOtpBody } from "@/types/models/user";

interface PhoneLoginFormProps {
  verifyOtp: (body: VerifyOtpBody) => Promise<unknown>;
  initialPhone?: string;
  lockPhone?: boolean;
}

type Step = "phone" | "code";

export default function PhoneLoginForm({ verifyOtp, initialPhone = "", lockPhone = false }: PhoneLoginFormProps) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState(maskPhone(initialPhone));
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [devCode, setDevCode] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!isValidPhone(phone)) return setError("Informe o celular com DDD.");
    setLoading(true);
    setError("");
    try {
      const result = await AuthService.requestOtp(toApiPhone(phone));
      setDevCode(result.devCode);
      setCode("");
      setStep("code");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const verify = async (value: string, nameValue = name) => {
    if (value.length !== 6) return;
    setLoading(true);
    setError("");
    try {
      await verifyOtp({ phone: toApiPhone(phone), code: value, name: nameValue.trim() || undefined });
    } catch (err) {
      if (getErrorStatus(err) === 422) {
        setNeedsName(true);
        setError("Primeiro acesso: informe seu nome para criar a conta.");
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  if (step === "phone") {
    return (
      <form onSubmit={sendCode} className="space-y-4" noValidate>
        <PhoneInput value={phone} onChange={setPhone} disabled={lockPhone} autoFocus />
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" fullWidth loading={loading}>Enviar código</Button>
      </form>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void verify(code);
      }}
      className="space-y-4"
    >
      <p className="text-center text-sm text-gray-600">Digite o código de 6 dígitos enviado para {phone}.</p>
      <OtpInput value={code} onChange={setCode} onComplete={(v) => !needsName && void verify(v)} disabled={loading} />
      {devCode && (
        <Alert tone="info">
          Código de desenvolvimento: <button type="button" className="font-semibold underline" onClick={() => setCode(devCode)}>{devCode}</button>
        </Alert>
      )}
      {needsName && <Input label="Seu nome" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoFocus />}
      {error && <Alert tone="error">{error}</Alert>}
      <Button type="submit" fullWidth loading={loading} disabled={code.length !== 6 || (needsName && !name.trim())}>Entrar</Button>
      <Button variant="ghost" fullWidth onClick={() => void sendCode()} disabled={loading}>Reenviar código</Button>
      {!lockPhone && <Button variant="ghost" fullWidth onClick={() => setStep("phone")}>Trocar número</Button>}
    </form>
  );
}
