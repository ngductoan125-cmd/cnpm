# Chương 4: Kiểm thử, TDD, CI/CD, Bảo trì & Quản lý nhóm Scrum (Câu 5, 6, 7)

---

## 1. Chiến lược Unit Test & Quy trình TDD (Câu 5)

### 1.1. Chiến lược Unit Test tầng nghiệp vụ (`tests/orderService.test.js`)
Mục tiêu đạt độ phủ **≥ 70%** trên tầng nghiệp vụ (`src/services/OrderService.js`) bằng **Jest**:
- `checkStock(items, variantStockMap)`: Kiểm tra đủ hàng (`valid: true`), thiếu hàng (`valid: false`, `message: "Không đủ hàng"`), biên `quantity === stock`.
- `calculateTotal(items, { discountPercent, shippingFee })`: Tính `subtotal`, `discountAmount`, `shippingFee`, `total` chính xác.
- `validateOrder({ items, shippingName, shippingPhone, shippingAddress })`: Từ chối giỏ trống (`"Giỏ hàng trống"`), thiếu thông tin giao hàng.
- `canTransitionStatus(currentStatus, nextStatus)`: Chỉ cho phép `pending -> shipping`, `shipping -> delivered`, `pending -> cancelled`; từ chối các bước nhảy cóc hoặc đi lùi (`delivered -> pending`).
- `canCancelOrder(status)`: Chỉ trả về `true` khi `status === 'pending'`.

### 1.2. Quy trình TDD (Red – Green – Refactor)
Nhóm áp dụng TDD cho `checkStock()` và `calculateTotal()` theo đúng 3 bước và quy ước commit:
1. **Red (`test:`):** Viết unit test trong `tests/orderService.test.js` trước khi có code cài đặt. Chạy `npx jest` và quan sát test **FAIL**.
2. **Green (`feat:`):** Viết code tối thiểu trong `src/services/OrderService.js` để toàn bộ test **PASS**.
3. **Refactor (`refactor:`):** Làm sạch mã nguồn, loại bỏ trùng lặp, giữ nguyên hành vi và chạy lại `npx jest --coverage` để xác nhận **PASS**.

---

## 2. Quy trình Git, CI/CD & Kế hoạch bảo trì (Câu 6)

### 2.1. Quy trình nhánh Git & Pull Request
- **Nhánh chính:**
  - `main`: Luôn chứa mã nguồn ổn định, sẵn sàng triển khai; gắn tag phát hành `v0.1`, `v0.2`, `v1.0`.
  - `develop`: Nhánh tích hợp chính của nhóm.
  - `feature/*`: Nhánh tính năng riêng cho từng thành viên (ví dụ `feature/auth-products`, `feature/cart-order-tdd`, `feature/frontend-ui`).
- **Review chéo PR:** Mọi Pull Request vào `develop`/`main` bắt buộc có **≥ 1 người review** theo cặp: `TV2 ↔ TV3`, `TV1 ↔ TV4`.

### 2.2. Tích hợp liên tục (CI) với GitHub Actions
File `.github/workflows/ci.yml` tự động chạy mỗi khi `push` hoặc mở `pull_request` vào `main`/`develop`:
1. Checkout mã nguồn & cài đặt Node.js 20.
2. Chạy `npm ci` (hoặc `npm install`).
3. Chạy `npm test` (Jest unit + integration tests).
4. Kiểm tra cú pháp / build thành công trước khi cho phép merge.

### 2.3. Triển khai (Deploy)
- Triển khai trên **Render** hoặc **Railway**, cấu hình tự động deploy khi có commit mới được merge vào nhánh `main`.
- Biến môi trường cấu hình trên nền tảng: `SESSION_SECRET`, `PORT`, `DB_PATH`.

### 2.4. Kế hoạch bảo trì (4 loại)
| Loại bảo trì | Mô tả hoạt động | Tần suất / Kênh tiếp nhận |
|---|---|---|
| **Sửa lỗi (Corrective)** | Khắc phục lỗi phát sinh sau khi vận hành (lỗi giao diện, lỗi API, edge case). | Tiếp nhận qua **GitHub Issues**, xử lý theo mức độ ưu tiên. |
| **Thích nghi (Adaptive)** | Cập nhật cấu hình khi môi trường Render/Railway hoặc phiên bản Node.js thay đổi. | Kiểm tra định kỳ mỗi **tháng** hoặc khi có thông báo nền tảng. |
| **Hoàn thiện (Perfective)** | Bổ sung tính năng mới (ví dụ US10 mã giảm giá), tối ưu truy vấn và UX. | Lên kế hoạch theo Sprint tiếp theo. |
| **Phòng ngừa (Preventive)** | Sao lưu CSDL SQLite, cập nhật các gói thư viện bảo mật (`npm audit`). | **Backup DB hằng tuần**; **cập nhật thư viện hằng tháng**. |

---

## 3. Quản lý nhóm theo Scrum, Đạo đức & Khai báo AI (Câu 7)

### 3.1. Phân công nhóm 4 người (khớp lịch sử commit)

| Thành viên | Vai trò | Phần Code đảm nhiệm | Phần Báo cáo đảm nhiệm |
|---|---|---|---|
| **TV1** | Scrum Master + DevOps | Git, nhánh, CI (`.github/workflows/ci.yml`), deploy, tag (`v0.1`, `v0.2`, `v1.0`) | Chương 1, CI/CD, bảo trì, quản lý nhóm |
| **TV2** | Backend 1 | Auth, quản lý sản phẩm & tồn kho (US01, US02, US03, US06) | SRS, Use Case, Class Diagram |
| **TV3** | Backend 2 + TDD | Giỏ hàng, đặt hàng, `OrderService`, unit test & TDD (US04, US05, US07, US08, US09) | Activity, Sequence, chương Kiểm thử & TDD |
| **TV4** | Frontend + Tài liệu | Giao diện EJS, lọc/tìm, responsive (≥ 360px), dữ liệu mẫu | User Story, tiêu chí chấp nhận, đạo đức, khai báo AI, tổng hợp |

### 3.2. Mẫu biên bản họp Scrum

#### Mẫu 1: Daily Scrum (15 phút/ngày)
- **Ngày:** `YYYY-MM-DD` | **Thành viên tham gia:** TV1, TV2, TV3, TV4
- **TV1:** Hôm qua xong cấu hình CI; hôm nay kiểm tra PR; không có vướng mắc.
- **TV2:** Hôm qua xong API auth; hôm nay làm API lọc sản phẩm; cần TV4 chốt query params.
- **TV3:** Hôm qua viết test TDD `checkStock()`; hôm nay cài đặt `OrderService`; không vướng mắc.
- **TV4:** Hôm qua dựng layout EJS; hôm nay nối API `/products`; không vướng mắc.

#### Mẫu 2: Sprint Review & Retrospective (Cuối mỗi Sprint)
- **Sprint:** Sprint 2 (`v0.2`) | **Ngày:** `YYYY-MM-DD`
- **Kết quả đạt được (Review):** Hoàn thành US04, US05, US06, US07; demo đặt hàng COD trừ kho thành công; CI xanh.
- **Điều làm tốt (Keep):** Review chéo PR nhanh, không bị conflict lớn.
- **Điều cần cải thiện (Improve):** Cần viết test edge-case sớm hơn trước khi nối frontend.
- **Hành động Sprint tới (Action):** Bổ sung US08, US09 và kiểm tra responsive trên màn hình 360px.

---

### 3.3. Tình huống đạo đức nghề nghiệp
- **Tình huống:** Chủ cửa hàng đề nghị lấy **dữ liệu khách hàng thật** (họ tên, số điện thoại, địa chỉ) từ sổ bán hàng để nạp vào hệ thống demo.
- **Cách xử lý của nhóm:**
  1. **Từ chối sử dụng dữ liệu thật** vì vi phạm quyền riêng tư và bảo mật thông tin cá nhân khách hàng.
  2. **Sử dụng dữ liệu giả lập (mock/seed data)** cho toàn bộ tài khoản mẫu và đơn hàng demo.
  3. **Không lưu mật khẩu dạng plaintext**; toàn bộ mật khẩu đều được băm bằng `bcrypt`.
  4. **Ghi rõ vào báo cáo** (liên hệ Phần 1.5 — Đạo đức nghề nghiệp kỹ sư phần mềm).

---

### 3.4. Bảng khai báo sử dụng AI (đặt cuối báo cáo)

| Phần | Công cụ AI | Dùng để làm gì | Người kiểm tra lại |
|---|---|---|---|
| Thiết kế & Tài liệu (`docs/`) | Antigravity / LLM | Gợi ý cấu trúc SRS, PlantUML, mẫu biên bản Scrum | TV4 & TV1 |
| Backend & TDD (`OrderService`) | Antigravity / LLM | Hỗ trợ viết test case mẫu và rà soát edge-case | TV3 & TV2 |
| Frontend (`views/`, `public/`) | Antigravity / LLM | Hỗ trợ chỉnh CSS responsive ≥ 360px và fetch API | TV4 & TV1 |
