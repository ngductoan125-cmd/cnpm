# Chương 1: Mô hình tiến trình, Quản lý rủi ro & Product Backlog (Câu 1 & Câu 2)

> **Dự án:** Website bán giày trực tuyến (**ShoeStore**)  
> **Quy mô nhóm:** 4 thành viên (TV1 – TV4)  
> **Phạm vi:** Khách hàng xem/tìm/lọc giày, chọn size/màu, giỏ hàng, đặt hàng thanh toán COD; Quản trị quản lý sản phẩm, tồn kho theo size/màu, xử lý đơn hàng, thống kê doanh thu.

---

## 1. Bối cảnh & Mục tiêu sản phẩm

### 1.1. Hiện trạng
Cửa hàng giày hiện bán hàng thủ công qua Facebook/Zalo:
- Chốt đơn bằng tin nhắn thủ công, dễ **nhầm size hoặc nhầm màu**.
- Không đồng bộ tồn kho theo biến thể (size/màu), dẫn đến **hết hàng vẫn nhận đơn**.
- Khó tổng hợp doanh thu, theo dõi trạng thái đơn hàng và lịch sử mua của khách.

### 1.2. Mục tiêu
Xây dựng hệ thống web **ShoeStore** chạy được và triển khai trực tuyến với kiến trúc phân tầng MVC (Node.js + Express, EJS, SQLite):
- **Khách hàng (Customer):** Đăng ký/đăng nhập, xem/tìm/lọc giày theo hãng/giá/size, xem chi tiết tồn kho theo size & màu, thêm vào giỏ hàng, đặt hàng COD, xem lịch sử đơn và hủy đơn chưa giao.
- **Quản trị (Admin):** Thêm/sửa/ẩn sản phẩm và tồn kho theo biến thể (`ProductVariant`), xem và cập nhật trạng thái đơn hàng (`Chờ xác nhận` → `Đang giao` → `Hoàn thành`), xem thống kê doanh thu.

---

## 2. So sánh các mô hình tiến trình phần mềm (Câu 1)

Bảng so sánh 4 mô hình tiến trình phổ biến (**Waterfall**, **Incremental**, **Spiral**, **Scrum**) theo 5 tiêu chí trọng tâm của dự án:

| Tiêu chí | Waterfall (Thác nước) | Incremental (Gia tăng) | Spiral (Xoắn ốc) | Scrum (Agile) |
|---|---|---|---|---|
| **1. Đáp ứng yêu cầu thay đổi** | Kém. Yêu cầu chốt cứng từ đầu; thay đổi giữa chừng gây tốn kém và phải quay lại pha trước. | Trung bình. Có thể điều chỉnh ở các phần tăng trưởng sau, nhưng kiến trúc tổng thể ít linh hoạt. | Tốt. Mỗi vòng xoắn cho phép đánh giá lại yêu cầu và điều chỉnh hướng đi. | **Rất tốt.** Backlog linh hoạt, cập nhật ưu tiên sau mỗi Sprint Review (2 tuần/lần). |
| **2. Thời gian có bản chạy được** | Rất chậm. Chỉ có sản phẩm chạy được ở giai đoạn cuối cùng (sau khi hoàn tất toàn bộ code & test). | Khá nhanh. Có sản phẩm chạy từng phần sau mỗi lần tăng trưởng. | Trung bình – chậm. Tốn thời gian phân tích rủi ro trước khi ra bản chạy được. | **Nhanh & đều đặn.** Kết thúc mỗi Sprint (2 tuần) đều có 1 bản web chạy được, deploy được (`v0.1`, `v0.2`, `v1.0`). |
| **3. Quản lý rủi ro** | Kém. Rủi ro tích tụ đến cuối dự án mới phát hiện (lỗi tích hợp, lệch yêu cầu). | Trung bình. Giảm rủi ro tích hợp từng phần, nhưng thiếu cơ chế rà soát định kỳ chặt chẽ. | **Rất mạnh.** Tập trung phân tích rủi ro ở mọi vòng lặp, phù hợp dự án lớn/nghiên cứu. | **Tốt.** Phát hiện rủi ro sớm qua Daily Scrum (15 phút), Sprint Review và Retrospective. |
| **4. Chi phí tài liệu** | Rất cao. Đòi hỏi tài liệu đặc tả, thiết kế đầy đủ, phê duyệt chặt chẽ trước khi lập trình. | Trung bình. Tài liệu vừa đủ cho từng phần tăng trưởng. | Cao. Tốn nhiều công sức lập báo cáo phân tích rủi ro qua từng vòng xoắn. | **Thấp – vừa đủ.** Tập trung vào phần mềm chạy được, tài liệu súc tích (User Story, SRS, UML, biên bản Sprint). |
| **5. Phù hợp nhóm 4 người** | Không phù hợp cho đồ án ngắn hạn có góp ý định kỳ từ giảng viên. | Phù hợp mức khá, nhưng thiếu nhịp phối hợp và kiểm soát tiến độ chéo giữa 4 người. | Không phù hợp. Quá nặng về quy trình quản trị rủi ro so với quy mô nhóm nhỏ 4 sinh viên. | **Rất phù hợp.** Nhóm 4 người (TV1–TV4) tự quản lý tốt, phân vai rõ ràng, review chéo PR nhanh gọn. |

---

## 3. Đánh giá rủi ro dự án (Xác suất × Ảnh hưởng)

Thang đánh giá:
- **Xác suất (XS):** Thấp (1), Trung bình (2), Cao (3)
- **Ảnh hưởng (AH):** Thấp (1), Trung bình (2), Cao (3)
- **Mức độ rủi ro = XS × AH:** 1–2 (Thấp), 3–4 (Trung bình), 6–9 (Cao / Nghiêm trọng)

| STT | Rủi ro | Xác suất (XS) | Ảnh hưởng (AH) | Mức độ (XS × AH) | Biện pháp giảm thiểu & Kế hoạch ứng phó |
|---|---|---|---|---|---|
| R1 | **Yêu cầu thay đổi sau góp ý của giảng viên** | Cao (3) | Trung bình (2) | **6 (Cao)** | Áp dụng Scrum theo từng Sprint 2 tuần; giữ Product Backlog linh hoạt (MoSCoW); chỉ chốt Must cho Sprint 1–2 và đưa điều chỉnh mới vào Sprint 3. |
| R2 | **Thành viên chậm tiến độ hoặc nghỉ đột xuất** | Trung bình (2) | Cao (3) | **6 (Cao)** | Họp Daily 15 phút để phát hiện trễ hạn sớm; chia task nhỏ trên Sprint Board; tài liệu hóa API/schema rõ ràng để thành viên khác có thể hỗ trợ chéo. |
| R3 | **Lỗi deploy vào phút cuối (trước buổi bảo vệ)** | Trung bình (2) | Cao (3) | **6 (Cao)** | Thiết lập CI/CD từ Sprint 1; deploy tự động lên Render/Railway mỗi khi merge vào `main` (`v0.1`, `v0.2`, `v1.0`), tuyệt đối không đợi ngày cuối mới deploy. |
| R4 | **Xung đột code (merge conflict) khi nhiều người cùng sửa** | Cao (3) | Trung bình (2) | **6 (Cao)** | Phân ranh giới module rõ theo từng thành viên (`controllers`, `services`, `views`, `docs`); dùng nhánh `feature/*`, Pull Request có review chéo (TV2 ↔ TV3, TV1 ↔ TV4) trước khi merge vào `develop`. |
| R5 | **Lỗi tồn kho (âm kho / bán vượt số lượng) khi nhiều người mua cùng lúc** | Trung bình (2) | Cao (3) | **6 (Cao)** | Ràng buộc `CHECK(stock >= 0)` ở SQLite; xử lý đặt hàng trong SQLite Transaction (`db.withTransaction`), kiểm tra lại tồn kho ngay trong transaction trước khi trừ kho; viết unit test & TDD cho `checkStock()`. |
| R6 | **Thiếu kinh nghiệm công nghệ (Express, SQLite, Jest, CI)** | Trung bình (2) | Trung bình (2) | **4 (Trung bình)** | Chốt stack đơn giản (Node.js + Express + EJS + SQLite + Jest); làm prototype sớm ở Sprint 1; chia sẻ code mẫu và review chéo PR để học hỏi lẫn nhau. |

---

## 4. Lý do chọn mô hình Scrum cho nhóm 4 người

Nhóm lựa chọn **Scrum** làm mô hình tiến trình chính vì 4 lý do cốt lõi:
1. **Có bản web chạy được sau mỗi Sprint:** Mỗi Sprint kéo dài 2 tuần đều kết thúc bằng một phiên bản hoạt động thực tế và được gắn tag (`v0.1`, `v0.2`, `v1.0`), đảm bảo luôn có sản phẩm trình diễn trước buổi bảo vệ.
2. **Thích nghi tốt khi yêu cầu thay đổi:** Khi giảng viên góp ý về giao diện, luồng đặt hàng hay báo cáo thống kê, nhóm dễ dàng điều chỉnh thứ tự ưu tiên trong Product Backlog mà không phá vỡ cấu trúc đã làm.
3. **Lộ rủi ro sớm qua cơ chế phản hồi liên tục:** Daily Standup (15 phút), Sprint Review và Sprint Retrospective giúp phát hiện ngay các vấn đề như trễ task, xung đột Git hay lỗi deploy trước khi quá muộn.
4. **Phù hợp quy mô nhóm nhỏ 4 người:** Quy trình gọn nhẹ, phân công rõ vai trò (TV1 Scrum Master/DevOps, TV2 Backend 1, TV3 Backend 2 + TDD, TV4 Frontend + Tài liệu), tối ưu tốc độ giao tiếp và review chéo.

---

## 5. Product Backlog (MoSCoW)

| ID | User Story | Ưu tiên (MoSCoW) | Sprint dự kiến | Ghi chú nghiệm thu |
|---|---|---|---|---|
| **US01** | Là khách, tôi muốn đăng ký/đăng nhập để mua hàng | **Must** | Sprint 1 | Mật khẩu băm `bcrypt`, phân quyền `customer` / `admin`, session 30 phút. |
| **US02** | Là khách, tôi muốn xem/tìm/lọc giày theo hãng, giá, size | **Must** | Sprint 1 | Tìm kiếm theo tên, lọc theo `brand`, khoảng `final_price`, `size` còn hàng. |
| **US03** | Là khách, tôi muốn xem chi tiết giày (ảnh, size còn hàng) | **Must** | Sprint 1 | Hiển thị thông tin giày, biến thể size/màu và số lượng `stock` tương ứng. |
| **US04** | Là khách, tôi muốn thêm giày (size, màu) vào giỏ hàng | **Must** | Sprint 2 | Lưu vào `carts` & `cart_items`, cộng dồn số lượng nếu trùng biến thể. |
| **US05** | Là khách, tôi muốn đặt hàng với địa chỉ giao | **Must** | Sprint 2 | Thanh toán COD, kiểm tra tồn kho trong transaction, tạo đơn `pending`, trừ kho. |
| **US06** | Là quản trị, tôi muốn thêm/sửa/ẩn sản phẩm và tồn kho theo size | **Must** | Sprint 2 | CRUD sản phẩm (`products`) và biến thể (`product_variants`), ẩn mềm (`is_active = 0`). |
| **US07** | Là quản trị, tôi muốn xem và đổi trạng thái đơn hàng | **Must** | Sprint 2 | Chuyển trạng thái hợp lệ: `Chờ xác nhận` → `Đang giao` → `Hoàn thành` (hoặc hủy khi đang chờ). |
| **US08** | Là khách, tôi muốn xem lịch sử đơn và hủy đơn chưa giao | **Should** | Sprint 3 | Xem danh sách đơn của mình; chỉ hủy được đơn `pending` và tự động hoàn tồn kho. |
| **US09** | Là quản trị, tôi muốn xem thống kê doanh thu | **Should** | Sprint 3 | Tổng doanh thu (không tính đơn đã hủy), số đơn theo trạng thái, sản phẩm bán chạy. |
| **US10** | Là khách, tôi muốn dùng mã giảm giá | **Could** | - | Hỗ trợ logic giảm giá trong `calculateTotal()`; giao diện nhập mã mở rộng nếu còn thời gian. |
| **US11** | Thanh toán online thật (VNPay) | **Won't** | - | Ngoài phạm vi đồ án (chỉ hỗ trợ COD để tập trung độ ổn định). |

---

## 6. Kế hoạch thực hiện 3 Sprint (2 tuần / Sprint)

### Sprint 1 (Tuần 1–2) — Nền tảng & Duyệt sản phẩm (`v0.1`)
- **Mục tiêu:** Dựng khung ứng dụng MVC, SQLite schema (`src/config/db.js`), CI GitHub Actions, chức năng xác thực và xem/tìm/lọc sản phẩm.
- **User Stories:** **US01, US02, US03**.
- **Sản phẩm bàn giao (`v0.1`):** Web chạy được luồng đăng ký, đăng nhập, xem danh sách giày (tìm/lọc theo hãng, giá, size) và xem chi tiết tồn kho theo size/màu.

### Sprint 2 (Tuần 3–4) — Luồng mua hàng & Quản trị cốt lõi (`v0.2`)
- **Mục tiêu:** Hoàn thiện toàn bộ nhóm chức năng **Must**, áp dụng TDD cho `OrderService` (`checkStock()`, `calculateTotal()`), triển khai lên Render/Railway.
- **User Stories:** **US04, US05, US06, US07**.
- **Sản phẩm bàn giao (`v0.2`):** Khách hàng thêm giày vào giỏ và đặt hàng COD thành công (trừ kho nguyên tử); Quản trị thêm/sửa/ẩn sản phẩm, chỉnh tồn kho và cập nhật trạng thái đơn hàng.

### Sprint 3 (Tuần 5–6) — Lịch sử, Thống kê & Hoàn thiện phát hành (`v1.0`)
- **Mục tiêu:** Bổ sung nhóm **Should**, rà soát lỗi giao diện responsive (>= 360px), kiểm tra độ phủ unit test (>= 70%), hoàn thiện báo cáo và kịch bản bảo vệ.
- **User Stories:** **US08, US09**, sửa lỗi tồn đọng, tối ưu UX.
- **Sản phẩm bàn giao (`v1.0`):** Hệ thống hoàn chỉnh triển khai ổn định trên mạng kèm tài khoản demo và dữ liệu giày mẫu.
