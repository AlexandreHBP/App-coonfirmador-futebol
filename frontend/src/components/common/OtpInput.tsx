import { useRef } from "react";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
}

/** Campo de código com N dígitos; auto-avança e chama onComplete ao preencher. */
export function OtpInput({ value, onChange, onComplete, length = 6, disabled }: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const update = (next: string) => {
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };

  return (
    <div className="flex justify-center gap-2" role="group" aria-label="Código de verificação">
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={digit}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`Dígito ${i + 1}`}
          className="size-12 rounded-xl border border-gray-300 bg-white text-center text-xl font-semibold focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, "");
            if (!typed) {
              update(value.slice(0, i) + value.slice(i + 1));
              return;
            }
            const next = (value.slice(0, i) + typed + value.slice(i + 1)).replace(/\D/g, "").slice(0, length);
            update(next);
            refs.current[Math.min(i + typed.length, length - 1)]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digit && i > 0) refs.current[i - 1]?.focus();
          }}
        />
      ))}
    </div>
  );
}
