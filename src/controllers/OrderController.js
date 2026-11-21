const OrderService = require('../services/OrderService');

class OrderController {
  constructor({ orderService } = {}) {
    this.orderService = orderService || new OrderService();
    this.placeOrder = this.placeOrder.bind(this);
    this.getMyOrders = this.getMyOrders.bind(this);
    this.cancelOrder = this.cancelOrder.bind(this);
    this.getAllOrders = this.getAllOrders.bind(this);
    this.updateOrderStatus = this.updateOrderStatus.bind(this);
    this.getAdminStats = this.getAdminStats.bind(this);
  }

  async placeOrder(req, res) {
    try {
      const userId = req.session.user.id;
      const body = req.body || {};
      const order = await this.orderService.placeOrder(userId, {
        shippingName: body.shippingName ?? body.shipping_name,
        shippingPhone: body.shippingPhone ?? body.shipping_phone,
        shippingAddress: body.shippingAddress ?? body.shipping_address,
        shippingMethod: body.shippingMethod ?? body.shipping_method ?? 'standard',
        shippingFee: body.shippingFee ?? body.shipping_fee ?? 0,
        notes: body.notes ?? '',
        discountPercent: body.discountPercent ?? 0,
      });
      return res.status(201).json({ message: 'Đặt hàng thành công', order });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ message: err.message || 'Lỗi máy chủ' });
    }
  }

  async getMyOrders(req, res) {
    try {
      const userId = req.session.user.id;
      const orders = await this.orderService.getMyOrders(userId);
      return res.json({ orders });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ message: err.message || 'Lỗi máy chủ' });
    }
  }

  async cancelOrder(req, res) {
    try {
      const userId = req.session.user.id;
      const orderId = Number(req.params.id);
      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ message: 'Mã đơn hàng không hợp lệ' });
      }
      const order = await this.orderService.cancelOrder(orderId, userId);
      return res.json({ message: 'Đã hủy đơn hàng', order });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ message: err.message || 'Lỗi máy chủ' });
    }
  }

  async getAllOrders(req, res) {
    try {
      const status = req.query.status || undefined;
      const orders = await this.orderService.getAllOrders({ status });
      return res.json({ orders });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ message: err.message || 'Lỗi máy chủ' });
    }
  }

  async updateOrderStatus(req, res) {
    try {
      const orderId = Number(req.params.id);
      const nextStatus = req.body && req.body.status;
      if (!Number.isInteger(orderId) || orderId <= 0 || !nextStatus) {
        return res.status(400).json({ message: 'Dữ liệu cập nhật trạng thái không hợp lệ' });
      }
      const order = await this.orderService.updateOrderStatus(orderId, nextStatus);
      return res.json({ message: 'Cập nhật trạng thái thành công', order });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ message: err.message || 'Lỗi máy chủ' });
    }
  }

  async getAdminStats(req, res) {
    try {
      const stats = await this.orderService.getAdminStats();
      return res.json(stats);
    } catch (err) {
      return res.status(err.statusCode || 500).json({ message: err.message || 'Lỗi máy chủ' });
    }
  }
}

module.exports = OrderController;
