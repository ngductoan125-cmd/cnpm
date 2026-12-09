# ShoeStore — Web bán giày (CNPM Final Project)

Ứng dụng web bán giày dựng bằng **Node.js + Express + EJS + SQLite**, kiểm thử bằng **Jest**, triển khai theo mô hình **Scrum** (3 sprint, tag `v0.1` / `v0.2` / `v1.0`).

## Tính năng (theo MoSCoW trong `docs/01_process_model_and_backlog.md`)

| Mã | Chức năng | Trạng thái |
| --- | --- | --- |
| US01 | Đăng ký / đăng nhập / đăng xuất (bcrypt, session 30 phút) | ✅ |
| US02 | Xem, tìm, lọc giày theo hãng, giá, size | ✅ |
| US03 | Chi tiết giày, size còn hàng | ✅ |
| US04 | Giỏ hàng (thêm, sửa số lượng, xoá) | ✅ |
| US05 | Đặt hàng COD, trừ tồn kho trong transaction | ✅ |
| US06 | Quản trị sản phẩm và tồn kho theo size | ✅ |
| US07 | Quản trị xem đơn và chuyển trạng thái | ✅ |
| US08 | Lịch sử đơn, huỷ đơn chưa giao | ✅ |
| US09 | Thống kê doanh thu cho admin | ✅ |

## Chạy nhanh

```bash
npm install
npm run seed      # tạo dữ liệu mẫu (giày, size, tài khoản demo)
npm start         # http://localhost:3000
npm test          # Jest + coverage
```

Tài khoản demo: `admin@shoestore.vn` / `Admin@123` (admin) và `customer@shoestore.vn` / `Customer@123` (khách).

## Cấu trúc

```
src/
  controllers/   nhận request, trả response
  services/      nghiệp vụ (AuthService, ProductService, OrderService)
  repositories/  truy vấn SQLite
  models/        User, Product, ProductVariant, Cart, CartItem, Order, OrderItem
  routes/        REST API + view routes
  views/         EJS templates
tests/           unit + integration tests (Jest, supertest)
docs/            báo cáo 4 chương (SRS, UML, kiểm thử, CI/CD)
```

## Mốc phát triển

| Tag | Sprint | Nội dung |
| --- | --- | --- |
| `v0.1` | Sprint 1 | US01, US02, US03 — đăng nhập, danh mục, chi tiết sản phẩm |
| `v0.2` | Sprint 2 | US04, US05, US06, US07 — giỏ hàng, đặt hàng, quản trị |
| `v1.0` | Sprint 3 | US08, US09 — lịch sử đơn, thống kê; CI/CD và báo cáo |

Quy trình Git: `main` (phát hành) ← `develop` (tích hợp) ← `feature/*`; mỗi tính năng vào `develop` qua pull request có review chéo.

## Nhóm

| TV | Vai trò | Phần phụ trách |
| --- | --- | --- |
| TV1 | Scrum Master + DevOps | Git, CI, deploy, tag, Chương 1 |
| TV2 | Backend 1 | Auth, sản phẩm, tồn kho (US01, 02, 03, 06), SRS, class diagram |
| TV3 | Backend 2 + TDD | Giỏ hàng, đặt hàng, `OrderService`, test (US04, 05, 07), activity/sequence |
| TV4 | Frontend + Tài liệu | Giao diện, responsive, dữ liệu mẫu, đạo đức, khai báo AI, tổng hợp báo cáo |
