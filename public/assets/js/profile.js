// profile.js - User profile & order history with cancel for 'pending' orders
(function () {
  'use strict';

  const STATUS_LABELS = {
    pending: 'Chờ xác nhận',
    shipping: 'Đang giao',
    delivered: 'Hoàn thành',
    cancelled: 'Đã hủy',
  };

  function showProfileAlert(msg, isError = false) {
    const el = document.getElementById('profileAlert');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    el.style.background = isError ? '#f8d7da' : '#d4edda';
    el.style.color = isError ? '#721c24' : '#155724';
  }

  async function loadUser() {
    try {
      const data = await window.ShoeApi.get('/api/auth/me');
      const user = (data && data.user) || data;
      document.getElementById('userName').textContent = user.fullname || user.username || 'Người dùng';
      document.getElementById('userEmail').textContent = user.email || '-';
      document.getElementById('userPhone').textContent = user.phone || '-';
      document.getElementById('userAddress').textContent = user.address || '-';
    } catch (err) {
      if (err.status === 401) {
        window.location.href = '/login';
      }
    }
  }

  async function loadOrders() {
    const container = document.getElementById('ordersContainer');
    if (!container) return;
    const { escapeHtml, formatPrice } = window.ShoeApi;

    try {
      const data = await window.ShoeApi.get('/api/orders/my');
      const orders = Array.isArray(data) ? data : (data.orders || []);

      if (orders.length === 0) {
        container.innerHTML = '<p style="color:#666;">Bạn chưa có đơn hàng nào. <a href="/products">Mua sắm ngay</a></p>';
        return;
      }

      container.innerHTML = orders
        .map((order) => {
          const status = order.status || 'pending';
          const statusText = STATUS_LABELS[status] || status;
          const items = order.items || [];
          const itemsHtml = items
            .map(
              (it) => `
              <div style="font-size:13px;color:#444;margin:4px 0;">
                • ${escapeHtml(it.product_name || it.name)} (Size ${escapeHtml(it.size)}, ${escapeHtml(it.color)}) × ${it.quantity} — ${formatPrice(it.unit_price || it.price)}
              </div>`
            )
            .join('');

          const cancelBtn =
            status === 'pending'
              ? `<button type="button" class="btn-cancel-order" data-order-id="${order.id}">Hủy đơn hàng</button>`
              : '';

          return `
            <div class="order-item">
              <div class="order-header">
                <div>
                  <strong>Đơn hàng #${order.id}</strong>
                  <div style="font-size:12px;color:#666;">${escapeHtml(order.created_at || '')}</div>
                </div>
                <span class="order-status ${escapeHtml(status)}">${escapeHtml(statusText)}</span>
              </div>
              <div>${itemsHtml}</div>
              <div class="order-summary">
                <div><strong>Tổng tiền:</strong> <span style="color:#e74c3c;font-weight:700;">${formatPrice(order.total_amount || order.totalAmount || 0)}</span></div>
                ${cancelBtn}
              </div>
            </div>
          `;
        })
        .join('');

      container.querySelectorAll('.btn-cancel-order').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const orderId = btn.dataset.orderId;
          if (!confirm(`Xác nhận hủy đơn hàng #${orderId}?`)) return;
          try {
            await window.ShoeApi.post(`/api/orders/${orderId}/cancel`);
            showProfileAlert(`Đã hủy đơn hàng #${orderId}.`, false);
            await loadOrders();
          } catch (err) {
            showProfileAlert(err.message || 'Không thể hủy đơn hàng', true);
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<p style="color:#e74c3c;">${escapeHtml(err.message)}</p>`;
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await loadUser();
    await loadOrders();
  });
})();
