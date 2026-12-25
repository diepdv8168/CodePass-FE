"use client";

import type { FormEvent } from "react";
import { Lock, Search, Unlock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { PaginationMeta } from "@/types/api";
import type { RoleName, User } from "@/types/auth";

interface AdminUsersTabProps {
  currentUserId?: number;
  users: User[];
  usersMeta: PaginationMeta;
  userQuery: string;
  roleFilter: RoleName | "";
  activeFilter: "" | "1" | "0";
  loadingUsers: boolean;
  busyUserId: number | null;
  onQueryChange: (v: string) => void;
  onRoleFilterChange: (v: RoleName | "") => void;
  onActiveFilterChange: (v: "" | "1" | "0") => void;
  onFilterSubmit: (e: FormEvent) => void;
  onRoleChange: (userId: number, role: RoleName) => void;
  onToggleLock: (user: User) => void;
  onPageChange: (page: number) => void;
}

export function AdminUsersTab({
  currentUserId,
  users,
  usersMeta,
  userQuery,
  roleFilter,
  activeFilter,
  loadingUsers,
  busyUserId,
  onQueryChange,
  onRoleFilterChange,
  onActiveFilterChange,
  onFilterSubmit,
  onRoleChange,
  onToggleLock,
  onPageChange,
}: AdminUsersTabProps) {
  return (
    <Panel>
      <PanelHeader
        title="Quản lý tài khoản & phân quyền"
        description="Cấp quyền Giảng viên/Admin hoặc khóa tài khoản vi phạm (tự thu hồi token Sanctum)."
      />
      <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
        <form
          onSubmit={onFilterSubmit}
          className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-muted)]" />
            <Input
              value={userQuery}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Tìm tên, email, MSSV..."
              className="pl-9"
            />
          </div>
          <Select
            value={roleFilter}
            onChange={(e) =>
              onRoleFilterChange(e.target.value as RoleName | "")
            }
            className="sm:w-44 shrink-0"
          >
            <option value="">Tất cả vai trò</option>
            <option value="student">Sinh viên</option>
            <option value="lecturer">Giảng viên</option>
            <option value="admin">Quản trị viên</option>
          </Select>
          <Select
            value={activeFilter}
            onChange={(e) =>
              onActiveFilterChange(e.target.value as "" | "1" | "0")
            }
            className="sm:w-44 shrink-0"
          >
            <option value="">Mọi trạng thái</option>
            <option value="1">Đang hoạt động</option>
            <option value="0">Đã khóa</option>
          </Select>
          <Button
            type="submit"
            variant="secondary"
            loading={loadingUsers}
            className="shrink-0"
          >
            Lọc danh sách
          </Button>
        </form>
      </div>

      {users.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
            title="Không có người dùng phù hợp"
            description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc vai trò."
          />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-sunken)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-4 py-3">Người dùng</th>
                  <th className="w-28 px-3 py-3">MSSV</th>
                  <th className="w-40 px-3 py-3">Vai trò</th>
                  <th className="w-28 px-3 py-3 text-center">Trạng thái</th>
                  <th className="w-28 px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {users.map((u) => {
                  const isSelf = currentUserId === u.id;
                  const busy = busyUserId === u.id;
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-3 align-middle">
                        <p className="truncate font-medium text-[var(--ink-primary)]">
                          {u.name}
                        </p>
                        <p className="truncate text-xs text-[var(--ink-secondary)]">
                          {u.email}
                        </p>
                      </td>
                      <td className="px-3 py-3 align-middle whitespace-nowrap font-mono text-xs text-[var(--ink-secondary)]">
                        {u.student_id || "—"}
                      </td>
                      <td className="px-3 py-3 align-middle">
                        <Select
                          aria-label={`Vai trò của ${u.name}`}
                          value={u.role?.name || "student"}
                          disabled={busy || isSelf}
                          onChange={(e) =>
                            onRoleChange(u.id, e.target.value as RoleName)
                          }
                          className="h-8 w-full text-xs"
                        >
                          <option value="student">Sinh viên</option>
                          <option value="lecturer">Giảng viên</option>
                          <option value="admin">Quản trị viên</option>
                        </Select>
                      </td>
                      <td className="px-3 py-3 align-middle text-center whitespace-nowrap">
                        <Badge tone={u.is_active ? "success" : "danger"}>
                          {u.is_active ? "Hoạt động" : "Đã khóa"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 align-middle text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant={u.is_active ? "danger" : "secondary"}
                          disabled={isSelf}
                          loading={busy}
                          onClick={() => onToggleLock(u)}
                        >
                          {u.is_active ? (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              Khóa
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5" />
                              Mở khóa
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            meta={usersMeta}
            loading={loadingUsers}
            onPageChange={onPageChange}
          />
        </>
      )}
    </Panel>
  );
}
