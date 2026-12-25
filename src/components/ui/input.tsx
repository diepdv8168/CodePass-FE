import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

const fieldBase =
  "w-full rounded-lg border bg-[var(--surface-raised)] text-base sm:text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--accent-solid)]/20 focus:border-[var(--accent-solid)] disabled:cursor-not-allowed disabled:bg-[var(--surface-sunken)]";

const fieldError =
  "border-[var(--status-danger-fg)] focus:border-[var(--status-danger-fg)] focus:ring-red-600/20";

export function Input({ className, hasError = false, ...props }: InputProps) {
  return (
    <input
      className={cn(
        fieldBase,
        "h-9 px-3",
        hasError ? fieldError : "border-[var(--border-strong)]/80",
        className
      )}
      {...props}
    />
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export function Select({ className, hasError = false, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        fieldBase,
        "h-9 px-3 cursor-pointer",
        hasError ? fieldError : "border-[var(--border-strong)]/80",
        className
      )}
      {...props}
    />
  );
}

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export function Textarea({
  className,
  hasError = false,
  ...props
}: TextareaProps) {
  return (
    <textarea
      className={cn(
        fieldBase,
        "px-3 py-2",
        hasError ? fieldError : "border-[var(--border-strong)]/80",
        className
      )}
      {...props}
    />
  );
}
