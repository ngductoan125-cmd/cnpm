// checkout.js - COD Checkout using /api/cart & /api/orders
(function () {
  'use strict';

  let currentSubtotal = 0;

  function showAlert(msg, type = 'error') {
    const el = document.getElementById('checkoutAlert');
    if (!el) return;
    el.textContent = msg;
    el.className = `alert ${type}`;
  }

  function updateTotals() {
    const { formatPrice } = window.ShoeApi;
    const shippingEl = document.querySelector('input[name="shipping"]:checked');
    const shippingMethod = shippingEl ? shippingEl.value : 'standard';
    const shippingFee = shippingMethod === 'express' ? 30000 : 0;
    const total = currentSubtotal + shippingFee;

    document.getElementById('subtotal').textContent = formatPrice(currentSubtotal);
    document.getElementById('shippingFee').textContent =
      shippingFee > 0 ? formatPrice(shippingFee) : 'Miễn phí';
    document.getElementById('totalAmount').textContent = formatPrice(total);
  }

  async function loadCheckoutData() {
    const { escapeHtml, formatPrice } = window.ShoeApi;

    try {
      const me = await window.ShoeApi.get('/api/auth/me');
      const user = (me && me.user) || me;
      if (user) {
        document.getElementById('shippingName').value = user.fullname || '';
        document.getElementById('shippingPhone').value = user.phone || '';
        document.getElementById('shippingAddress').value = user.address || '';
      }
    } catch (err) {
      if (err.status === 401) {
        window.location.href = '/login';
        return;
      }
    }

    try {
      const data = await window.ShoeApi.get('/api/cart');
      const items = (data && data.items) || [];
      const container = document.getElementById('orderItemsContainer');

      if (items.length === 0) {
        container.innerHTML =
          '<div style="padding:16px 0;color:#666;">Giỏ hàng trống. <a href="/products">Mua sắm ngay</a></div>';
        currentSubtotal = 0;
        updateTotals();
        return;
      }

      currentSubtotal = 0;
      container.innerHTML = items
        .map((item) => {
          const price = item.final_price ?? item.finalPrice ?? item.unit_price ?? item.price ?? 0;
          const qty = item.quantity || 1;
          const lineTotal = price * qty;
          currentSubtotal += lineTotal;
          return `
            <div style="display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #f0f0f0;">
              <img src="${escapeHtml(item.image || '/assets/img/img2.png')}" alt="${escapeHtml(item.product_name || item.name || '')}" style="width:60px;height:60px;object-fit:cover;border-radius:6px;">
              <div style="flex:1;">
                <div style="font-weight:600;font-size:14px;">${escapeHtml(item.product_name || item.name || 'Sản phẩm')}</div>
                <div style="font-size:12px;color:#666;">Size: ${escapeHtml(item.size)} | Màu: ${escapeHtml(item.color)} | SL: ${qty}</div>
                <div style="font-weight:700;color:#e74c3c;font-size:13px;">${formatPrice(lineTotal)}</div>
              </div>
            </div>
          `;
        })
        .join('');

      updateTotals();
    } catch (err) {
      showAlert(err.message || 'Không thể tải giỏ hàng', 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadCheckoutData();

    document.querySelectorAll('input[name="shipping"]').forEach((radio) => {
      radio.addEventListener('change', updateTotals);
    });

    const form = document.getElementById('checkoutForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('placeOrderBtn');
        if (btn) btn.disabled = true;

        const shippingEl = document.querySelector('input[name="shipping"]:checked');
        const payload = {
          shippingName: document.getElementById('shippingName').value.trim(),
          shippingPhone: document.getElementById('shippingPhone').value.trim(),
          shippingAddress: document.getElementById('shippingAddress').value.trim(),
          shippingMethod: shippingEl ? shippingEl.value : 'standard',
          paymentMethod: 'cod',
          notes: document.getElementById('notes').value.trim(),
        };

        try {
          await window.ShoeApi.post('/api/orders', payload);
          showAlert('Đặt hàng thành công! Đang chuyển đến trang đơn hàng...', 'success');
          if (window.updateCartBadge) window.updateCartBadge();
          setTimeout(() => {
            window.location.href = '/profile';
          }, 1200);
        } catch (err) {
          showAlert(err.message || 'Đặt hàng thất bại', 'error');
          if (btn) btn.disabled = false;
        }
      });
    }
  });
})();
