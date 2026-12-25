import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import type { PaginationMeta } from "@/types/api";

type PageItem = number | "ellipsis-left" | "ellipsis-right";

function buildPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages = new Set<number>([1, 2, total - 1, total]);

  if (current <= 3) {
    pages.add(3);
    pages.add(4);
  } else if (current >= total - 2) {
    pages.add(total - 2);
    pages.add(total - 3);
  } else {
    pages.add(current - 1);
    pages.add(current);
    pages.add(current + 1);
  }

  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);

  const items: PageItem[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const page = sorted[i];
    if (i > 0) {
      const prev = sorted[i - 1];
      if (page - prev === 2) {
        items.push(prev + 1);
      } else if (page - prev > 2) {
        items.push(i === 1 ? "ellipsis-left" : "ellipsis-right");
      }
    }
    items.push(page);
  }

  return items;
}

export function Pagination({
  meta,
  onPageChange,
  loading = false,
  itemLabel = "bản ghi",
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  loading?: boolean;
  itemLabel?: string;
}) {
  const from =
    meta.total === 0 ? 0 : (meta.current_page - 1) * meta.per_page + 1;
  const to = Math.min(meta.current_page * meta.per_page, meta.total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-3 text-xs text-[var(--ink-secondary)]">
      <span className="tabular-nums">
        Hiển thị{" "}
        <strong className="font-medium text-[var(--ink-primary)]">
          {from}–{to}
        </strong>{" "}
        trong tổng số{" "}
        <strong className="font-medium text-[var(--ink-primary)]">
          {meta.total}
        </strong>{" "}
        {itemLabel}
      </span>

      {meta.total_pages > 1 ? (
        <nav aria-label="Phân trang" className="flex items-center gap-1">
          <button
            type="button"
            disabled={loading || meta.current_page <= 1}
            aria-label="Trang trước"
            onClick={() => onPageChange(meta.current_page - 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-solid)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
          </button>

          {buildPageItems(meta.current_page, meta.total_pages).map((item) => {
            if (typeof item !== "number") {
              return (
                <span
                  key={item}
                  aria-hidden="true"
                  className="inline-flex h-8 min-w-7 items-center justify-center text-[var(--ink-muted)] select-none"
                >
                  …
                </span>
              );
            }

            const isActive = item === meta.current_page;
            return (
              <button
                key={item}
                type="button"
                disabled={loading || isActive}
                aria-current={isActive ? "page" : undefined}
                aria-label={`Trang ${item}`}
                onClick={() => onPageChange(item)}
                className={cn(
                  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 font-mono text-xs tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-solid)]",
                  isActive
                    ? "border-[var(--accent-solid)] bg-[var(--accent-solid)] font-semibold text-white"
                    : "border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-55"
                )}
              >
                {item}
              </button>
            );
          })}

          <button
            type="button"
            disabled={loading || meta.current_page >= meta.total_pages}
            aria-label="Trang sau"
            onClick={() => onPageChange(meta.current_page + 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-solid)]"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </nav>
      ) : null}
    </div>
  );
}
