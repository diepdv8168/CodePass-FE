"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { AlertBanner } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { authService } from "@/services/auth.service";
import { ApiRequestError } from "@/types/api";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmpassword, setConfirmpassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await authService.register({
        name: name.trim(),
        email: email.trim(),
        student_id: studentId.trim() ? studentId.trim() : null,
        password,
        confirmpassword,
      });
      setSuccessMessage(res.message);
      setTimeout(() => {
        router.push("/login");
      }, 900);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setErrorMessage(err.message);
        if (err.errors) {
          setFieldErrors(err.errors);
        }
      } else {
        setErrorMessage("Không thể đăng ký tài khoản. Vui lòng thử lại.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Đăng ký tài khoản sinh viên"
      subtitle="Tài khoản đăng ký mới được cấp mặc định vai trò Sinh viên."
      footer={
        <>
          Đã có tài khoản?{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Quay lại đăng nhập
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage ? (
          <AlertBanner tone="danger" message={errorMessage} />
        ) : null}
        {successMessage ? (
          <AlertBanner tone="success" message={successMessage} />
        ) : null}

        <div>
          <label
            htmlFor="reg-name"
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Họ và tên
          </label>
          <Input
            id="reg-name"
            type="text"
            required
            placeholder="Họ và tên"
            value={name}
            onChange={(e) => setName(e.target.value)}
            hasError={Boolean(fieldErrors.name)}
            className="mt-1.5"
          />
          {fieldErrors.name?.[0] ? (
            <p className="mt-1 text-xs text-[var(--danger-fg)]">
              {fieldErrors.name[0]}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reg-email"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Email
            </label>
            <Input
              id="reg-email"
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              hasError={Boolean(fieldErrors.email)}
              className="mt-1.5"
            />
            {fieldErrors.email?.[0] ? (
              <p className="mt-1 text-xs text-[var(--danger-fg)]">
                {fieldErrors.email[0]}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="reg-mssv"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Mã số sinh viên (tùy chọn)
            </label>
            <Input
              id="reg-mssv"
              type="text"
              maxLength={20}
              placeholder="MSSV"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              hasError={Boolean(fieldErrors.student_id)}
              className="mt-1.5 font-mono"
            />
            {fieldErrors.student_id?.[0] ? (
              <p className="mt-1 text-xs text-[var(--danger-fg)]">
                {fieldErrors.student_id[0]}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Mật khẩu (tối thiểu 6 ký tự)
          </label>
          <Input
            id="reg-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hasError={Boolean(fieldErrors.password)}
            className="mt-1.5"
          />
          {fieldErrors.password?.[0] ? (
            <p className="mt-1 text-xs text-[var(--danger-fg)]">
              {fieldErrors.password[0]}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="reg-confirm"
            className="block text-sm font-medium text-[var(--text-primary)]"
          >
            Xác nhận mật khẩu
          </label>
          <Input
            id="reg-confirm"
            type="password"
            required
            minLength={6}
            value={confirmpassword}
            onChange={(e) => setConfirmpassword(e.target.value)}
            hasError={Boolean(fieldErrors.confirmpassword)}
            className="mt-1.5"
          />
          {fieldErrors.confirmpassword?.[0] ? (
            <p className="mt-1 text-xs text-[var(--danger-fg)]">
              {fieldErrors.confirmpassword[0]}
            </p>
          ) : null}
        </div>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Tạo tài khoản
        </Button>
      </form>
    </AuthShell>
  );
}
