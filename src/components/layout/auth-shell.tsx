import Link from "next/link";
import type { ReactNode } from "react";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-md"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--text-primary)] text-white">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M8 7L3 12L8 17"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 14.5L15 17L21 9.5"
            stroke="#60A5FA"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact ? (
        <span className="text-base font-semibold tracking-tight">CodePass</span>
      ) : null}
    </Link>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col justify-center bg-[var(--bg-canvas)] px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6">
          <BrandMark />
        </div>

        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 sm:p-7">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {subtitle}
          </p>

          <div className="mt-6">{children}</div>
        </div>

        {footer ? (
          <div className="mt-5 text-center text-sm text-[var(--text-secondary)]">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
