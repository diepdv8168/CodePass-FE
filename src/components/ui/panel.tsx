import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Panel({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "surface-raised rounded-xl overflow-hidden",
        className
      )}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 border-b border-[var(--border-subtle)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold leading-snug text-[var(--ink-primary)]">
          {title}
        </h2>
        {description ? (
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: TabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  // Concentric radius: outer rounded-xl (12px) with p-1 (4px) around inner rounded-lg (8px)
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-sunken)] p-1",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-solid)]",
              active
                ? "bg-[var(--surface-raised)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined ? (
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums",
                  active
                    ? "bg-[var(--accent-tint)] text-[var(--accent-solid)]"
                    : "bg-[var(--surface-raised)]/80 text-[var(--ink-muted)]"
                )}
              >
                {opt.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
