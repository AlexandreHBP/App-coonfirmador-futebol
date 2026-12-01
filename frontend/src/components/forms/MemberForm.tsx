import { useState, type FormEvent } from "react";
import { Alert, Button, Input, PhoneInput } from "@/components/common";
import { getErrorMessage } from "@/utils/error.utils";
import { isValidPhone, toApiPhone } from "@/utils/phone.utils";

export default function MemberForm({ onSubmit }: { onSubmit: (body: { name: string; phone: string }) => Promise<void> }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Informe o nome.");
    if (!isValidPhone(phone)) return setError("Informe o celular com DDD.");
    setLoading(true);
    setError("");
    try {
      await onSubmit({ name: name.trim(), phone: toApiPhone(phone) });
      setName("");
      setPhone("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <Input label="Nome do jogador" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
      <PhoneInput value={phone} onChange={setPhone} />
      {error && <Alert tone="error">{error}</Alert>}
      <Button type="submit" fullWidth loading={loading}>Adicionar e gerar link</Button>
    </form>
  );
}
