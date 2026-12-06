# Chương 2: Đặc tả yêu cầu phần mềm — SRS (Câu 3)

> **Hệ thống:** Website bán giày trực tuyến (**ShoeStore**)  
> **Đối tượng sử dụng:** Khách hàng (`customer`) và Quản trị viên (`admin`)

---

## 1. Yêu cầu chức năng (Functional Requirements)

### FR-01: Đăng ký & Đăng nhập tài khoản (US01)
- **Đăng ký (`POST /api/auth/register`):** Cho phép khách tạo tài khoản mới với `email`, `username`, `password`, `fullname`, `phone`, `address`. Hệ thống kiểm tra trùng `email`/`username`, băm mật khẩu bằng `bcrypt` trước khi lưu vào bảng `users` với `role = 'customer'`.
- **Đăng nhập (`POST /api/auth/login`):** Xác thực `username` (hoặc `email`) và mật khẩu; tạo phiên làm việc (`express-session`) lưu thông tin người dùng (không lưu `password_hash` trong session).
- **Đăng xuất & Thông tin phiên (`POST /api/auth/logout`, `GET /api/auth/me`):** Hủy session khi đăng xuất; trả về thông tin người dùng hiện tại khi đã đăng nhập.

### FR-02: Xem, tìm kiếm và lọc danh sách giày (US02)
- **Danh sách sản phẩm (`GET /api/products`):** Chỉ hiển thị các sản phẩm đang kích hoạt (`is_active = 1`).
- **Tìm kiếm & Lọc:** Hỗ trợ lọc theo từ khóa tên sản phẩm (`search`), hãng (`brand`), khoảng giá (`minPrice`, `maxPrice` áp dụng trên `final_price`), và kích cỡ còn hàng (`size` tồn tại trong `product_variants` có `stock > 0`).
- **Sắp xếp:** Hỗ trợ sắp xếp theo giá tăng/giảm hoặc sản phẩm mới nhất.

### FR-03: Xem chi tiết giày & tồn kho theo biến thể (US03)
- **Chi tiết sản phẩm (`GET /api/products/:id`):** Trả về thông tin giày (`name`, `brand`, `price`, `discount`, `final_price`, `image`, `description`, `rating`, `reviews`) cùng danh sách biến thể `variants` (`id`, `size`, `color`, `stock`).
- Khi khách chọn cặp `(size, color)` trên giao diện, hệ thống hiển thị chính xác số lượng tồn kho (`stock`) còn lại và khóa nút thêm vào giỏ nếu `stock === 0`.

### FR-04: Quản lý giỏ hàng (US04)
- Yêu cầu người dùng đã đăng nhập (`req.session.user`).
- **Xem giỏ (`GET /api/cart`):** Lấy toàn bộ `cart_items` thuộc `carts` của người dùng kèm thông tin sản phẩm, size, màu, đơn giá, tồn kho hiện tại và tạm tính.
- **Thêm vào giỏ (`POST /api/cart/items`):** Nhận `variantId`, `quantity` (> 0). Kiểm tra biến thể tồn tại và tổng số lượng không vượt `stock`. Nếu biến thể đã có trong giỏ thì cộng dồn số lượng.
- **Cập nhật / Xóa (`PUT /api/cart/items/:itemId`, `DELETE /api/cart/items/:itemId`, `DELETE /api/cart`):** Cho phép đổi số lượng, xóa từng dòng hoặc làm trống giỏ hàng.

### FR-05: Đặt hàng COD (US05)
- **Tạo đơn hàng (`POST /api/orders`):** Nhận thông tin giao hàng (`shippingName`, `shippingPhone`, `shippingAddress`, `shippingMethod`, `notes`).
- Thực thi trong SQLite Transaction (`db.withTransaction`):
  1. Kiểm tra giỏ hàng: nếu rỗng → từ chối với lỗi `"Giỏ hàng trống"` (HTTP 400).
  2. Kiểm tra tồn kho từng biến thể qua `OrderService.checkStock()`: nếu bất kỳ biến thể nào thiếu hàng → rollback và trả lỗi `"Không đủ hàng"` (HTTP 400).
  3. Tính tổng tiền qua `OrderService.calculateTotal()`.
  4. Tạo bản ghi trong `orders` (`status = 'pending'`, `payment_method = 'cod'`) và các dòng `order_items`.
  5. Trừ `stock` tương ứng trong `product_variants`.
  6. Xóa sạch `cart_items` trong giỏ hàng của người dùng.

### FR-06: Quản lý sản phẩm & tồn kho theo size (US06 — Admin)
- Chỉ tài khoản có `role === 'admin'` mới được truy cập các route `/api/admin/products*`.
- **Thêm sản phẩm (`POST /api/admin/products`):** Tạo mới sản phẩm trong `products` và danh sách biến thể (`size`, `color`, `stock`) trong `product_variants`.
- **Sửa sản phẩm & tồn kho (`PUT /api/admin/products/:id`, `PATCH /api/admin/variants/:variantId`):** Cập nhật giá, khuyến mãi, mô tả, ảnh và số lượng `stock` từng biến thể (`stock >= 0`).
- **Ẩn/Hiện sản phẩm (`PATCH /api/admin/products/:id/toggle` hoặc `DELETE`):** Cập nhật `is_active` (`0` hoặc `1`) để ẩn sản phẩm ngừng kinh doanh mà vẫn giữ toàn vẹn lịch sử `order_items`.

### FR-07: Xem và cập nhật trạng thái đơn hàng (US07 — Admin)
- **Danh sách đơn (`GET /api/admin/orders`):** Hiển thị tất cả đơn hàng kèm thông tin khách hàng, địa chỉ, sản phẩm và trạng thái hiện tại.
- **Cập nhật trạng thái (`PATCH /api/admin/orders/:id/status`):** Kiểm tra quy tắc chuyển trạng thái qua `OrderService.canTransitionStatus(currentStatus, nextStatus)`:
  - Hợp lệ: `pending` (*Chờ xác nhận*) → `shipping` (*Đang giao*), `shipping` → `delivered` (*Hoàn thành*), `pending` → `cancelled` (*Đã hủy*, kèm hoàn kho).
  - Không hợp lệ (ví dụ `delivered` → `pending` hoặc `shipping` → `pending`): từ chối với HTTP 400 và thông báo `"Chuyển trạng thái không hợp lệ"`.

### FR-08: Xem lịch sử đơn & hủy đơn chưa giao (US08)
- **Lịch sử đơn (`GET /api/orders/my`):** Trả về danh sách đơn hàng của chính khách hàng đang đăng nhập (sắp xếp mới nhất trước) kèm chi tiết `order_items`.
- **Hủy đơn (`POST /api/orders/:id/cancel`):** Kiểm tra đơn thuộc về user hiện tại và `OrderService.canCancelOrder(order.status)` (`status === 'pending'`). Nếu hợp lệ, trong transaction cập nhật `status = 'cancelled'` và cộng hoàn lại `stock` vào `product_variants`. Nếu đơn đang giao hoặc đã hoàn thành thì từ chối.

### FR-09: Thống kê doanh thu (US09 — Admin)
- **Báo cáo thống kê (`GET /api/admin/stats`):** Trả về:
  - Tổng doanh thu từ các đơn không bị hủy (`status != 'cancelled'`).
  - Số lượng đơn hàng theo từng trạng thái (`pending`, `shipping`, `delivered`, `cancelled`).
  - Top sản phẩm bán chạy theo số lượng và doanh thu.

---

## 2. Yêu cầu phi chức năng (Non-Functional Requirements — có số đo)

| Nhóm | Mã | Yêu cầu chi tiết & Ngưỡng đo lường |
|---|---|---|
| **Hiệu năng** | NFR-01 | Trang danh sách sản phẩm (`/products` và `GET /api/products`) phản hồi và tải xong trong **< 2 giây** với **100 người dùng đồng thời**. |
| **Bảo mật** | NFR-02 | Mật khẩu người dùng bắt buộc băm bằng **bcrypt** (salt rounds ≥ 10), tuyệt đối không lưu plaintext. |
| **Bảo mật** | NFR-03 | Phiên đăng nhập (`session`) tự động hết hạn sau **30 phút** không hoạt động (`maxAge: 30 * 60 * 1000`). |
| **Bảo mật** | NFR-04 | Toàn bộ truy vấn SQLite sử dụng **truy vấn tham số hóa** (`?` placeholders) để chống SQL Injection. |
| **Bảo mật** | NFR-05 | Các endpoint `/api/admin/*` và trang `/admin` chỉ cho phép người dùng có `role === 'admin'` truy cập (trả 401/403 với khách hoặc chưa đăng nhập). |
| **Khả dụng** | NFR-06 | Hệ thống đạt thời gian hoạt động (**Uptime ≥ 99%**) trong khung giờ cao điểm **07:00 – 23:00** hằng ngày. |
| **Chất lượng mã** | NFR-07 | Độ phủ **Unit Test tầng nghiệp vụ (`src/services/`) đạt ≥ 70%** (đo bằng `jest --coverage`). |
| **Tương thích** | NFR-08 | Giao diện hiển thị đúng trên các trình duyệt **Chrome, Microsoft Edge, Firefox** phiên bản mới nhất; thiết kế **responsive từ độ rộng ≥ 360px** (mobile) đến desktop. |
| **Bảo trì** | NFR-09 | Kiến trúc tách lớp MVC + Service/Repository cho phép **thêm một phương thức thanh toán mới mà sửa không quá 2 file** (ví dụ `OrderService.js` và `OrderController.js`/view). |

---

## 3. Tiêu chí chấp nhận (Given – When – Then) cho US01–US09

### US01: Đăng ký / Đăng nhập
1. **Cho trước** khách hàng chưa có tài khoản với email `an@example.com`, **khi** gửi thông tin đăng ký hợp lệ (`email`, `username`, `password`, `fullname`), **thì** hệ thống tạo bản ghi trong `users` với mật khẩu đã băm `bcrypt` và `role = 'customer'`, trả về HTTP 201.
2. **Cho trước** email hoặc username đã tồn tại trong `users`, **khi** khách đăng ký trùng, **thì** hệ thống từ chối với HTTP 400/409 và không tạo tài khoản mới.
3. **Cho trước** tài khoản hợp lệ đã đăng ký, **khi** nhập đúng username và mật khẩu để đăng nhập, **thì** hệ thống tạo session có thời hạn 30 phút và chuyển hướng về trang chủ.

### US02: Xem / Tìm / Lọc giày
1. **Cho trước** cơ sở dữ liệu có 5 đôi Nike và 3 đôi Adidas đang `is_active = 1`, **khi** khách chọn bộ lọc hãng `Nike`, **thì** hệ thống chỉ trả về 5 đôi Nike trong thời gian < 2 giây.
2. **Cho trước** sản phẩm có biến thể size `42` với `stock = 0` và sản phẩm khác có size `42` với `stock = 3`, **khi** khách lọc theo `size = 42`, **thì** hệ thống chỉ hiển thị sản phẩm còn `stock > 0` ở size 42.

### US03: Xem chi tiết giày
1. **Cho trước** sản phẩm `Nike Air` có biến thể size `42`, màu `Trắng` với `stock = 3`, **khi** khách mở trang chi tiết và chọn size `42` – màu `Trắng`, **thì** giao diện hiển thị `"Còn 3 sản phẩm"` và cho phép thêm vào giỏ.
2. **Cho trước** biến thể size `40` – màu `Đen` có `stock = 0`, **khi** khách chọn biến thể này, **thì** hệ thống hiển thị `"Hết hàng"` và vô hiệu hóa nút thêm vào giỏ.

### US04: Thêm giày vào giỏ hàng
1. **Cho trước** khách đã đăng nhập và biến thể size `42` còn `stock = 5`, **khi** khách thêm `2` đôi vào giỏ hàng, **thì** hệ thống lưu vào `cart_items` với `quantity = 2` và trả về giỏ hàng cập nhật.
2. **Cho trước** giỏ đã có `2` đôi biến thể size `42` (tồn kho `5`), **khi** khách thêm tiếp `4` đôi cùng biến thể, **thì** tổng `6 > 5`, hệ thống từ chối và giữ nguyên số lượng `2` trong giỏ.

### US05: Đặt hàng với địa chỉ giao
1. **Cho trước** giỏ có `Nike Air` size `42 × 1` và tồn kho size `42` còn `3`, **khi** khách nhập đủ địa chỉ giao và bấm đặt hàng, **thì** hệ thống tạo đơn `"Chờ xác nhận"` (`status = 'pending'`), trừ tồn kho còn `2` và làm trống giỏ hàng.
2. **Cho trước** tồn kho size `42` còn `1`, **khi** khách đặt `2` đôi, **thì** hệ thống từ chối đặt hàng và báo `"Không đủ hàng"`.
3. **Cho trước** giỏ hàng trống, **khi** khách bấm đặt hàng, **thì** hệ thống từ chối và báo `"Giỏ hàng trống"`.

### US06: Quản lý sản phẩm và tồn kho (Admin)
1. **Cho trước** người dùng đăng nhập với `role = 'admin'`, **khi** thêm sản phẩm mới kèm biến thể size `41` (`stock = 10`), **thì** sản phẩm xuất hiện trên danh sách cửa hàng với `is_active = 1`.
2. **Cho trước** người dùng đăng nhập với `role = 'customer'`, **khi** gọi API thêm/sửa/ẩn sản phẩm, **thì** hệ thống từ chối với HTTP 403.
3. **Cho trước** admin cập nhật `stock` của biến thể size `41` thành `-1`, **khi** lưu thay đổi, **thì** hệ thống từ chối do vi phạm ràng buộc `stock >= 0`.

### US07: Xem và đổi trạng thái đơn hàng (Admin)
1. **Cho trước** đơn hàng có trạng thái `"Chờ xác nhận"` (`pending`), **khi** quản trị xác nhận giao hàng, **thì** trạng thái đơn chuyển thành `"Đang giao"` (`shipping`).
2. **Cho trước** đơn hàng có trạng thái `"Đang giao"` (`shipping`), **khi** quản trị xác nhận hoàn tất, **thì** trạng thái đơn chuyển thành `"Hoàn thành"` (`delivered`).
3. **Cho trước** đơn hàng có trạng thái `"Hoàn thành"` (`delivered`), **khi** quản trị chuyển về `"Chờ xác nhận"` (`pending`), **thì** hệ thống từ chối và báo `"Chuyển trạng thái không hợp lệ"`.

### US08: Xem lịch sử đơn và hủy đơn chưa giao
1. **Cho trước** khách có đơn ở trạng thái `"Chờ xác nhận"` (`pending`) gồm `2` đôi size `42` (tồn kho hiện tại `3`), **khi** khách bấm hủy đơn, **thì** đơn chuyển thành `"Đã hủy"` (`cancelled`) và tồn kho size `42` được hoàn lại thành `5`.
2. **Cho trước** khách có đơn ở trạng thái `"Đang giao"` (`shipping`), **khi** khách bấm hủy đơn, **thì** hệ thống từ chối hủy và giữ nguyên trạng thái `"Đang giao"`.

### US09: Xem thống kê doanh thu (Admin)
1. **Cho trước** hệ thống có 2 đơn `"Hoàn thành"` (tổng 3.000.000đ), 1 đơn `"Chờ xác nhận"` (1.000.000đ) và 1 đơn `"Đã hủy"` (500.000đ), **khi** quản trị mở trang thống kê, **thì** tổng doanh thu hiển thị là `4.000.000đ` (không tính đơn đã hủy) kèm số lượng đơn theo từng trạng thái.
