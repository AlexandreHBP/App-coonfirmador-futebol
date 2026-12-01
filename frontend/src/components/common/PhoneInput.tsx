import type { InputHTMLAttributes } from "react";
import { Input } from "./Input";
import { maskPhone } from "@/utils/phone.utils";

interface PhoneInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange: (maskedValue: string) => void;
  label?: string;
  error?: string;
}

export function PhoneInput({ value, onChange, label = "Celular", ...rest }: PhoneInputProps) {
  return (
    <Input
      type="tel"
      inputMode="tel"
      autoComplete="tel-national"
      placeholder="(11) 91234-5678"
      label={label}
      value={value}
      onChange={(e) => onChange(maskPhone(e.target.value))}
      {...rest}
    />
  );
}
