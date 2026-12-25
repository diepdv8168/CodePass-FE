"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { AlertBanner } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { ApiRequestError } from "@/types/api";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const user = await login({ email: email.trim(), password });
      router.replace(user.role?.name === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setErrorMessage(err.message);
        if (err.errors) {
          setFieldErrors(err.errors);
        }
      } else {
        setErrorMessage("Đã xảy ra lỗi không mong muốn khi đăng nhập.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Đăng nhập CodePass"
      subtitle="Nhập Email hoặc Mã số sinh viên (MSSV) để vào hệ thống."
      footer={
        <>
          Chưa có tài khoản sinh viên?{" "}
          <Link
            href="/register"
            className="font-medium text-[var(--accent-solid)] hover:underline"
          >
            Đăng ký ngay
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage ? (
          <AlertBanner tone="danger" message={errorMessage} />
        ) : null}

        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-[var(--ink-primary)]"
          >
            Email hoặc MSSV
          </label>
          <Input
            id="login-email"
            type="text"
            autoComplete="username"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            hasError={Boolean(fieldErrors.email)}
            className="mt-1.5"
          />
          {fieldErrors.email?.[0] ? (
            <p className="mt-1 text-xs text-[var(--status-danger-fg)]">
              {fieldErrors.email[0]}
            </p>
          ) : null}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-[var(--ink-primary)]"
            >
              Mật khẩu
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[var(--accent-solid)] hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hasError={Boolean(fieldErrors.password)}
            className="mt-1.5"
          />
          {fieldErrors.password?.[0] ? (
            <p className="mt-1 text-xs text-[var(--status-danger-fg)]">
              {fieldErrors.password[0]}
            </p>
          ) : null}
        </div>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Đăng nhập
        </Button>
      </form>
    </AuthShell>
  );
}
