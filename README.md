# MedCare HMS — Hệ thống Quản lý Phòng khám & Đặt lịch Khám Bệnh Thông Minh

Nền tảng quản lý phòng khám đa khoa, đặt lịch khám trực tuyến chống trùng giờ theo thời gian thực và quản lý hồ sơ bệnh án điện tử (**EMR**) kèm đơn thuốc có thể in trực tiếp.

## Kiến trúc & Công nghệ

| Thành phần | Công nghệ | Cổng |
|---|---|---|
| **Backend API** | Java 21, Spring Boot 3.2.5, Spring Security (JWT + RBAC), Spring Data JPA, Flyway | `8084` |
| **Cơ sở dữ liệu** | Microsoft SQL Server 2025 (`medcare_hms`, `Vietnamese_100_CI_AS_SC_UTF8`) | `1433` |
| **Frontend Web** | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios, Lucide Icons | `5177` |
| **Kiểm thử** | Spring Boot MockMvc Integration Test (`mvn test`) + Playwright E2E (`npx playwright test`) | — |

## Phân hệ chức năng chính

1. **Cổng thông tin Y tế & Danh bạ Chuyên khoa (`/`, `/doctors`)**
   - 6 chuyên khoa trọng điểm (Nội tổng quát, Tim mạch, Nhi khoa, Da liễu, Tai Mũi Họng, Cơ Xương Khớp) với phí khám niêm yết VND.
   - 6 bác sĩ giàu kinh nghiệm, lọc nhanh theo chuyên khoa hoặc từ khóa.
2. **Đặt lịch Khám Thông minh (`/book/:doctorId`)**
   - Chọn ngày khám, kiểm tra khung giờ trống theo thời gian thực từ SQL Server.
   - Khóa tự động các khung giờ đã kín (bảo vệ cả ở tầng ứng dụng lẫn chỉ mục duy nhất có lọc `UX_appointments_doctor_slot_active` trong SQL Server) và cấp mã đặt lịch `MC-YYYYMMDD-XXXX`.
3. **Hồ sơ Bệnh nhân (`/patient`)**
   - Theo dõi lịch hẹn theo trạng thái (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`), hủy lịch hẹn để giải phóng khung giờ.
   - Xem lịch sử hồ sơ bệnh án điện tử (EMR) và **In đơn thuốc** chuẩn mẫu phiếu khám.
4. **Bàn làm việc Bác sĩ (`/doctor`)**
   - Quản lý hàng đợi bệnh nhân theo lịch khám, xác nhận lịch hẹn.
   - Lập hồ sơ bệnh án điện tử (chẩn đoán, ghi chú lâm sàng, lịch tái khám) và kê đơn thuốc có cấu trúc (tự động chuyển lịch hẹn sang `COMPLETED`).
5. **Trung tâm Điều hành Phòng khám (`/admin`)**
   - Bảng điều khiển KPI tổng quan: số bệnh nhân, bác sĩ, phân bổ trạng thái lịch hẹn, doanh thu thực thu & dự kiến (VND) theo chuyên khoa.
   - Quản lý danh sách tài khoản (khóa/mở khóa), tạo mới hồ sơ bác sĩ và theo dõi nhật ký kiểm toán (**Audit Logs**).

## Tiêu chuẩn Bảo mật

- Mã hóa mật khẩu **BCrypt cost 12** và chính sách mật khẩu mạnh (tối thiểu 8 ký tự gồm chữ hoa, chữ thường, chữ số, ký tự đặc biệt).
- Xác thực **JWT (HS256)** phi trạng thái kết hợp phân quyền **RBAC** (`PATIENT`, `DOCTOR`, `ADMIN`) qua `@EnableMethodSecurity`.
- Bảo vệ HTTP Security Headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Content-Security-Policy`, `Permissions-Policy`).
- Không lưu thông tin nhạy cảm trong mã nguồn Git (cấu hình qua tệp `.env` được bỏ qua trong `.gitignore`), không có nút đăng nhập nhanh bỏ qua mật khẩu trên giao diện.

## Cấu trúc Cơ sở dữ liệu (`medcare_hms`)

- **Bảng chính (Flyway `V1__init_medcare_schema.sql`)**: `users`, `specialties`, `doctors`, `appointments`, `medical_records`, `audit_logs`.
- **Views quản trị SSMS (`V2__medcare_views.sql` & `D:\many-db\03_medcare_hms\medcare_hms_schema.sql`)**: `vw_doctor_directory`, `vw_appointment_schedule`, `vw_clinic_revenue_by_specialty`.

## Hướng dẫn Cài đặt & Khởi chạy

1. Tạo tệp `.env` ở thư mục gốc dựa theo mẫu `.env.example` và điền thông tin SQL Server, `JWT_SECRET` cùng mật khẩu khởi tạo.
2. Đảm bảo database `medcare_hms` tồn tại trên SQL Server (`localhost:1433`).
3. Khởi chạy Backend (cổng `8084`):
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
4. Khởi chạy Frontend (cổng `5177`):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
5. Kiểm thử tự động:
   - Backend Integration Test: `cd backend; .\mvnw.cmd test`
   - Frontend Production Build: `cd frontend; npm run build`
   - Playwright E2E (khi BE 8084 & FE 5177 đang chạy): `cd frontend; npm run test:e2e`
