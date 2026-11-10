const crypto = require('crypto');
const productRepository = require('../repositories/ProductRepository');

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

class ProductService {
  async listProducts(filters = {}, currentUser = null) {
    const isAdmin = Boolean(currentUser && currentUser.role === 'admin');
    const includeInactive =
      isAdmin && (filters.includeInactive === true || filters.includeInactive === 'true');

    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      const min = Number(filters.minPrice);
      if (Number.isNaN(min) || min < 0) {
        throw createError('minPrice must be a non-negative number', 400);
      }
    }

    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      const max = Number(filters.maxPrice);
      if (Number.isNaN(max) || max < 0) {
        throw createError('maxPrice must be a non-negative number', 400);
      }
    }

    if (filters.size !== undefined && filters.size !== '') {
      const sz = Number(filters.size);
      if (!Number.isInteger(sz) || sz <= 0) {
        throw createError('size must be a positive integer', 400);
      }
    }

    const products = await productRepository.findAll({
      brand: filters.brand,
      size: filters.size,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      q: filters.q,
      includeInactive,
    });

    return products.map((p) => p.toJSON());
  }

  async getProductById(id, currentUser = null) {
    const product = await productRepository.findById(id);
    if (!product) {
      throw createError('Product not found', 404);
    }

    const isAdmin = Boolean(currentUser && currentUser.role === 'admin');
    if (!product.isActive && !isAdmin) {
      throw createError('Product not found', 404);
    }

    return product.toJSON();
  }

  validateVariantInput({ size, color, stock }) {
    const numericSize = Number(size);
    if (!Number.isInteger(numericSize) || numericSize <= 0) {
      throw createError('Variant size must be a positive integer', 400);
    }
    const cleanColor = typeof color === 'string' ? color.trim() : '';
    if (!cleanColor) {
      throw createError('Variant color is required', 400);
    }
    const numericStock = stock !== undefined ? Number(stock) : 0;
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      throw createError('Variant stock must be a non-negative integer', 400);
    }
    return { size: numericSize, color: cleanColor, stock: numericStock };
  }

  async createProduct(payload) {
    const { id, name, brand, price, discount = 0, finalPrice, image, description, isActive, variants } =
      payload || {};

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanBrand = typeof brand === 'string' ? brand.trim() : '';
    const numericPrice = Number(price);
    const numericDiscount = Number(discount || 0);

    if (!cleanName || !cleanBrand || price === undefined || Number.isNaN(numericPrice) || numericPrice <= 0) {
      throw createError('name, brand, and a positive price are required', 400);
    }

    if (Number.isNaN(numericDiscount) || numericDiscount < 0 || numericDiscount > 100) {
      throw createError('discount must be between 0 and 100', 400);
    }

    const validatedVariants = [];
    if (variants !== undefined) {
      if (!Array.isArray(variants)) {
        throw createError('variants must be an array', 400);
      }
      for (const v of variants) {
        validatedVariants.push(this.validateVariantInput(v));
      }
    }

    const productId =
      typeof id === 'string' && id.trim()
        ? id.trim()
        : `prod_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    const existing = await productRepository.findById(productId);
    if (existing) {
      throw createError('Product ID already exists', 409);
    }

    const created = await productRepository.createProduct(
      {
        id: productId,
        name: cleanName,
        brand: cleanBrand,
        price: numericPrice,
        discount: numericDiscount,
        finalPrice,
        image: typeof image === 'string' && image.trim() ? image.trim() : '/assets/img/default.jpg',
        description: typeof description === 'string' ? description.trim() : '',
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
      validatedVariants
    );

    return created.toJSON();
  }

  async updateProduct(id, payload = {}) {
    const existing = await productRepository.findById(id);
    if (!existing) {
      throw createError('Product not found', 404);
    }

    const updates = {};
    if (payload.name !== undefined) {
      const cleanName = typeof payload.name === 'string' ? payload.name.trim() : '';
      if (!cleanName) throw createError('name cannot be empty', 400);
      updates.name = cleanName;
    }
    if (payload.brand !== undefined) {
      const cleanBrand = typeof payload.brand === 'string' ? payload.brand.trim() : '';
      if (!cleanBrand) throw createError('brand cannot be empty', 400);
      updates.brand = cleanBrand;
    }
    if (payload.price !== undefined) {
      const numericPrice = Number(payload.price);
      if (Number.isNaN(numericPrice) || numericPrice <= 0) {
        throw createError('price must be a positive number', 400);
      }
      updates.price = numericPrice;
    }
    if (payload.discount !== undefined) {
      const numericDiscount = Number(payload.discount);
      if (Number.isNaN(numericDiscount) || numericDiscount < 0 || numericDiscount > 100) {
        throw createError('discount must be between 0 and 100', 400);
      }
      updates.discount = numericDiscount;
    }
    if (payload.finalPrice !== undefined) {
      const numericFinal = Number(payload.finalPrice);
      if (Number.isNaN(numericFinal) || numericFinal < 0) {
        throw createError('finalPrice must be a non-negative number', 400);
      }
      updates.finalPrice = numericFinal;
    }
    if (payload.image !== undefined) updates.image = String(payload.image).trim();
    if (payload.description !== undefined) updates.description = String(payload.description).trim();
    if (payload.isActive !== undefined) updates.isActive = Boolean(payload.isActive);

    const updated = await productRepository.updateProduct(id, updates);
    return updated.toJSON();
  }

  async toggleProductActive(id) {
    const updated = await productRepository.toggleActive(id);
    if (!updated) {
      throw createError('Product not found', 404);
    }
    return updated.toJSON();
  }

  async upsertVariant(productId, variantData) {
    const product = await productRepository.findById(productId);
    if (!product) {
      throw createError('Product not found', 404);
    }

    const validated = this.validateVariantInput(variantData || {});
    const variant = await productRepository.upsertVariant(productId, validated);
    return variant.toJSON();
  }

  async updateVariantStock(variantId, stock) {
    const numericId = Number(variantId);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      throw createError('Invalid variantId', 400);
    }

    const numericStock = Number(stock);
    if (stock === undefined || stock === null || stock === '' || !Number.isInteger(numericStock) || numericStock < 0) {
      throw createError('stock must be a non-negative integer', 400);
    }

    const updated = await productRepository.updateVariantStock(numericId, numericStock);
    if (!updated) {
      throw createError('Variant not found', 404);
    }

    return updated.toJSON();
  }
}

module.exports = new ProductService();
