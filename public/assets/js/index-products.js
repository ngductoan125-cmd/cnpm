// index-products.js - Home page product sections
(function () {
  'use strict';

  function createProductCard(product) {
    const { escapeHtml, formatPrice } = window.ShoeApi;
    const card = document.createElement('a');
    card.className = 'product-card';
    card.href = `/products/${encodeURIComponent(product.id)}`;
    card.style.textDecoration = 'none';

    const price = product.price || 0;
    const finalPrice = product.final_price ?? product.finalPrice ?? price;

    card.innerHTML = `
      <span class="discount-badge">${product.discount || 0}%</span>
      <img class="product-img" src="${escapeHtml(product.image || '/assets/img/img2.png')}" alt="${escapeHtml(product.name)}">
      <div class="product-name">${escapeHtml(product.name)}</div>
      <div>
        <span class="price-old">${formatPrice(price)}</span>
        <span class="price-new">${formatPrice(finalPrice)}</span>
      </div>
    `;
    return card;
  }

  function renderSection(selector, products) {
    const container = document.querySelector(selector);
    if (!container) return;
    container.innerHTML = '';
    products.forEach((p) => container.appendChild(createProductCard(p)));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const data = await window.ShoeApi.get('/api/products');
      const products = Array.isArray(data) ? data : (data.products || []);
      const nike = products.filter((p) => (p.brand || '').toUpperCase() === 'NIKE');
      const adidas = products.filter((p) => (p.brand || '').toUpperCase() === 'ADIDAS');
      const puma = products.filter((p) => (p.brand || '').toUpperCase() === 'PUMA');

      renderSection('.content-3', nike.slice(0, 8));
      renderSection('.content-5', adidas.slice(0, 8));

      const content5 = document.querySelector('.content-5');
      if (content5 && puma.length > 0) {
        const pumaHeader = document.createElement('div');
        pumaHeader.className = 'content-4 center-content';
        pumaHeader.style.marginTop = '60px';
        pumaHeader.innerHTML = `
          <div class="content-4-1">
            <h2 class="title-1">GIÀY PUMA <a class="sub-title-1" href="/products?brand=PUMA">CHẤT LƯỢNG CAO</a></h2>
          </div>
        `;
        const pumaGrid = document.createElement('div');
        pumaGrid.className = 'content-puma grid-template';
        pumaGrid.style.marginBottom = '40px';
        puma.slice(0, 8).forEach((p) => pumaGrid.appendChild(createProductCard(p)));
        content5.insertAdjacentElement('afterend', pumaGrid);
        pumaGrid.insertAdjacentElement('beforebegin', pumaHeader);
      }
    } catch (err) {
      console.error('[Index] Error loading products:', err);
    }
  });
})();
