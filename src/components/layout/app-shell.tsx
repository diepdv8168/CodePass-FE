"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Code2,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCog,
  X,
} from "lucide-react";
import { BrandMark } from "./auth-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/cn";

const MAIN_NAV = [
  { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/courses", label: "Khóa học", icon: BookOpen },
  { href: "/assignments", label: "Bài tập", icon: Code2 },
  { href: "/submissions", label: "Bài nộp", icon: FileCheck2 },
];

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Tổng quan",
  "/courses": "Khóa học",
  "/assignments": "Bài tập lập trình",
  "/submissions": "Lịch sử làm bài",
  "/admin": "Quản trị hệ thống",
  "/profile": "Hồ sơ cá nhân",
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, hasRole } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdmin = hasRole("admin");
  const isLecturer = hasRole("lecturer");
  const isStudent = !isAdmin && !isLecturer;

  const visibleMainNav = MAIN_NAV.flatMap((item) => {
    if (item.href !== "/submissions") return [item];
    return [
      {
        ...item,
        label: isStudent ? "Lịch sử làm bài" : "Bài nộp",
      },
    ];
  });

  const studentNav = visibleMainNav.map((item) =>
    item.href === "/dashboard" ? { ...item, label: "Góc học tập" } : item
  );

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  const roleLabel =
    user?.role?.display_name ||
    (user?.role?.name === "lecturer"
      ? "Giảng viên"
      : user?.role?.name === "admin"
        ? "Quản trị viên"
        : "Sinh viên");

  const currentSection = pathname.startsWith("/submissions/")
    ? "Chi tiết bài nộp"
    : pathname === "/submissions"
      ? isStudent
        ? "Lịch sử làm bài"
        : "Bài nộp"
      : pathname === "/dashboard" && isStudent
        ? "Góc học tập"
        : (Object.entries(ROUTE_TITLES).find(
            ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`)
          )?.[1] ?? "CodePass");

  const renderLink = (item: {
    href: string;
    label: string;
    icon: typeof LayoutDashboard;
  }) => {
    const isActive =
      pathname === item.href ||
      (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        className={cn(
          "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-solid)]",
          isActive
            ? "bg-[var(--surface-raised)] text-[var(--accent-solid)] border border-[var(--border-subtle)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            : "text-[var(--ink-secondary)] hover:bg-[var(--surface-raised)]/65 hover:text-[var(--ink-primary)] border border-transparent"
        )}
      >
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  if (isStudent) {
    const initials = (user?.name || "SV")
      .split(" ")
      .filter(Boolean)
      .slice(-2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");

    return (
      <div className="min-h-dvh flex flex-col bg-[var(--surface-canvas)]">
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]/95 backdrop-blur-xs">
          <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-6">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileOpen((prev) => !prev)}
                  aria-label="Mở menu điều hướng"
                  aria-expanded={mobileOpen}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] md:hidden cursor-pointer"
                >
                  {mobileOpen ? (
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Menu className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
                <BrandMark />
              </div>

              <nav
                aria-label="Điều hướng học tập"
                className="hidden md:flex items-center gap-1"
              >
                {studentNav.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" &&
                      pathname.startsWith(`${item.href}/`));
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-solid)]",
                        isActive
                          ? "bg-[var(--accent-tint)] text-[var(--accent-solid)]"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] hover:text-[var(--ink-primary)]"
                      )}
                    >
                      <Icon
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {user ? (
                <Link
                  href="/profile"
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2 py-1 transition-colors hover:bg-[var(--surface-sunken)]",
                    pathname === "/profile" ? "bg-[var(--surface-sunken)]" : ""
                  )}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-tint)] font-mono text-xs font-semibold text-[var(--accent-solid)] border border-[var(--accent-border)]">
                    {initials}
                  </span>
                  <div className="hidden sm:block text-left leading-tight">
                    <p className="text-sm font-medium text-[var(--ink-primary)]">
                      {user.name}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                      {user.student_id || user.email}
                    </p>
                  </div>
                </Link>
              ) : null}

              <Button
                variant="ghost"
                size="sm"
                loading={loggingOut}
                onClick={handleLogout}
                aria-label="Đăng xuất"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </Button>
            </div>
          </div>

          {mobileOpen ? (
            <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-raised)] px-4 py-3 md:hidden">
              <nav aria-label="Điều hướng di động" className="space-y-1">
                {studentNav.map(renderLink)}
                {renderLink({
                  href: "/profile",
                  label: "Hồ sơ cá nhân",
                  icon: UserCog,
                })}
              </nav>
            </div>
          ) : null}
        </header>

        <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--surface-canvas)]">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]/95 backdrop-blur-xs px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-sunken)] lg:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
          <BrandMark />
          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-[var(--border-subtle)] sm:inline-block"
          />
          <span className="hidden truncate text-sm font-medium text-[var(--ink-secondary)] sm:inline">
            {currentSection}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {user ? (
            <Link
              href="/profile"
              className="hidden sm:flex items-center gap-2.5 rounded-lg px-2 py-1 hover:bg-[var(--surface-sunken)] transition-colors"
            >
              <div className="text-right leading-tight">
                <p className="text-sm font-medium text-[var(--ink-primary)]">
                  {user.name}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  {user.student_id ? (
                    <span className="font-mono">{user.student_id}</span>
                  ) : (
                    user.email
                  )}
                </p>
              </div>
              <Badge tone={isAdmin ? "warning" : "accent"}>{roleLabel}</Badge>
            </Link>
          ) : null}

          <Button
            variant="secondary"
            size="sm"
            loading={loggingOut}
            onClick={handleLogout}
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">Đăng xuất</span>
          </Button>
        </div>
      </header>

      <div className="flex flex-1 min-w-0">
        <aside
          className={cn(
            "fixed inset-y-14 left-0 z-20 flex w-60 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--surface-sunken)]/70 px-3 py-4 overflow-y-auto overscroll-contain transition-transform duration-150 lg:static lg:translate-x-0",
            mobileOpen ? "translate-x-0 bg-[var(--surface-sunken)]" : "-translate-x-full"
          )}
        >
          <nav aria-label="Điều hướng chính" className="space-y-5">
            <div className="space-y-1">{visibleMainNav.map(renderLink)}</div>

            {isAdmin ? (
              <div className="space-y-1 border-t border-[var(--border-subtle)] pt-4">
                <p className="px-3 pb-1 text-xs font-medium text-[var(--ink-muted)]">
                  Quản trị
                </p>
                {renderLink({
                  href: "/admin",
                  label: "Quản trị hệ thống",
                  icon: ShieldCheck,
                })}
              </div>
            ) : null}

            <div className="space-y-1 border-t border-[var(--border-subtle)] pt-4">
              <p className="px-3 pb-1 text-xs font-medium text-[var(--ink-muted)]">
                Tài khoản
              </p>
              {renderLink({
                href: "/profile",
                label: "Hồ sơ cá nhân",
                icon: UserCog,
              })}
            </div>
          </nav>
        </aside>

        {mobileOpen ? (
          <div
            className="fixed inset-0 top-14 z-10 bg-slate-950/25 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        ) : null}

        <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
