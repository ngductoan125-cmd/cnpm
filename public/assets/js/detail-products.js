// detail-products.js - Product detail with ProductVariant (size, color, live stock)
(function () {
  'use strict';

  let currentProduct = null;
  let variants = [];
  let selectedSize = null;
  let selectedColor = null;

  function getProductId() {
    const bodyId = document.body?.dataset?.productId;
    if (bodyId) return bodyId;
    const parts = window.location.pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] || null;
  }

  function getSelectedVariant() {
    return variants.find(
      (v) => String(v.size) === String(selectedSize) && v.color === selectedColor
    );
  }

  function updateVariantStockUI() {
    const stockStatus = document.getElementById('stockStatus');
    const buyBtn = document.getElementById('buy');
    const addCartBtn = document.getElementById('addcart');
    const qtyInput = document.getElementById('qty');
    const variant = getSelectedVariant();

    if (!variant) {
      if (stockStatus) {
        stockStatus.textContent = 'Vui lòng chọn size và màu';
        stockStatus.className = 'stock-status out-of-stock';
      }
      if (buyBtn) buyBtn.disabled = true;
      if (addCartBtn) addCartBtn.disabled = true;
      return;
    }

    const stock = Number(variant.stock) || 0;
    if (stock > 0) {
      stockStatus.textContent = `Còn ${stock} sản phẩm`;
      stockStatus.className = 'stock-status in-stock';
      if (buyBtn) buyBtn.disabled = false;
      if (addCartBtn) addCartBtn.disabled = false;
      if (qtyInput) {
        qtyInput.max = stock;
        if (parseInt(qtyInput.value, 10) > stock) qtyInput.value = stock;
      }
    } else {
      stockStatus.textContent = 'Hết hàng';
      stockStatus.className = 'stock-status out-of-stock';
      if (buyBtn) buyBtn.disabled = true;
      if (addCartBtn) addCartBtn.disabled = true;
    }
  }

  function showDetailMessage(msg, isError = false) {
    const el = document.getElementById('detailMessage');
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? '#e74c3c' : '#27ae60';
    el.style.display = 'block';
  }

  function renderProduct(product) {
    const { formatPrice } = window.ShoeApi;
    currentProduct = product;
    variants = Array.isArray(product.variants) ? product.variants : [];

    document.getElementById('p-img').src = product.image || '/assets/img/img2.png';
    document.getElementById('p-img').alt = product.name;
    document.getElementById('p-name').textContent = product.name;
    document.getElementById('p-price-old').textContent = formatPrice(product.price);
    document.getElementById('p-price-new').textContent = formatPrice(
      product.final_price ?? product.finalPrice ?? product.price
    );
    document.getElementById('p-desc').textContent = product.description || '';

    const discountBadge = document.getElementById('discountBadge');
    const discountPercent = document.getElementById('discountPercent');
    if (product.discount) {
      discountBadge.textContent = `${product.discount}%`;
      discountPercent.textContent = `-${product.discount}%`;
    }

    const ratingStars = document.getElementById('ratingStars');
    const reviewCount = document.getElementById('reviewCount');
    if (ratingStars) {
      const rating = Number(product.rating) || 4.5;
      let html = '';
      for (let i = 1; i <= 5; i++) {
        html += i <= Math.round(rating)
          ? '<i class="fa-solid fa-star"></i>'
          : '<i class="fa-regular fa-star"></i>';
      }
      ratingStars.innerHTML = html;
    }
    if (reviewCount) reviewCount.textContent = `(${product.reviews || 0} đánh giá)`;

    const uniqueColors = [...new Set(variants.map((v) => v.color))];
    const uniqueSizes = [...new Set(variants.map((v) => v.size))].sort((a, b) => a - b);

    const colorButtons = document.getElementById('colorButtons');
    colorButtons.innerHTML = '';
    uniqueColors.forEach((color, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-option' + (idx === 0 ? ' active' : '');
      btn.textContent = color;
      if (idx === 0) selectedColor = color;
      btn.addEventListener('click', () => {
        colorButtons.querySelectorAll('.color-option').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedColor = color;
        updateVariantStockUI();
      });
      colorButtons.appendChild(btn);
    });

    const sizeButtons = document.getElementById('sizeButtons');
    sizeButtons.innerHTML = '';
    uniqueSizes.forEach((size, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'size-option' + (idx === 0 ? ' active' : '');
      btn.textContent = size;
      if (idx === 0) selectedSize = size;
      btn.addEventListener('click', () => {
        sizeButtons.querySelectorAll('.size-option').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSize = size;
        updateVariantStockUI();
      });
      sizeButtons.appendChild(btn);
    });

    updateVariantStockUI();
  }

  async function addToCart(redirectToCheckout = false) {
    const variant = getSelectedVariant();
    if (!variant) {
      showDetailMessage('Vui lòng chọn size và màu sắc hợp lệ.', true);
      return;
    }
    const qty = Math.max(1, parseInt(document.getElementById('qty').value, 10) || 1);
    try {
      await window.ShoeApi.post('/api/cart/items', {
        variantId: variant.id,
        quantity: qty,
      });
      if (window.updateCartBadge) window.updateCartBadge();
      if (redirectToCheckout) {
        window.location.href = '/checkout';
      } else {
        showDetailMessage('✓ Đã thêm vào giỏ hàng!', false);
      }
    } catch (err) {
      if (err.status === 401) {
        window.location.href = '/login';
        return;
      }
      showDetailMessage(err.message, true);
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const productId = getProductId();
    if (!productId) return;

    const qtyInput = document.getElementById('qty');
    document.getElementById('minus')?.addEventListener('click', () => {
      const val = parseInt(qtyInput.value, 10) || 1;
      if (val > 1) qtyInput.value = val - 1;
    });
    document.getElementById('plus')?.addEventListener('click', () => {
      const val = parseInt(qtyInput.value, 10) || 1;
      const variant = getSelectedVariant();
      const max = variant ? variant.stock : 99;
      if (val < max) qtyInput.value = val + 1;
    });

    document.getElementById('addcart')?.addEventListener('click', () => addToCart(false));
    document.getElementById('buy')?.addEventListener('click', () => addToCart(true));

    try {
      const data = await window.ShoeApi.get(`/api/products/${encodeURIComponent(productId)}`);
      const product = (data && data.product) || data;
      renderProduct(product);
    } catch (err) {
      document.getElementById('p-name').textContent = 'Sản phẩm không tồn tại';
      showDetailMessage(err.message, true);
    }
  });
})();
