// admin.js - Admin Dashboard (Stats, Products & ProductVariant Stock, Orders)
(function () {
  'use strict';

  let currentVariantProductId = null;

  function showAdminAlert(msg, isError = false) {
    const el = document.getElementById('adminAlert');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    el.style.background = isError ? '#f8d7da' : '#d4edda';
    el.style.color = isError ? '#721c24' : '#155724';
  }

  async function loadStats() {
    const { formatPrice, escapeHtml } = window.ShoeApi;
    try {
      const stats = await window.ShoeApi.get('/api/admin/stats');
      document.getElementById('statTotalRevenue').textContent = formatPrice(stats.totalRevenue || 0);
      const counts = stats.orderCountsByStatus || stats.countsByStatus || {};
      document.getElementById('statPending').textContent = counts.pending || 0;
      document.getElementById('statShipping').textContent = counts.shipping || 0;
      document.getElementById('statDelivered').textContent = counts.delivered || 0;

      const topBody = document.getElementById('topProductsBody');
      const top = stats.topSellingProducts || stats.topProducts || [];
      if (top.length === 0) {
        topBody.innerHTML = '<tr><td colspan="4">Chưa có dữ liệu bán hàng</td></tr>';
      } else {
        topBody.innerHTML = top
          .map(
            (p) => `
            <tr>
              <td>${escapeHtml(p.product_id || p.id)}</td>
              <td>${escapeHtml(p.product_name || p.name)}</td>
              <td>${p.total_quantity || p.quantity || 0}</td>
              <td>${formatPrice(p.total_revenue || p.revenue || 0)}</td>
            </tr>`
          )
          .join('');
      }
    } catch (err) {
      showAdminAlert(err.message, true);
    }
  }

  async function loadProducts() {
    const { formatPrice, escapeHtml } = window.ShoeApi;
    const body = document.getElementById('adminProductsBody');
    try {
      const data = await window.ShoeApi.get('/api/products?includeInactive=true');
      const products = Array.isArray(data) ? data : (data.products || []);
      body.innerHTML = products
        .map((p) => {
          const active = p.is_active !== 0 && p.is_active !== false;
          return `
            <tr>
              <td>${escapeHtml(p.id)}</td>
              <td>${escapeHtml(p.name)}</td>
              <td>${escapeHtml(p.brand)}</td>
              <td>${formatPrice(p.final_price ?? p.finalPrice ?? p.price)}</td>
              <td>${active ? '<span style="color:#27ae60;font-weight:600;">Đang bán</span>' : '<span style="color:#999;">Đã ẩn</span>'}</td>
              <td>
                <button type="button" class="btn btn-primary btn-variants" data-id="${escapeHtml(p.id)}" data-name="${escapeHtml(p.name)}">Tồn kho</button>
                <button type="button" class="btn btn-warning btn-toggle" data-id="${escapeHtml(p.id)}">${active ? 'Ẩn' : 'Hiện'}</button>
              </td>
            </tr>`;
        })
        .join('');

      body.querySelectorAll('.btn-toggle').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await window.ShoeApi.patch(`/api/admin/products/${encodeURIComponent(btn.dataset.id)}/toggle`);
            showAdminAlert('Đã cập nhật trạng thái sản phẩm.', false);
            await loadProducts();
          } catch (err) {
            showAdminAlert(err.message, true);
          }
        });
      });

      body.querySelectorAll('.btn-variants').forEach((btn) => {
        btn.addEventListener('click', () => openVariantModal(btn.dataset.id, btn.dataset.name));
      });
    } catch (err) {
      body.innerHTML = `<tr><td colspan="6" style="color:#e74c3c;">${escapeHtml(err.message)}</td></tr>`;
    }
  }

  async function openVariantModal(productId, productName) {
    currentVariantProductId = productId;
    document.getElementById('variantModalTitle').textContent = `Tồn kho: ${productName}`;
    document.getElementById('variantModal').classList.add('active');
    await loadVariants(productId);
  }

  async function loadVariants(productId) {
    const container = document.getElementById('variantListContainer');
    const { escapeHtml } = window.ShoeApi;
    try {
      const data = await window.ShoeApi.get(`/api/products/${encodeURIComponent(productId)}`);
      const product = (data && data.product) || data;
      const variants = product.variants || [];
      if (variants.length === 0) {
        container.innerHTML = '<p style="color:#666;">Chưa có biến thể nào.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead><tr><th>Size</th><th>Màu</th><th>Tồn kho</th><th>Lưu</th></tr></thead>
          <tbody>
            ${variants
              .map(
                (v) => `
                <tr>
                  <td>${v.size}</td>
                  <td>${escapeHtml(v.color)}</td>
                  <td><input type="number" min="0" value="${v.stock}" id="stockInput-${v.id}" style="width:70px;padding:4px;"></td>
                  <td><button type="button" class="btn btn-primary btn-save-stock" data-variant-id="${v.id}">Cập nhật</button></td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
      container.querySelectorAll('.btn-save-stock').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const vid = btn.dataset.variantId;
          const stock = parseInt(document.getElementById(`stockInput-${vid}`).value, 10);
          try {
            await window.ShoeApi.put(`/api/admin/variants/${vid}/stock`, { stock });
            showAdminAlert('Đã cập nhật tồn kho.', false);
          } catch (err) {
            showAdminAlert(err.message, true);
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<p style="color:#e74c3c;">${escapeHtml(err.message)}</p>`;
    }
  }

  async function loadOrders() {
    const { formatPrice, escapeHtml } = window.ShoeApi;
    const body = document.getElementById('adminOrdersBody');
    try {
      const data = await window.ShoeApi.get('/api/admin/orders');
      const orders = Array.isArray(data) ? data : (data.orders || []);
      body.innerHTML = orders
        .map(
          (o) => `
          <tr>
            <td>#${o.id}</td>
            <td>${escapeHtml(o.shipping_name || o.shippingName || '')}</td>
            <td>${formatPrice(o.total_amount || o.totalAmount || 0)}</td>
            <td><strong>${escapeHtml(o.status)}</strong></td>
            <td>
              <select id="orderStatus-${o.id}" style="padding:5px;border-radius:4px;">
                <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>pending</option>
                <option value="shipping" ${o.status === 'shipping' ? 'selected' : ''}>shipping</option>
                <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>delivered</option>
                <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>cancelled</option>
              </select>
              <button type="button" class="btn btn-primary btn-update-order" data-order-id="${o.id}">Lưu</button>
            </td>
          </tr>`
        )
        .join('');

      body.querySelectorAll('.btn-update-order').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const oid = btn.dataset.orderId;
          const nextStatus = document.getElementById(`orderStatus-${oid}`).value;
          try {
            await window.ShoeApi.patch(`/api/admin/orders/${oid}/status`, { status: nextStatus });
            showAdminAlert(`Đã cập nhật đơn #${oid} sang ${nextStatus}.`, false);
            await loadOrders();
            await loadStats();
          } catch (err) {
            showAdminAlert(err.message, true);
          }
        });
      });
    } catch (err) {
      body.innerHTML = `<tr><td colspan="5" style="color:#e74c3c;">${escapeHtml(err.message)}</td></tr>`;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.sidebar-menu a[data-tab]').forEach((link) => {
      link.addEventListener('click', () => {
        document.querySelectorAll('.sidebar-menu a').forEach((a) => a.classList.remove('active'));
        document.querySelectorAll('.tab-section').forEach((s) => s.classList.remove('active'));
        link.classList.add('active');
        document.getElementById(link.dataset.tab)?.classList.add('active');
      });
    });

    document.getElementById('adminLogoutBtn')?.addEventListener('click', async () => {
      await window.ShoeApi.post('/api/auth/logout').catch(() => {});
      window.location.href = '/login';
    });

    document.getElementById('openAddProductBtn')?.addEventListener('click', () => {
      document.getElementById('productForm').reset();
      document.getElementById('productModal').classList.add('active');
    });
    document.getElementById('closeProductModalBtn')?.addEventListener('click', () => {
      document.getElementById('productModal').classList.remove('active');
    });
    document.getElementById('closeVariantModalBtn')?.addEventListener('click', () => {
      document.getElementById('variantModal').classList.remove('active');
    });

    document.getElementById('productForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await window.ShoeApi.post('/api/admin/products', {
          id: document.getElementById('prodId').value.trim(),
          name: document.getElementById('prodName').value.trim(),
          brand: document.getElementById('prodBrand').value,
          price: Number(document.getElementById('prodPrice').value),
          discount: Number(document.getElementById('prodDiscount').value) || 0,
          image: document.getElementById('prodImage').value.trim(),
          description: document.getElementById('prodDesc').value.trim(),
        });
        document.getElementById('productModal').classList.remove('active');
        showAdminAlert('Đã thêm sản phẩm mới.', false);
        await loadProducts();
      } catch (err) {
        showAdminAlert(err.message, true);
      }
    });

    document.getElementById('addVariantForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentVariantProductId) return;
      try {
        await window.ShoeApi.post(
          `/api/admin/products/${encodeURIComponent(currentVariantProductId)}/variants`,
          {
            size: Number(document.getElementById('varSize').value),
            color: document.getElementById('varColor').value.trim(),
            stock: Number(document.getElementById('varStock').value),
          }
        );
        showAdminAlert('Đã lưu biến thể tồn kho.', false);
        await loadVariants(currentVariantProductId);
      } catch (err) {
        showAdminAlert(err.message, true);
      }
    });

    loadStats();
    loadProducts();
    loadOrders();
  });
})();
