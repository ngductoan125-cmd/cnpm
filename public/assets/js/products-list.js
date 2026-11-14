// products-list.js - Catalog search & filter (brand, size, price range)
(function () {
  'use strict';

  async function loadCatalog() {
    const grid = document.getElementById('catalogGrid');
    const countEl = document.getElementById('productCount');
    if (!grid) return;

    const params = new URLSearchParams();
    const q = document.getElementById('filterQ')?.value.trim();
    const brand = document.getElementById('filterBrand')?.value;
    const size = document.getElementById('filterSize')?.value;
    const minPrice = document.getElementById('filterMinPrice')?.value;
    const maxPrice = document.getElementById('filterMaxPrice')?.value;

    if (q) params.set('q', q);
    if (brand) params.set('brand', brand);
    if (size) params.set('size', size);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);

    try {
      const qs = params.toString();
      const data = await window.ShoeApi.get(`/api/products${qs ? '?' + qs : ''}`);
      const products = Array.isArray(data) ? data : (data.products || []);

      if (countEl) countEl.textContent = `${products.length} sản phẩm`;

      if (products.length === 0) {
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#666;">Không tìm thấy sản phẩm phù hợp.</div>';
        return;
      }

      const { escapeHtml, formatPrice } = window.ShoeApi;
      grid.innerHTML = '';
      products.forEach((p) => {
        const finalPrice = p.final_price ?? p.finalPrice ?? p.price ?? 0;
        const card = document.createElement('a');
        card.className = 'product-card';
        card.href = `/products/${encodeURIComponent(p.id)}`;
        card.style.textDecoration = 'none';
        card.innerHTML = `
          <span class="discount-badge">${p.discount || 0}%</span>
          <img class="product-img" src="${escapeHtml(p.image || '/assets/img/img2.png')}" alt="${escapeHtml(p.name)}">
          <div class="product-name">${escapeHtml(p.name)}</div>
          <div>
            <span class="price-old">${formatPrice(p.price || 0)}</span>
            <span class="price-new">${formatPrice(finalPrice)}</span>
          </div>
        `;
        grid.appendChild(card);
      });
    } catch (err) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:#e74c3c;">${window.ShoeApi.escapeHtml(err.message)}</div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('filterForm');
    const resetBtn = document.getElementById('resetFilterBtn');

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        loadCatalog();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (form) form.reset();
        loadCatalog();
      });
    }

    loadCatalog();
  });
})();
