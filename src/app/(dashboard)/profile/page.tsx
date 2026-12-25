"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Upload, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertBanner } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { useAuth } from "@/hooks/use-auth";
import { authService } from "@/services/auth.service";
import { uploadService } from "@/services/upload.service";
import { ApiRequestError } from "@/types/api";

export default function ProfilePage() {
  const { user, setUser, hasRole } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(user?.name || "");
  const [studentId, setStudentId] = useState(user?.student_id || "");
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [passErr, setPassErr] = useState<string | null>(null);

  const handleUploadAvatar = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProfileErr(null);
    setProfileMsg(null);
    setUploadingAvatar(true);

    try {
      const uploaded = await uploadService.uploadSingle(file, "avatars");
      setAvatar(uploaded.file.url);
      setProfileMsg(
        `${uploaded.message} Nhấn "Lưu thay đổi" để áp dụng ảnh đại diện mới.`
      );
    } catch (err) {
      setProfileErr(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể tải ảnh đại diện lên máy chủ."
      );
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        name: name.trim(),
        avatar: avatar.trim() || null,
        ...(hasRole("student")
          ? { student_id: studentId.trim() || null }
          : {}),
      });
      setUser(res.user);
      setProfileMsg(res.message);
    } catch (err) {
      setProfileErr(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể cập nhật hồ sơ."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    setPassErr(null);
    setSavingPass(true);
    try {
      const res = await authService.changePassword({
        current_password: currentPassword,
        password: newPassword,
        confirmpassword: confirmPassword,
      });
      setPassMsg(res.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPassErr(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể đổi mật khẩu."
      );
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Hồ sơ cá nhân
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Cập nhật thông tin tài khoản, ảnh đại diện và bảo mật mật khẩu đăng nhập.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Thông tin tài khoản"
            description={user?.email || ""}
          />
          <form onSubmit={handleUpdateProfile} className="space-y-4 p-5">
            {profileErr ? (
              <AlertBanner tone="danger" message={profileErr} />
            ) : null}
            {profileMsg ? (
              <AlertBanner tone="success" message={profileMsg} />
            ) : null}

            <div className="flex items-center gap-4">
              {avatar ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatar}
                  alt={name || "Ảnh đại diện"}
                  className="h-14 w-14 shrink-0 rounded-full object-cover outline-1 -outline-offset-1 outline-black/10"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-sunken)] text-[var(--ink-muted)]">
                  <UserIcon className="h-6 w-6" strokeWidth={1.75} />
                </div>
              )}

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                    onChange={handleUploadAvatar}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={uploadingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Tải ảnh lên
                  </Button>
                  {avatar ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setAvatar("")}
                    >
                      Gỡ ảnh
                    </Button>
                  ) : null}
                </div>
                <p className="text-xs text-[var(--ink-muted)]">
                  Hỗ trợ JPG, PNG, WEBP, GIF, SVG tối đa 5MB.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Họ và tên
              </label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5"
              />
            </div>

            {hasRole("student") ? (
              <div>
                <label className="block text-sm font-medium text-[var(--ink-primary)]">
                  Mã số sinh viên
                </label>
                <Input
                  maxLength={20}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="mt-1.5 font-mono"
                />
              </div>
            ) : null}

            <div>
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                URL ảnh đại diện (tùy chọn)
              </label>
              <Input
                type="url"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="URL ảnh đại diện"
                className="mt-1.5 font-mono text-xs"
              />
            </div>

            <Button type="submit" loading={savingProfile}>
              Lưu thay đổi
            </Button>
          </form>
        </Panel>

        <Panel>
          <PanelHeader
            title="Đổi mật khẩu"
            description="Sau khi đổi mật khẩu, các phiên đăng nhập trên thiết bị khác sẽ bị thu hồi."
          />
          <form onSubmit={handleChangePassword} className="space-y-4 p-5">
            {passErr ? <AlertBanner tone="danger" message={passErr} /> : null}
            {passMsg ? <AlertBanner tone="success" message={passMsg} /> : null}

            <div>
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Mật khẩu hiện tại
              </label>
              <Input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Mật khẩu mới (tối thiểu 6 ký tự)
              </label>
              <Input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                Xác nhận mật khẩu mới
              </label>
              <Input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <Button type="submit" loading={savingPass}>
              Đổi mật khẩu
            </Button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
