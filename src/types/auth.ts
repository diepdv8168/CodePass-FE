export type RoleName = "student" | "lecturer" | "admin";

export interface Role {
  id: number;
  name: RoleName;
  display_name: string;
}

export interface User {
  id: number;
  name: string;
  email?: string;
  student_id?: string | null;
  avatar?: string | null;
  is_active?: boolean;
  locked_at?: string | null;
  role?: Role;
  enrolled_at?: string | null;
  created_at?: string | null;
}

export interface LoginPayload {
  /** Hỗ trợ Email hoặc Mã số sinh viên (MSSV) */
  email: string;
  password: string;
}

export interface LoginResponseData {
  access_token: string;
  token_type: "Bearer";
  user: User;
}

export interface RegisterPayload {
  name: string;
  email: string;
  student_id?: string | null;
  password: string;
  confirmpassword: string;
}

export interface UpdateProfilePayload {
  name?: string;
  avatar?: string | null;
  student_id?: string | null;
}

export interface ChangePasswordPayload {
  current_password: string;
  password: string;
  confirmpassword: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
}

export interface ResetPasswordPayload {
  email: string;
  otp: string;
  password: string;
  confirmpassword: string;
}
