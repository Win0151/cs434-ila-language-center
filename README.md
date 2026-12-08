# ILA Language Center - Hệ Thống Quản Lý Trung Tâm Ngoại Ngữ (CS434)

## 1. Thông tin nhóm thực hiện
- **Môn học:** CS 434 - Công cụ & Phương pháp Thiết kế - Quản lý Phần mềm
- **Thành viên:**
  1. Võ Nguyễn Trường Giang - 29211158878
  2. Đặng Thị Kiều Oanh - 29209049428

## 2. Kiến trúc & Tech Stack
- **Backend:** Java 17+ & Spring Boot 3.2.5 (Web, Data JPA, Security + HS256 JWT)
- **Frontend:** HTML5 / CSS3 / Vanilla JS (SPA Dashboard 9 màn hình, hoạt động offline hoàn toàn)
- **Database:** H2 In-Memory (mặc định, tự động nạp dữ liệu mẫu) & MySQL 8+ (XAMPP)
- **Testing & CI/CD:** JUnit 5, MockMvc, Postman Collection, GitHub Actions

## 3. Hướng dẫn chạy nhanh
1. Giải nén và mở thư mục chứa `pom.xml` bằng **IntelliJ IDEA** (hoặc Eclipse / VS Code).
2. Đảm bảo Project SDK là **JDK 17 trở lên** và chờ Maven tải xong thư viện.
3. Chạy file `src/main/java/com/linguacenter/LinguaCenterApplication.java`.
4. Truy cập `http://localhost:8080`:
   - **Admin:** `admin@ila-center.edu.vn` / `123456`
   - **Nhân viên (Staff):** `staff@ila-center.edu.vn` / `123456`
   - **Giảng viên:** `teacher@ila-center.edu.vn` / `123456`
   - **Học viên:** `student@ila-center.edu.vn` / `123456`

- Cap nhat huong dan Git Flow va quy trinh kiem thu CS434
