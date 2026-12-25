"use client";

import type { FormEvent } from "react";
import { Activity, RefreshCw, Server } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { Judge0MonitorReport, Judge0Settings } from "@/types/admin";
import type { Judge0Status } from "@/types/submission";

interface AdminJudge0TabProps {
  monitor: Judge0MonitorReport | null;
  judge0Settings: Judge0Settings | null;
  judge0Statuses: Judge0Status[];
  refreshingMonitor: boolean;
  savingConfig: boolean;
  onRefreshMonitor: () => void;
  onSettingsChange: (next: Judge0Settings) => void;
  onSaveConfig: (e: FormEvent) => void;
}

export function AdminJudge0Tab({
  monitor,
  judge0Settings,
  judge0Statuses,
  refreshingMonitor,
  savingConfig,
  onRefreshMonitor,
  onSettingsChange,
  onSaveConfig,
}: AdminJudge0TabProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-5">
        <Panel>
          <PanelHeader
            title="Giám sát Judge0 & Queue"
            actions={
              <Button
                size="sm"
                variant="secondary"
                loading={refreshingMonitor}
                onClick={onRefreshMonitor}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Làm mới
              </Button>
            }
          />
          <div className="space-y-4 p-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[var(--ink-secondary)]">
                <Server className="h-4 w-4" strokeWidth={1.75} />
                Trạng thái Judge0
              </span>
              <Badge tone={monitor?.online ? "success" : "danger"}>
                {monitor?.online ? "Online" : "Offline"}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--ink-secondary)]">Endpoint</span>
              <span className="font-mono text-xs text-[var(--ink-primary)]">
                {monitor?.url || "—"}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[var(--ink-secondary)]">
                <Activity className="h-4 w-4" strokeWidth={1.75} />
                Độ trễ phản hồi
              </span>
              <span className="font-mono text-xs tabular-nums text-[var(--ink-primary)]">
                {monitor?.latency_ms !== null &&
                monitor?.latency_ms !== undefined
                  ? `${monitor.latency_ms} ms`
                  : "—"}
              </span>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                Hàng đợi Laravel ({monitor?.laravel_queue.connection || "database"})
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 p-3">
                  <p className="text-xs text-[var(--ink-muted)]">
                    Pending jobs
                  </p>
                  <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--ink-primary)]">
                    {monitor?.laravel_queue.pending_jobs ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 p-3">
                  <p className="text-xs text-[var(--ink-muted)]">Failed jobs</p>
                  <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--status-danger-fg)]">
                    {monitor?.laravel_queue.failed_jobs ?? 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <div className="space-y-6 lg:col-span-7">
        <Panel>
          <PanelHeader
            title="Cấu hình thông số Judge0"
            description="Lưu trực tiếp vào bảng system_settings của backend."
          />
          {judge0Settings ? (
            <form onSubmit={onSaveConfig} className="space-y-4 p-5">
              <div>
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Judge0 API URL
                </label>
                <Input
                  type="url"
                  required
                  value={judge0Settings.judge0_api_url}
                  onChange={(e) =>
                    onSettingsChange({
                      ...judge0Settings,
                      judge0_api_url: e.target.value,
                    })
                  }
                  className="mt-1.5 font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Judge0 API Key (tùy chọn)
                </label>
                <Input
                  type="text"
                  value={judge0Settings.judge0_api_key ?? ""}
                  onChange={(e) =>
                    onSettingsChange({
                      ...judge0Settings,
                      judge0_api_key: e.target.value,
                    })
                  }
                  placeholder="API Key (nếu có)"
                  className="mt-1.5 font-mono"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    CPU Time Limit mặc định (ms)
                  </label>
                  <Input
                    type="number"
                    min={100}
                    max={15000}
                    required
                    value={judge0Settings.default_cpu_time_limit}
                    onChange={(e) =>
                      onSettingsChange({
                        ...judge0Settings,
                        default_cpu_time_limit: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    Memory Limit mặc định (KB)
                  </label>
                  <Input
                    type="number"
                    min={16384}
                    max={512000}
                    required
                    value={judge0Settings.default_memory_limit}
                    onChange={(e) =>
                      onSettingsChange({
                        ...judge0Settings,
                        default_memory_limit: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    Batch size tối đa
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={judge0Settings.max_submission_batch_size}
                    onChange={(e) =>
                      onSettingsChange({
                        ...judge0Settings,
                        max_submission_batch_size: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    Polling attempts
                  </label>
                  <Input
                    type="number"
                    min={5}
                    max={60}
                    required
                    value={judge0Settings.polling_max_attempts}
                    onChange={(e) =>
                      onSettingsChange({
                        ...judge0Settings,
                        polling_max_attempts: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--ink-primary)]">
                    Polling interval (ms)
                  </label>
                  <Input
                    type="number"
                    min={100}
                    max={2000}
                    required
                    value={judge0Settings.polling_interval_ms}
                    onChange={(e) =>
                      onSettingsChange({
                        ...judge0Settings,
                        polling_interval_ms: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 font-mono tabular-nums"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[var(--ink-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(judge0Settings.enable_per_process_limits)}
                  onChange={(e) =>
                    onSettingsChange({
                      ...judge0Settings,
                      enable_per_process_limits: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-solid)]"
                />
                <span>
                  Bật giới hạn tài nguyên theo tiến trình (per-process limits)
                </span>
              </label>

              <div className="flex justify-end pt-2">
                <Button type="submit" loading={savingConfig}>
                  Lưu cấu hình Judge0
                </Button>
              </div>
            </form>
          ) : (
            <div className="p-6">
              <EmptyState
                title="Chưa tải được cấu hình Judge0"
                description="Kiểm tra lại kết nối tới backend Laravel."
              />
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            title="Bảng mã trạng thái Judge0"
            description="Danh sách mã trạng thái chấm bài trả về trực tiếp từ Judge0 API (/api/judge0/statuses)."
          />
          {judge0Statuses.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Chưa có dữ liệu trạng thái"
                description="Nhấn làm mới trạng thái hoặc kiểm tra kết nối Judge0."
              />
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 p-5">
              {judge0Statuses.map((st) => (
                <div
                  key={st.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)]/45 px-3 py-1.5 text-xs"
                >
                  <span className="font-mono font-semibold tabular-nums text-[var(--accent-solid)]">
                    {st.id}
                  </span>
                  <span className="text-[var(--ink-primary)]">
                    {st.description}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
