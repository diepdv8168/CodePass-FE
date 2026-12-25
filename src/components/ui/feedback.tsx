import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-10 text-center",
        className
      )}
    >
      {icon ? (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
          {icon}
        </div>
      ) : null}
      <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
      <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-md bg-[var(--bg-subtle)]",
        className
      )}
    />
  );
}

export function AlertBanner({
  tone = "danger",
  title,
  message,
  className,
}: {
  tone?: "danger" | "success" | "warning" | "info";
  title?: string;
  message: string;
  className?: string;
}) {
  const styles = {
    danger:
      "border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-fg)]",
    success:
      "border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-fg)]",
    warning:
      "border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-fg)]",
    info: "border-blue-200 bg-[var(--accent-soft)] text-[var(--accent)]",
  };

  return (
    <div
      role="alert"
      className={cn(
        "rounded-lg border px-3.5 py-2.5 text-sm",
        styles[tone],
        className
      )}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      <p className={title ? "mt-0.5" : undefined}>{message}</p>
    </div>
  );
}
