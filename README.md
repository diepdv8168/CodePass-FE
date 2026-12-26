# CodePass Frontend (Next.js 16 + React 19 + TypeScript + Tailwind CSS)

Giao diện web cho hệ thống nộp và chấm mã nguồn lập trình tự động **CodePass**, kết nối tới Laravel REST API tại `../Code-Pass-Backend`.

---

## 1. Yêu cầu môi trường

- **Node.js** >= 20 (khuyên dùng bản LTS) đi kèm **npm**.
- **CodePass Backend** đã được khởi động tại `http://localhost:8000` (xem chi tiết tại `../Code-Pass-Backend/README.md`).

Kiểm tra nhanh phiên bản Node.js và npm:

```powershell
node -v
npm -v
```

---

## 2. Cài đặt lần đầu & Cấu hình `.env.local`

Mở terminal tại thư mục dự án frontend (`CodePass-FE`):

### Bước 1: Tạo file biến môi trường `.env.local` từ file mẫu

- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env.local
  ```
- **macOS / Linux / Git Bash:**
  ```bash
  cp .env.example .env.local
  ```

Nội dung mặc định trong `.env.local`:

```env
# Đường dẫn REST API của CodePass Backend (không có dấu / ở cuối)
NEXT_PUBLIC_API_URL=http://localhost:8000/api

# Tên ứng dụng hiển thị trên giao diện
NEXT_PUBLIC_APP_NAME=CodePass
```

> Lưu ý: Nếu Backend chạy ở cổng hoặc tên miền khác (không phải `http://localhost:8000`), hãy cập nhật lại `NEXT_PUBLIC_API_URL` tương ứng và khởi động lại server Frontend.

### Bước 2: Cài đặt các gói thư viện

```powershell
npm install
```

---

## 3. Khởi chạy ứng dụng

> Đảm bảo **CodePass Backend** (`http://localhost:8000`) và **Judge0** (`http://localhost:2358`, nếu chấm bài) đã chạy trước.

### Chế độ phát triển (Development)

```powershell
npm run dev
```

Mở trình duyệt tại: **http://localhost:3000**

### Chế độ Production (Build & Chạy bản tối ưu)

```powershell
npm run build
npm run start
```

### Kiểm tra chất lượng mã nguồn (ESLint)

```powershell
npm run lint
```

---

## 4. Tài khoản thử nghiệm

Khi kết nối với Database online dùng chung của nhóm (mật khẩu mặc định: **`123456`**):

| Vai trò | Email | MSSV |
|---|---|---|
| **Quản trị viên (Admin)** | `admin@gmail.com` | — |
| **Giảng viên (Lecturer)** | `gv01@gmail.com` | — |
| **Sinh viên (Student)** | `test01@gmail.com` | `SV2026001` |

> Nếu bạn tự khởi tạo database local mới bằng `php artisan migrate --seed`, hãy xem danh sách tài khoản seed mặc định (`*@codepass.vn`) trong `../Code-Pass-Backend/README.md`.

---

## 5. Cấu trúc thư mục

- `src/types/`: Kiểu dữ liệu TypeScript khớp với Laravel Resources (`api`, `auth`, `course`, `assignment`, `submission`, `upload`, `admin`).
- `src/lib/`: `api-client.ts` (tự động gắn Bearer token và unwrap `TransformResponse`), `token.ts`, `format.ts`, `env.ts`, `cn.ts`.
- `src/services/`: Lớp gọi API theo từng phân hệ (`auth`, `course`, `assignment`, `submission`, `upload`, `admin`).
- `src/contexts/` & `src/hooks/`: `AuthProvider` (`auth-context.tsx`) và hook `useAuth()`.
- `src/components/`:
  - `ui/`: Các thành phần giao diện cơ bản (`button`, `input`, `badge`, `panel`, `pagination`, `feedback`).
  - `layout/`: Khung bố cục `AppShell` và `AuthShell`.
  - `features/`: Thành phần nghiệp vụ theo phân hệ (`courses`, `assignments`, `admin`).
  - `analytics/`: Biểu đồ và thống kê bài nộp (`submission-analytics.tsx`).
- `src/app/`: Các trang theo Next.js App Router:
  - `(auth)`: `/login`, `/register`, `/forgot-password`
  - `(dashboard)`: `/dashboard`, `/courses`, `/courses/[id]`, `/assignments`, `/assignments/[id]`, `/submissions`, `/submissions/[id]`, `/profile`, `/admin`

---

## 6. Xử lý lỗi thường gặp

- **Lỗi không gọi được API / Network Error / CORS:**
  - Kiểm tra Backend đã chạy tại `http://localhost:8000` chưa (mở thử `http://127.0.0.1:8000/swagger`).
  - Kiểm tra `CORS_ALLOWED_ORIGINS` trong `Code-Pass-Backend/.env` đã có `http://localhost:3000` (sau khi sửa `.env` ở Backend, chạy `php artisan config:clear` hoặc restart container Docker).
- **Đã sửa `.env.local` nhưng giao diện không nhận cấu hình mới:**
  - Nhấn `Ctrl + C` để dừng tiến trình đang chạy, sau đó chạy lại `npm run dev`.
- **Cổng `3000` đã có ứng dụng khác sử dụng:**
  - Chạy trên cổng khác bằng lệnh `npx next dev -p 3001`, đồng thời thêm `http://localhost:3001` vào `CORS_ALLOWED_ORIGINS` ở Backend.
