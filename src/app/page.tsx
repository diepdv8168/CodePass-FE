"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CheckCircle2, Code2, ShieldCheck, Trophy } from "lucide-react";
import { BrandMark } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--surface-canvas)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandMark />
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="md">
                Đăng nhập
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="primary" size="md">
                Đăng ký sinh viên
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <h1 className="text-3xl font-semibold tracking-[-0.02em] leading-[1.18] text-[var(--ink-primary)] sm:text-4xl">
                Hệ thống nộp bài và chấm mã nguồn tự động cho lớp học lập trình
              </h1>
              <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[var(--ink-secondary)]">
                CodePass kết nối trực tiếp với Laravel API và sandbox Judge0:
                quản lý khóa học theo mã mời, chấm điểm bất đồng bộ từng test
                case công khai hoặc ẩn, cập nhật bảng xếp hạng theo bài và theo
                lớp.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/login">
                  <Button size="lg">Vào không gian làm việc</Button>
                </Link>
                <Link href="/register">
                  <Button variant="secondary" size="lg">
                    Tạo tài khoản sinh viên
                  </Button>
                </Link>
              </div>

              <dl className="mt-10 grid gap-5 border-t border-[var(--border-subtle)] pt-7 sm:grid-cols-2">
                <div className="flex gap-3">
                  <BookOpen
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-solid)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-sm font-semibold text-[var(--ink-primary)]">
                      Lớp học phần & Mã mời
                    </dt>
                    <dd className="mt-1 text-sm text-[var(--ink-secondary)]">
                      Ghi danh bằng mã 8 ký tự có giới hạn lượt và thời hạn.
                    </dd>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Code2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-solid)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-sm font-semibold text-[var(--ink-primary)]">
                      Chấm tự động Judge0
                    </dt>
                    <dd className="mt-1 text-sm text-[var(--ink-secondary)]">
                      Xếp hàng chấm bất đồng bộ, đo thời gian chạy và bộ nhớ.
                    </dd>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Trophy
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-solid)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-sm font-semibold text-[var(--ink-primary)]">
                      Bảng xếp hạng trực tiếp
                    </dt>
                    <dd className="mt-1 text-sm text-[var(--ink-secondary)]">
                      Xếp hạng theo bài tập và tổng điểm lớp học, hỗ trợ lọc top.
                    </dd>
                  </div>
                </div>

                <div className="flex gap-3">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-solid)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-sm font-semibold text-[var(--ink-primary)]">
                      Quản trị & Giám sát
                    </dt>
                    <dd className="mt-1 text-sm text-[var(--ink-secondary)]">
                      Phân quyền 3 vai trò, thống kê theo ngày và cấu hình Judge0.
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6">
              <div className="surface-code rounded-xl overflow-hidden shadow-[var(--shadow-floating)]">
                <div className="flex items-center justify-between border-b border-[var(--border-code)] bg-[var(--surface-code-chrome)] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-mono text-[var(--ink-code-muted)]">
                    <span>solution.cpp</span>
                    <span>·</span>
                    <span>C++ (GCC 9.2.0)</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--status-success-fg)] tabular-nums">
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                    Accepted · 100/100
                  </span>
                </div>

                <div className="grid grid-cols-[2.5rem_1fr] bg-[var(--surface-code)] font-mono text-xs leading-6">
                  <div
                    aria-hidden="true"
                    className="select-none border-r border-[var(--border-subtle)] bg-[var(--surface-code-gutter)] py-4 pr-3 text-right text-[var(--ink-code-muted)] tabular-nums"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <div key={n}>{n}</div>
                    ))}
                  </div>
                  <pre className="overflow-x-auto px-4 py-4 text-[var(--ink-on-code)]">{`#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long a, b;
    if (cin >> a >> b) cout << a + b << '\\n';
    return 0;
}`}</pre>
                </div>

                <div className="border-t border-[var(--border-code)] bg-[var(--surface-code-chrome)] px-4 py-3 text-xs">
                  <div className="flex items-center justify-between text-[var(--ink-secondary)]">
                    <span>Test 1 · Mẫu</span>
                    <span className="font-mono tabular-nums text-[var(--status-success-fg)]">
                      Passed · 0.004s · 3,120 KB
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[var(--ink-secondary)]">
                    <span>Test 2 · Ẩn</span>
                    <span className="font-mono tabular-nums text-[var(--status-success-fg)]">
                      Passed · 0.008s · 3,240 KB
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[var(--ink-secondary)]">
                    <span>Test 3 · Ẩn</span>
                    <span className="font-mono tabular-nums text-[var(--status-success-fg)]">
                      Passed · 0.011s · 3,244 KB
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
