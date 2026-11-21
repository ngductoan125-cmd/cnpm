const express = require('express');
const OrderController = require('../controllers/OrderController');

const router = express.Router();
const orderController = new OrderController();

function requireAuth(req, res, next) {
  if (!(req.session && req.session.user)) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập' });
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!(req.session && req.session.user)) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập' });
  }
  if (req.session.user.role !== 'admin') {
    return res.status(403).json({ message: 'Không có quyền truy cập' });
  }
  return next();
}

// Customer order routes
router.post('/api/orders', requireAuth, orderController.placeOrder);
router.get('/api/orders/my', requireAuth, orderController.getMyOrders);
router.post('/api/orders/:id/cancel', requireAuth, orderController.cancelOrder);

// Admin order & stats routes
router.get('/api/admin/orders', requireAdmin, orderController.getAllOrders);
router.patch('/api/admin/orders/:id/status', requireAdmin, orderController.updateOrderStatus);
router.get('/api/admin/stats', requireAdmin, orderController.getAdminStats);

module.exports = router;
