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

type Step = "email" | "otp" | "reset";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmpassword, setConfirmpassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await authService.forgotPassword({ email: email.trim() });
      setInfo(res.message);
      setStep("otp");
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể gửi mã OTP lúc này."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await authService.verifyOtp({
        email: email.trim(),
        otp: otp.trim(),
      });
      setInfo(res.message);
      setStep("reset");
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Mã OTP không hợp lệ hoặc đã hết hạn."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await authService.resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        password,
        confirmpassword,
      });
      setInfo(res.message);
      setTimeout(() => router.push("/login"), 1000);
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Không thể đặt lại mật khẩu."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Khôi phục mật khẩu"
      subtitle="Xác thực qua mã OTP 6 chữ số gửi về email đã đăng ký."
      footer={
        <Link
          href="/login"
          className="font-medium text-[var(--accent)] hover:underline"
        >
          Quay lại trang đăng nhập
        </Link>
      }
    >
      <div className="space-y-4">
        {error ? <AlertBanner tone="danger" message={error} /> : null}
        {info ? <AlertBanner tone="success" message={info} /> : null}

        {step === "email" ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label
                htmlFor="fp-email"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Email tài khoản
              </label>
              <Input
                id="fp-email"
                type="email"
                required
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <Button type="submit" size="lg" loading={loading} className="w-full">
              Gửi mã OTP
            </Button>
          </form>
        ) : null}

        {step === "otp" ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label
                htmlFor="fp-otp"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Mã OTP (6 chữ số)
              </label>
              <Input
                id="fp-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder="Mã OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="mt-1.5 font-mono tracking-widest"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep("email")}
              >
                Đổi email
              </Button>
              <Button type="submit" loading={loading} className="flex-1">
                Xác thực OTP
              </Button>
            </div>
          </form>
        ) : null}

        {step === "reset" ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label
                htmlFor="fp-new-pass"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Mật khẩu mới
              </label>
              <Input
                id="fp-new-pass"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <label
                htmlFor="fp-confirm-pass"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Xác nhận mật khẩu mới
              </label>
              <Input
                id="fp-confirm-pass"
                type="password"
                required
                minLength={6}
                value={confirmpassword}
                onChange={(e) => setConfirmpassword(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <Button type="submit" size="lg" loading={loading} className="w-full">
              Cập nhật mật khẩu
            </Button>
          </form>
        ) : null}
      </div>
    </AuthShell>
  );
}
