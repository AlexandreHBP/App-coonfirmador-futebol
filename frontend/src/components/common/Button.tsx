import type { ButtonHTMLAttributes } from "react";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "success";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
  size?: "md" | "sm";
}

const variants: Record<Variant, string> = {
  primary: "bg-brand-500 text-white hover:bg-brand-600",
  secondary: "bg-white text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50",
  danger: "bg-error-500 text-white hover:bg-error-600",
  success: "bg-success-500 text-white hover:bg-success-600",
  ghost: "bg-transparent text-brand-600 hover:bg-brand-50",
};

export function Button({
  variant = "primary",
  loading = false,
  fullWidth = false,
  size = "md",
  className = "",
  disabled,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
        size === "md" ? "min-h-12 px-5 text-base" : "min-h-11 px-4 text-sm"
      } ${fullWidth ? "w-full" : ""} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}
