import { useState } from "react";
import { Button } from "./Button";
import { buildWhatsAppLink } from "@/utils/whatsapp.utils";

interface CopyLinkCardProps {
  title: string;
  url: string;
  whatsappText: string;
  whatsappPhone?: string | null;
}

export function CopyLinkCard({ title, url, whatsappText, whatsappPhone = null }: CopyLinkCardProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copie o link:", url);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border border-brand-200 bg-brand-25 p-4">
      <p className="mb-2 text-sm font-medium text-gray-800">{title}</p>
      <p className="mb-3 break-all rounded-lg bg-white px-3 py-2 text-xs text-gray-600">{url}</p>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" fullWidth onClick={copy}>{copied ? "Copiado!" : "Copiar"}</Button>
        <a
          href={buildWhatsAppLink(whatsappPhone, whatsappText)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-success-500 px-4 text-sm font-medium text-white hover:bg-success-600"
        >
          Enviar no WhatsApp
        </a>
      </div>
    </div>
  );
}
