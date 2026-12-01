import type { ReactNode } from "react";

type Tone = "error" | "success" | "warning" | "info";

const tones: Record<Tone, string> = {
  error: "bg-error-50 text-error-700 border-error-200",
  success: "bg-success-50 text-success-700 border-success-200",
  warning: "bg-warning-50 text-warning-700 border-warning-200",
  info: "bg-brand-50 text-brand-700 border-brand-200",
};

export function Alert({ tone = "info", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]} ${className}`}>
      {children}
    </div>
  );
}
