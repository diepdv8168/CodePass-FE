"use client";

import type { FormEvent } from "react";
import { KeyRound, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { formatDateTime } from "@/lib/format";
import type { CourseInvitation } from "@/types/course";

interface CourseInvitationsTabProps {
  invitations: CourseInvitation[];
  invMaxUses: string;
  invExpiresAt: string;
  generating: boolean;
  onMaxUsesChange: (v: string) => void;
  onExpiresAtChange: (v: string) => void;
  onGenerate: (e: FormEvent) => void;
  onDeactivate: (invitationId: number) => void;
}

export function CourseInvitationsTab({
  invitations,
  invMaxUses,
  invExpiresAt,
  generating,
  onMaxUsesChange,
  onExpiresAtChange,
  onGenerate,
  onDeactivate,
}: CourseInvitationsTabProps) {
  return (
    <Panel>
      <PanelHeader
        title="Mã mời tham gia lớp"
        description="Có thể giới hạn số lượt dùng tối đa và thời hạn hết hiệu lực."
      />
      <form
        onSubmit={onGenerate}
        className="flex flex-col gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/40 px-5 py-4 sm:flex-row sm:items-end"
      >
        <div className="sm:w-44">
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            Số lượt tối đa (tùy chọn)
          </label>
          <Input
            type="number"
            min={1}
            value={invMaxUses}
            onChange={(e) => onMaxUsesChange(e.target.value)}
            placeholder="Không giới hạn"
            className="mt-1 font-mono tabular-nums"
          />
        </div>
        <div className="sm:w-56">
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            Hết hạn vào (tùy chọn)
          </label>
          <Input
            type="datetime-local"
            value={invExpiresAt}
            onChange={(e) => onExpiresAtChange(e.target.value)}
            className="mt-1"
          />
        </div>
        <Button type="submit" loading={generating}>
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Phát hành mã mời
        </Button>
      </form>

      {invitations.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={<KeyRound className="h-5 w-5" strokeWidth={1.75} />}
            title="Chưa có mã mời nào"
            description="Điền tùy chọn (nếu cần) rồi nhấn Phát hành mã mời."
          />
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {invitations.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
            >
              <div>
                <p className="font-mono text-sm font-semibold tracking-wider text-[var(--ink-primary)]">
                  {inv.code}
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Đã dùng:{" "}
                  <span className="font-mono tabular-nums">
                    {inv.uses_count}
                    {inv.max_uses ? `/${inv.max_uses}` : ""}
                  </span>
                  {inv.expires_at
                    ? ` · Hết hạn: ${formatDateTime(inv.expires_at)}`
                    : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge tone={inv.is_valid ? "success" : "neutral"}>
                  {inv.is_valid ? "Còn hiệu lực" : "Đã khóa / Hết hạn"}
                </Badge>
                {inv.is_active ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onDeactivate(inv.id)}
                  >
                    Vô hiệu hóa
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
