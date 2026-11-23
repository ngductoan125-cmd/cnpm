const { getDb } = require('../config/db');
const Order = require('../models/Order');
const CartRepository = require('../repositories/CartRepository');
const OrderRepository = require('../repositories/OrderRepository');

const VALID_STATUS_TRANSITIONS = Object.freeze({
  [Order.STATUS.PENDING]: [Order.STATUS.SHIPPING, Order.STATUS.CANCELLED],
  [Order.STATUS.SHIPPING]: [Order.STATUS.DELIVERED],
  [Order.STATUS.DELIVERED]: [],
  [Order.STATUS.CANCELLED]: [],
});

function createAppError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

class OrderService {
  constructor({ cartRepository, orderRepository, dbProvider } = {}) {
    this.cartRepository = cartRepository || new CartRepository();
    this.orderRepository = orderRepository || new OrderRepository();
    this.dbProvider = dbProvider || getDb;
  }

  /**
   * Check whether all items have sufficient stock against variantStockMap.
   * @param {Array<{variantId: number, quantity: number}>} items
   * @param {Object|Map} variantStockMap
   * @returns {{ valid: boolean, message?: string }}
   */
  static checkStock(items, variantStockMap) {
    if (!Array.isArray(items) || items.length === 0) {
      return { valid: false, message: 'Giỏ hàng trống' };
    }

    const isMap = variantStockMap instanceof Map;
    for (const item of items) {
      const variantId = item.variantId ?? item.variant_id;
      const quantity = Number(item.quantity ?? 0);
      const available = isMap
        ? variantStockMap.get(variantId)
        : variantStockMap && variantStockMap[variantId];

      if (available === undefined || available === null || quantity <= 0 || available < quantity) {
        return { valid: false, message: 'Không đủ hàng' };
      }
    }

    return { valid: true };
  }

  /**
   * Calculate order subtotal, discount, shipping fee, and total.
   * @param {Array<{unitPrice?: number, price?: number, quantity: number}>} items
   * @param {{ discountPercent?: number, shippingFee?: number }} [options]
   * @returns {{ subtotal: number, discountAmount: number, shippingFee: number, total: number }}
   */
  static calculateTotal(items, options = {}) {
    const safeItems = Array.isArray(items) ? items : [];
    const discountPercent = Math.max(0, Math.min(100, Number(options.discountPercent ?? 0) || 0));
    const shippingFee = Math.max(0, Number(options.shippingFee ?? 0) || 0);

    const subtotal = safeItems.reduce((sum, item) => {
      const unitPrice = Number(
        item.unitPrice ?? item.unit_price ?? item.finalPrice ?? item.final_price ?? item.price ?? 0
      );
      const quantity = Number(item.quantity ?? 0);
      return sum + unitPrice * quantity;
    }, 0);

    const discountAmount = Math.round(subtotal * (discountPercent / 100));
    const total = Math.max(0, subtotal - discountAmount + shippingFee);

    return { subtotal, discountAmount, shippingFee, total };
  }

  /**
   * Validate order items and shipping details.
   * @param {{ items: Array, shippingName: string, shippingPhone: string, shippingAddress: string }} input
   * @returns {{ valid: boolean }}
   */
  static validateOrder({ items, shippingName, shippingPhone, shippingAddress } = {}) {
    if (!Array.isArray(items) || items.length === 0) {
      throw createAppError('Giỏ hàng trống', 400);
    }

    if (
      typeof shippingName !== 'string' ||
      !shippingName.trim() ||
      typeof shippingPhone !== 'string' ||
      !shippingPhone.trim() ||
      typeof shippingAddress !== 'string' ||
      !shippingAddress.trim()
    ) {
      throw createAppError('Vui lòng nhập đầy đủ thông tin giao hàng', 400);
    }

    return { valid: true };
  }

  /**
   * Check whether an order status transition is allowed.
   * @param {string} currentStatus
   * @param {string} nextStatus
   * @returns {boolean}
   */
  static canTransitionStatus(currentStatus, nextStatus) {
    const allowed = VALID_STATUS_TRANSITIONS[currentStatus];
    if (!allowed) return false;
    return allowed.includes(nextStatus);
  }

  /**
   * Check whether an order with the given status can be cancelled by the customer.
   * @param {string} status
   * @returns {boolean}
   */
  static canCancelOrder(status) {
    return status === Order.STATUS.PENDING;
  }

  // Instance delegates so both static and instance calls work cleanly
  checkStock(items, variantStockMap) {
    return OrderService.checkStock(items, variantStockMap);
  }

  calculateTotal(items, options) {
    return OrderService.calculateTotal(items, options);
  }

  validateOrder(input) {
    return OrderService.validateOrder(input);
  }

  canTransitionStatus(currentStatus, nextStatus) {
    return OrderService.canTransitionStatus(currentStatus, nextStatus);
  }

  canCancelOrder(status) {
    return OrderService.canCancelOrder(status);
  }

  /**
   * Place a COD order inside a database transaction (US05).
   */
  async placeOrder(
    userId,
    { shippingName, shippingPhone, shippingAddress, shippingMethod = 'standard', shippingFee = 0, notes = '', discountPercent = 0 } = {}
  ) {
    const db = await this.dbProvider();

    return db.withTransaction(async (tx) => {
      const cart = await this.cartRepository.getCartWithItems(userId, tx);
      OrderService.validateOrder({
        items: cart.items,
        shippingName,
        shippingPhone,
        shippingAddress,
      });

      const stockMap = new Map();
      for (const item of cart.items) {
        stockMap.set(item.variantId, item.stock);
      }

      const stockCheck = OrderService.checkStock(cart.items, stockMap);
      if (!stockCheck.valid) {
        throw createAppError(stockCheck.message, 400);
      }

      const totals = OrderService.calculateTotal(cart.items, {
        discountPercent,
        shippingFee,
      });

      const orderId = await this.orderRepository.createOrder(
        {
          userId,
          status: Order.STATUS.PENDING,
          shippingName: shippingName.trim(),
          shippingPhone: shippingPhone.trim(),
          shippingAddress: shippingAddress.trim(),
          shippingMethod,
          paymentMethod: 'cod',
          shippingFee: totals.shippingFee,
          totalAmount: totals.total,
          notes,
        },
        tx
      );

      for (const item of cart.items) {
        await this.orderRepository.createOrderItem(
          {
            orderId,
            productId: item.productId,
            variantId: item.variantId,
            productName: item.productName,
            size: item.size,
            color: item.color,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
          },
          tx
        );

        const updated = await this.orderRepository.decrementVariantStock(
          item.variantId,
          item.quantity,
          tx
        );
        if (updated === 0) {
          throw createAppError('Không đủ hàng', 400);
        }
      }

      await this.cartRepository.clearCart(cart.id, tx);
      return this.orderRepository.findOrderById(orderId, tx);
    });
  }

  /**
   * Get order history for a customer (US08).
   */
  async getMyOrders(userId) {
    return this.orderRepository.findOrdersByUserId(userId);
  }

  /**
   * Cancel a customer's own pending order and restore variant stock (US08).
   */
  async cancelOrder(orderId, userId) {
    const db = await this.dbProvider();
    return db.withTransaction(async (tx) => {
      const order = await this.orderRepository.findOrderById(orderId, tx);
      if (!order) {
        throw createAppError('Không tìm thấy đơn hàng', 404);
      }
      if (order.userId !== userId) {
        throw createAppError('Bạn không có quyền hủy đơn hàng này', 403);
      }
      if (!OrderService.canCancelOrder(order.status)) {
        throw createAppError('Chỉ có thể hủy đơn hàng đang chờ xác nhận', 400);
      }

      await this.orderRepository.updateOrderStatus(orderId, Order.STATUS.CANCELLED, tx);
      for (const item of order.items) {
        if (item.variantId) {
          await this.orderRepository.restoreVariantStock(item.variantId, item.quantity, tx);
        }
      }

      return this.orderRepository.findOrderById(orderId, tx);
    });
  }

  /**
   * List all orders for admin (US07).
   */
  async getAllOrders(filters = {}) {
    return this.orderRepository.findAllOrders(filters);
  }

  /**
   * Update order status as admin (US07).
   */
  async updateOrderStatus(orderId, nextStatus) {
    const db = await this.dbProvider();
    return db.withTransaction(async (tx) => {
      const order = await this.orderRepository.findOrderById(orderId, tx);
      if (!order) {
        throw createAppError('Không tìm thấy đơn hàng', 404);
      }

      if (!OrderService.canTransitionStatus(order.status, nextStatus)) {
        throw createAppError('Chuyển trạng thái không hợp lệ', 400);
      }

      await this.orderRepository.updateOrderStatus(orderId, nextStatus, tx);
      if (nextStatus === Order.STATUS.CANCELLED) {
        for (const item of order.items) {
          if (item.variantId) {
            await this.orderRepository.restoreVariantStock(item.variantId, item.quantity, tx);
          }
        }
      }

      return this.orderRepository.findOrderById(orderId, tx);
    });
  }

  /**
   * Get admin revenue and order statistics (US09).
   */
  async getAdminStats() {
    return this.orderRepository.getStats();
  }
}

module.exports = OrderService;
