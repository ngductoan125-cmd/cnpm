const { getDb } = require('../config/db');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');

class OrderRepository {
  async _db(dbConn) {
    return dbConn || getDb();
  }

  async createOrder(orderData, dbConn) {
    const db = await this._db(dbConn);
    const res = await db.run(
      `INSERT INTO orders (
        user_id, status, shipping_name, shipping_phone, shipping_address,
        shipping_method, payment_method, shipping_fee, total_amount, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderData.userId,
        orderData.status || Order.STATUS.PENDING,
        orderData.shippingName,
        orderData.shippingPhone,
        orderData.shippingAddress,
        orderData.shippingMethod || 'standard',
        orderData.paymentMethod || 'cod',
        orderData.shippingFee || 0,
        orderData.totalAmount,
        orderData.notes || '',
      ]
    );
    return res.lastInsertRowid;
  }

  async createOrderItem(itemData, dbConn) {
    const db = await this._db(dbConn);
    const res = await db.run(
      `INSERT INTO order_items (
        order_id, product_id, variant_id, product_name, size, color, unit_price, quantity
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        itemData.orderId,
        itemData.productId,
        itemData.variantId,
        itemData.productName,
        itemData.size,
        itemData.color,
        itemData.unitPrice,
        itemData.quantity,
      ]
    );
    return res.lastInsertRowid;
  }

  async decrementVariantStock(variantId, quantity, dbConn) {
    const db = await this._db(dbConn);
    const res = await db.run(
      'UPDATE product_variants SET stock = stock - ? WHERE id = ? AND stock >= ?',
      [quantity, variantId, quantity]
    );
    return res.changes;
  }

  async restoreVariantStock(variantId, quantity, dbConn) {
    const db = await this._db(dbConn);
    const res = await db.run(
      'UPDATE product_variants SET stock = stock + ? WHERE id = ?',
      [quantity, variantId]
    );
    return res.changes;
  }

  async findOrderItemsByOrderIds(orderIds, dbConn) {
    if (!orderIds || orderIds.length === 0) return new Map();
    const db = await this._db(dbConn);
    const placeholders = orderIds.map(() => '?').join(',');
    const rows = await db.all(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
      orderIds
    );
    const map = new Map();
    for (const row of rows) {
      const item = new OrderItem(row);
      if (!map.has(item.orderId)) {
        map.set(item.orderId, []);
      }
      map.get(item.orderId).push(item);
    }
    return map;
  }

  async findOrderById(orderId, dbConn) {
    const db = await this._db(dbConn);
    const row = await db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!row) return null;
    const itemRows = await db.all('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [
      orderId,
    ]);
    return new Order({ ...row, items: itemRows });
  }

  async findOrdersByUserId(userId, dbConn) {
    const db = await this._db(dbConn);
    const rows = await db.all(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC',
      [userId]
    );
    const itemMap = await this.findOrderItemsByOrderIds(
      rows.map((r) => r.id),
      db
    );
    return rows.map((r) => new Order({ ...r, items: itemMap.get(r.id) || [] }));
  }

  async findAllOrders(filters = {}, dbConn) {
    const db = await this._db(dbConn);
    const params = [];
    let where = '';
    if (filters.status) {
      where = 'WHERE o.status = ?';
      params.push(filters.status);
    }
    const rows = await db.all(
      `SELECT o.*, u.email AS customer_email, u.username AS customer_username
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       ${where}
       ORDER BY o.created_at DESC, o.id DESC`,
      params
    );
    const itemMap = await this.findOrderItemsByOrderIds(
      rows.map((r) => r.id),
      db
    );
    return rows.map((r) => new Order({ ...r, items: itemMap.get(r.id) || [] }));
  }

  async updateOrderStatus(orderId, status, dbConn) {
    const db = await this._db(dbConn);
    const res = await db.run(
      "UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?",
      [status, orderId]
    );
    return res.changes;
  }

  async getStats(dbConn) {
    const db = await this._db(dbConn);
    const revenueRow = await db.get(
      "SELECT COALESCE(SUM(total_amount), 0) AS totalRevenue, COUNT(*) AS activeOrders FROM orders WHERE status != 'cancelled'"
    );
    const statusRows = await db.all(
      'SELECT status, COUNT(*) AS count FROM orders GROUP BY status'
    );
    const topProducts = await db.all(
      `SELECT oi.product_id AS productId,
              oi.product_name AS productName,
              SUM(oi.quantity) AS totalSold,
              SUM(oi.unit_price * oi.quantity) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'cancelled'
       GROUP BY oi.product_id, oi.product_name
       ORDER BY totalSold DESC
       LIMIT 5`
    );

    const statusCounts = {
      pending: 0,
      shipping: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const row of statusRows) {
      statusCounts[row.status] = row.count;
    }

    return {
      totalRevenue: revenueRow ? revenueRow.totalRevenue : 0,
      totalOrders: Object.values(statusCounts).reduce((a, b) => a + b, 0),
      statusCounts,
      topProducts,
    };
  }
}

module.exports = OrderRepository;
