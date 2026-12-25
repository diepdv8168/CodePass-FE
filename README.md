# CodePass Frontend

Khung giao diện **Next.js (App Router) + React + TypeScript + Tailwind CSS** cho đồ án **CodePass** (tương ứng với Laravel REST API tại `../Code-Pass-Backend`).

## Khởi chạy nhanh

```bash
cp .env.example .env.local
npm install
npm run dev
```

Mở `http://localhost:3000` (đảm bảo `Code-Pass-Backend` đang chạy tại `http://localhost:8000` và `CORS_ALLOWED_ORIGINS` có `http://localhost:3000`).

## Cấu trúc thư mục

- `src/types/`: TypeScript models khớp với Laravel Resources (`User`, `Course`, `Assignment`, `TestCase`, `Submission`, `SubmissionResult`, `CourseInvitation`, `ApiSuccessEnvelope`).
- `src/lib/`: `api-client.ts` (tự gắn Bearer token và unwrap `TransformResponse`), `token.ts`, `format.ts`, `env.ts`, `cn.ts`.
- `src/services/`: Dịch vụ gọi API theo từng phân hệ (`auth`, `course`, `assignment`, `submission`, `upload`).
- `src/contexts/` & `src/hooks/`: `AuthProvider` và `useAuth()`.
- `src/components/`: UI primitives (`button`, `input`, `badge`, `panel`, `feedback`) và layout shells (`AppShell`, `AuthShell`).
- `src/app/`:
  - `(auth)`: `/login`, `/register`, `/forgot-password`
  - `(dashboard)`: `/dashboard`, `/courses`, `/courses/[id]`, `/assignments`, `/assignments/[id]`, `/submissions`, `/submissions/[id]`, `/profile`

## Agent Skills đã cài đặt (`.agents/skills/`)

- `frontend-design` (`anthropics/skills`) — thiết kế giao diện có chủ đích, tránh rập khuôn AI.
- `impeccable` (`pbakaus/impeccable`) — quy chuẩn Operate-mode, typography, hierarchy, audit & polish.
- `vercel-react-best-practices` (`vercel-labs/agent-skills`) — tối ưu React & Next.js.
- `web-design-guidelines` (`vercel-labs/agent-skills`) — chuẩn UX, tương tác & accessibility.
