# Chương 3: Thiết kế hệ thống & Mô hình hóa UML (Câu 4)

> **Hệ thống:** Website bán giày trực tuyến (**ShoeStore**)  
> **Kiến trúc:** Phân tầng MVC (`views/` → `controllers/` → `services/` → `repositories/` → `models/` & SQLite)  
> **Tính nhất quán:** Toàn bộ tên lớp, thuộc tính, phương thức và trạng thái khớp 100% với `src/config/db.js` và mã nguồn thực tế.

---

## 1. Kiến trúc phân tầng MVC

Hệ thống tổ chức mã nguồn theo mô hình phân tầng rõ ràng:

```text
src/
├── config/
│   └── db.js              # Kết nối SQLite, DatabaseWrapper, withTransaction(), initSchema()
├── models/                # Thực thể dữ liệu: User, Product, ProductVariant, Cart, CartItem, Order, OrderItem
├── repositories/          # Truy vấn SQLite tham số hóa (CartRepository, OrderRepository, ProductRepository, UserRepository)
├── services/              # Logic nghiệp vụ thuần (OrderService: checkStock, calculateTotal, validateOrder, canTransitionStatus, canCancelOrder)
├── controllers/           # Nhận HTTP Request, kiểm tra session/input, gọi Service/Repository, trả JSON/View (OrderController, CartController, ...)
├── routes/                # Định tuyến Express (/api/auth, /api/products, /api/cart, /api/orders, /api/admin, viewRoutes)
└── views/                 # Giao diện EJS (index, products, product-detail, login, register, checkout, profile, admin)
```

- **Tầng View (`views/` + `public/assets/js/`):** Hiển thị giao diện EJS responsive (≥ 360px) và gọi API qua `fetch`.
- **Tầng Controller (`controllers/`):** Điều phối request/response, xác thực `req.session.user` và phân quyền `role`.
- **Tầng Service (`services/`):** Chứa toàn bộ quy tắc nghiệp vụ cốt lõi, độc lập với Express để dễ viết Unit Test và TDD.
- **Tầng Repository (`repositories/`):** Đóng gói các câu lệnh SQLite (`get`, `all`, `run`, `withTransaction`).
- **Tầng Model (`models/`):** Ánh xạ cấu trúc bảng từ `src/config/db.js`.

---

## 2. Danh sách Use Case & Đặc tả chi tiết

### 2.1. Danh sách Use Case

| Mã UC | Tên Use Case | Tác nhân chính | Mô tả ngắn |
|---|---|---|---|
| UC01 | Đăng nhập / Đăng ký | Customer, Admin | Xác thực tài khoản, tạo session 30 phút. |
| UC02 | Xem / Tìm / Lọc sản phẩm | Customer | Duyệt danh sách giày, lọc theo hãng, giá, size, xem chi tiết tồn kho. |
| UC03 | Quản lý giỏ hàng | Customer | Thêm, sửa số lượng, xóa sản phẩm theo biến thể `(size, color)`. |
| **UC04** | **Đặt hàng** | Customer | Kiểm tra tồn kho, tính tổng tiền, tạo đơn COD và trừ tồn kho trong transaction. |
| UC05 | Quản lý sản phẩm & tồn kho | Admin | Thêm, sửa, ẩn (`is_active`) sản phẩm và cập nhật `stock` theo size/màu. |
| **UC06** | **Xử lý đơn hàng** | Admin | Xem danh sách đơn và chuyển trạng thái đơn hợp lệ. |
| UC07 | Xem lịch sử & Hủy đơn | Customer | Xem đơn đã đặt; hủy đơn đang ở trạng thái `pending` và hoàn kho. |
| UC08 | Thống kê doanh thu | Admin | Xem tổng doanh thu (trừ đơn hủy), số đơn theo trạng thái, top bán chạy. |

---

### 2.2. Đặc tả Use Case 1: Đặt hàng (UC04)

- **Tên Use Case:** Đặt hàng (Place Order — COD)
- **Tác nhân:** Khách hàng (`Customer`)
- **Tiền điều kiện:** Khách hàng đã đăng nhập (`req.session.user` hợp lệ) và đang ở trang `/checkout`.
- **Hậu điều kiện:**
  - *Thành công:* Đơn hàng mới được tạo trong `orders` với `status = 'pending'`, `payment_method = 'cod'`; chi tiết lưu trong `order_items`; `product_variants.stock` bị trừ tương ứng; `cart_items` của khách được xóa sạch.
  - *Thất bại:* Transaction rollback toàn bộ, tồn kho và giỏ hàng giữ nguyên.
- **Luồng sự kiện chính (Main Flow):**
  1. Khách hàng xem lại giỏ hàng trên `/checkout`, nhập `shippingName`, `shippingPhone`, `shippingAddress`, `shippingMethod`, `notes` và bấm **Đặt hàng**.
  2. `OrderController` nhận `POST /api/orders`, gọi `OrderService.placeOrder(userId, orderInput)`.
  3. `OrderService` mở transaction (`db.withTransaction`), lấy danh sách `CartItem` từ `OrderRepository` / `CartRepository`.
  4. `OrderService.validateOrder()` kiểm tra giỏ hàng không rỗng và đủ thông tin giao hàng.
  5. `OrderService.checkStock()` kiểm tra `quantity <= variant.stock` cho từng sản phẩm trong giỏ.
  6. `OrderService.calculateTotal()` tính `subtotal`, `discountAmount`, `shippingFee`, `total`.
  7. `OrderRepository` tạo bản ghi `orders`, chèn `order_items`, trừ `product_variants.stock` và xóa `cart_items`.
  8. Hệ thống commit transaction và trả về HTTP 201 cùng thông tin đơn hàng.
- **Luồng ngoại lệ (Exception Flows):**
  - *E1 (Giỏ hàng trống):* Bước 4 phát hiện `items.length === 0` → trả HTTP 400 `"Giỏ hàng trống"`.
  - *E2 (Không đủ hàng):* Bước 5 phát hiện có biến thể `quantity > stock` → rollback, trả HTTP 400 `"Không đủ hàng"`.

---

### 2.3. Đặc tả Use Case 2: Xử lý đơn hàng (UC06)

- **Tên Use Case:** Xử lý đơn hàng (Update Order Status)
- **Tác nhân:** Quản trị viên (`Admin`)
- **Tiền điều kiện:** Quản trị viên đã đăng nhập với `role === 'admin'`.
- **Hậu điều kiện:** Trạng thái đơn hàng trong `orders` được cập nhật hợp lệ và lưu `updated_at`.
- **Luồng sự kiện chính:**
  1. Quản trị viên mở trang `/admin`, xem danh sách đơn hàng từ `GET /api/admin/orders`.
  2. Quản trị viên chọn đơn hàng cần xử lý và chọn trạng thái mới (`shipping` hoặc `delivered` hoặc `cancelled`).
  3. `OrderController` nhận `PATCH /api/admin/orders/:id/status`, gọi `OrderService.updateOrderStatus(orderId, nextStatus)`.
  4. `OrderService` lấy đơn hiện tại từ `OrderRepository` và gọi `canTransitionStatus(currentStatus, nextStatus)`.
  5. Chuyển trạng thái hợp lệ (`pending -> shipping`, `shipping -> delivered`, `pending -> cancelled` kèm hoàn kho) → `OrderRepository` cập nhật `orders.status`.
  6. Hệ thống trả về HTTP 200 cùng thông tin đơn đã cập nhật.
- **Luồng ngoại lệ:**
  - *E1 (Chuyển trạng thái không hợp lệ):* Ví dụ đơn đang `delivered` (*Hoàn thành*) nhưng chọn chuyển về `pending` (*Chờ xác nhận*) → `canTransitionStatus()` trả về `false` → hệ thống từ chối HTTP 400 `"Chuyển trạng thái không hợp lệ"`.

---

## 3. Các sơ đồ UML (PlantUML)

### 3.1. Use Case Diagram

```plantuml
@startuml
left to right direction
actor "Khách hàng\n(Customer)" as Customer
actor "Quản trị viên\n(Admin)" as Admin

rectangle "Hệ thống Web Bán Giày (ShoeStore)" {
  usecase "UC01: Đăng nhập / Đăng ký" as UC01
  usecase "UC02: Xem / Tìm / Lọc sản phẩm" as UC02
  usecase "UC03: Quản lý giỏ hàng" as UC03
  usecase "UC04: Đặt hàng (COD)" as UC04
  usecase "UC05: Quản lý sản phẩm & tồn kho" as UC05
  usecase "UC06: Xử lý đơn hàng" as UC06
  usecase "UC07: Xem lịch sử & Hủy đơn" as UC07
  usecase "UC08: Thống kê doanh thu" as UC08
}

Customer --> UC01
Customer --> UC02
Customer --> UC03
Customer --> UC04
Customer --> UC07

Admin --> UC01
Admin --> UC05
Admin --> UC06
Admin --> UC08

UC04 .> UC03 : <<include>>
@enduml
```

---

### 3.2. Activity Diagram: "Đặt hàng"

```plantuml
@startuml
start
:Khách hàng xem giỏ hàng (/checkout);
:Nhập thông tin giao hàng\n(shipping_name, shipping_phone, shipping_address);
:Bấm "Đặt hàng" (POST /api/orders);

if (Giỏ hàng trống?) then (Có)
  :Trả lỗi "Giỏ hàng trống" (400);
  stop
else (Không)
  :Bắt đầu SQLite Transaction;
  :Kiểm tra tồn kho từng ProductVariant\n(checkStock);
  if (Đủ tồn kho?) then (Không)
    :Rollback Transaction;
    :Trả lỗi "Không đủ hàng" (400);
    stop
  else (Có)
    :Tính tổng tiền (calculateTotal);
    :Tạo Order (status = 'pending', payment_method = 'cod');
    :Tạo các OrderItem;
    :Trừ stock trong product_variants;
    :Xóa sạch cart_items của khách;
    :Commit Transaction;
    :Thông báo đặt hàng thành công (201);
    stop
  endif
endif
@enduml
```

---

### 3.3. Class Diagram

```plantuml
@startuml
skinparam classAttributeIconSize 0

class User {
  +id: int
  +email: string
  +username: string
  +password_hash: string
  +fullname: string
  +phone: string
  +address: string
  +role: string
  +created_at: string
}

class Product {
  +id: string
  +name: string
  +brand: string
  +price: int
  +discount: int
  +final_price: int
  +image: string
  +description: string
  +rating: float
  +reviews: int
  +is_active: int
}

class ProductVariant {
  +id: int
  +product_id: string
  +size: int
  +color: string
  +stock: int
}

class Cart {
  +id: int
  +user_id: int
  +created_at: string
  +updated_at: string
}

class CartItem {
  +id: int
  +cart_id: int
  +variant_id: int
  +quantity: int
}

class Order {
  +id: int
  +user_id: int
  +status: string
  +shipping_name: string
  +shipping_phone: string
  +shipping_address: string
  +shipping_method: string
  +payment_method: string
  +shipping_fee: int
  +total_amount: int
  +notes: string
  +created_at: string
  +updated_at: string
}

class OrderItem {
  +id: int
  +order_id: int
  +product_id: string
  +variant_id: int
  +product_name: string
  +size: int
  +color: string
  +unit_price: int
  +quantity: int
}

class OrderController {
  +placeOrder(req, res)
  +getMyOrders(req, res)
  +cancelOrder(req, res)
  +getAllOrders(req, res)
  +updateOrderStatus(req, res)
  +getStats(req, res)
}

class OrderService {
  +checkStock(items, variantStockMap)
  +calculateTotal(items, options)
  +validateOrder(orderInput)
  +canTransitionStatus(currentStatus, nextStatus)
  +canCancelOrder(status)
  +placeOrder(userId, orderInput)
  +updateOrderStatus(orderId, nextStatus)
}

class OrderRepository {
  +findById(orderId)
  +findByUserId(userId)
  +findAll()
  +createOrderWithItems(orderData, items)
  +updateStatus(orderId, status)
  +getStats()
}

User "1" -- "0..1" Cart
Cart "1" *-- "0..*" CartItem
Product "1" *-- "1..*" ProductVariant
ProductVariant "1" -- "0..*" CartItem
User "1" -- "0..*" Order
Order "1" *-- "1..*" OrderItem
ProductVariant "1" -- "0..*" OrderItem

OrderController --> OrderService
OrderService --> OrderRepository
OrderRepository ..> Order
OrderRepository ..> OrderItem
OrderRepository ..> ProductVariant
@enduml
```

---

### 3.4. Sequence Diagram 1: "Đặt hàng"

```plantuml
@startuml
actor Customer
participant "View (/checkout)" as View
participant "OrderController" as Controller
participant "OrderService" as Service
participant "OrderRepository" as Repo
database "SQLite DB" as DB

Customer -> View : Nhập địa chỉ & bấm "Đặt hàng"
View -> Controller : POST /api/orders
Controller -> Service : placeOrder(userId, orderInput)
Service -> DB : BEGIN TRANSACTION
Service -> Repo : getCartItems(userId)
Repo -> DB : SELECT cart_items JOIN product_variants
DB --> Repo : items[]
Repo --> Service : items[]

Service -> Service : validateOrder(items, shippingInfo)
alt Giỏ hàng trống
  Service --> Controller : Error("Giỏ hàng trống")
  Controller --> View : 400 Bad Request
else Giỏ hàng có sản phẩm
  Service -> Service : checkStock(items, variantStockMap)
  alt Không đủ hàng
    Service -> DB : ROLLBACK
    Service --> Controller : Error("Không đủ hàng")
    Controller --> View : 400 Bad Request
  else Đủ hàng
    Service -> Service : calculateTotal(items, options)
    Service -> Repo : createOrderWithItems(orderData, items)
    Repo -> DB : INSERT INTO orders (status='pending')
    Repo -> DB : INSERT INTO order_items
    Repo -> DB : UPDATE product_variants SET stock = stock - qty
    Repo -> DB : DELETE FROM cart_items
    Service -> DB : COMMIT
    Service --> Controller : order
    Controller --> View : 201 Created (order)
  end
end
@enduml
```

---

### 3.5. Sequence Diagram 2: "Cập nhật trạng thái đơn"

```plantuml
@startuml
actor Admin
participant "View (/admin)" as View
participant "OrderController" as Controller
participant "OrderService" as Service
participant "OrderRepository" as Repo
database "SQLite DB" as DB

Admin -> View : Chọn trạng thái mới cho đơn #id
View -> Controller : PATCH /api/admin/orders/:id/status
Controller -> Service : updateOrderStatus(orderId, nextStatus)
Service -> Repo : findById(orderId)
Repo -> DB : SELECT * FROM orders WHERE id = ?
DB --> Repo : order
Repo --> Service : order

Service -> Service : canTransitionStatus(order.status, nextStatus)
alt Chuyển trạng thái không hợp lệ
  Service --> Controller : Error("Chuyển trạng thái không hợp lệ")
  Controller --> View : 400 Bad Request
else Hợp lệ
  Service -> Repo : updateStatus(orderId, nextStatus)
  Repo -> DB : UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?
  DB --> Repo : updatedOrder
  Repo --> Service : updatedOrder
  Service --> Controller : updatedOrder
  Controller --> View : 200 OK (updatedOrder)
end
@enduml
```
