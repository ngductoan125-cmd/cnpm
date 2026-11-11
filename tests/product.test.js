const express = require('express');
const session = require('express-session');
const request = require('supertest');
const bcrypt = require('bcrypt');
const { getDb, closeDb } = require('../src/config/db');
const authRoutes = require('../src/routes/authRoutes');
const productRoutes = require('../src/routes/productRoutes');

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(
    session({
      secret: 'test-secret',
      resave: false,
      saveUninitialized: false,
    })
  );
  app.use('/api/auth', authRoutes);
  app.use('/api', productRoutes);
  return app;
}

describe('Products & Admin Stock API (US02, US03, US06)', () => {
  let app;

  beforeAll(async () => {
    await closeDb();
    const db = await getDb(':memory:');
    app = createTestApp();

    const customerHash = await bcrypt.hash('Customer123!', 10);
    const adminHash = await bcrypt.hash('Admin123!', 10);

    await db.run(
      `INSERT INTO users (email, username, password_hash, fullname, role) VALUES (?, ?, ?, ?, ?)`,
      ['cust@test.com', 'cust1', customerHash, 'Customer One', 'customer']
    );
    await db.run(
      `INSERT INTO users (email, username, password_hash, fullname, role) VALUES (?, ?, ?, ?, ?)`,
      ['admin@test.com', 'admin1', adminHash, 'Admin One', 'admin']
    );

    // Seed products
    await db.run(
      `INSERT INTO products (id, name, brand, price, discount, final_price, image, description, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['p1', 'Nike Air Force 1', 'NIKE', 1000000, 10, 900000, '/img/nike1.jpg', 'Classic AF1', 1]
    );
    await db.run(
      `INSERT INTO products (id, name, brand, price, discount, final_price, image, description, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['p2', 'Adidas Ultraboost', 'ADIDAS', 1500000, 0, 1500000, '/img/adi1.jpg', 'Running shoe', 1]
    );
    await db.run(
      `INSERT INTO products (id, name, brand, price, discount, final_price, image, description, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['p3', 'Hidden Puma Suede', 'PUMA', 700000, 0, 700000, '/img/puma1.jpg', 'Hidden item', 0]
    );

    await db.run(
      `INSERT INTO product_variants (product_id, size, color, stock) VALUES (?, ?, ?, ?)`,
      ['p1', 41, 'White', 5]
    );
    await db.run(
      `INSERT INTO product_variants (product_id, size, color, stock) VALUES (?, ?, ?, ?)`,
      ['p1', 42, 'Black', 3]
    );
    await db.run(
      `INSERT INTO product_variants (product_id, size, color, stock) VALUES (?, ?, ?, ?)`,
      ['p2', 42, 'White', 4]
    );
    await db.run(
      `INSERT INTO product_variants (product_id, size, color, stock) VALUES (?, ?, ?, ?)`,
      ['p3', 40, 'Red', 2]
    );
  });

  afterAll(async () => {
    await closeDb();
  });

  test('GET /api/products returns active products with sizes, colors, and totalStock', async () => {
    const res = await request(app).get('/api/products');
    expect(res.statusCode).toBe(200);
    expect(res.body.products).toHaveLength(2);

    const p1 = res.body.products.find((p) => p.id === 'p1');
    expect(p1.sizes).toEqual([41, 42]);
    expect(p1.colors).toEqual(['Black', 'White']);
    expect(p1.totalStock).toBe(8);
  });

  test('GET /api/products supports brand, size, minPrice, maxPrice, and q filters', async () => {
    const byBrand = await request(app).get('/api/products?brand=nike');
    expect(byBrand.statusCode).toBe(200);
    expect(byBrand.body.products.map((p) => p.id)).toEqual(['p1']);

    const bySize = await request(app).get('/api/products?size=41');
    expect(bySize.statusCode).toBe(200);
    expect(bySize.body.products.map((p) => p.id)).toEqual(['p1']);

    const byPrice = await request(app).get('/api/products?minPrice=1000000&maxPrice=1600000');
    expect(byPrice.statusCode).toBe(200);
    expect(byPrice.body.products.map((p) => p.id)).toEqual(['p2']);

    const bySearch = await request(app).get('/api/products?q=Ultraboost');
    expect(bySearch.statusCode).toBe(200);
    expect(bySearch.body.products.map((p) => p.id)).toEqual(['p2']);
  });

  test('GET /api/products?includeInactive=true is ignored for non-admin and honored for admin', async () => {
    const anonRes = await request(app).get('/api/products?includeInactive=true');
    expect(anonRes.statusCode).toBe(200);
    expect(anonRes.body.products).toHaveLength(2);

    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({
      username: 'admin1',
      password: 'Admin123!',
    });

    const adminRes = await adminAgent.get('/api/products?includeInactive=true');
    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.body.products).toHaveLength(3);
  });

  test('GET /api/products/:id returns product details + variants, and hides inactive products from non-admins', async () => {
    const res = await request(app).get('/api/products/p1');
    expect(res.statusCode).toBe(200);
    expect(res.body.product.id).toBe('p1');
    expect(res.body.product.variants).toHaveLength(2);
    expect(res.body.product.variants[0]).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        size: expect.any(Number),
        color: expect.any(String),
        stock: expect.any(Number),
      })
    );

    const hiddenRes = await request(app).get('/api/products/p3');
    expect(hiddenRes.statusCode).toBe(404);

    const notFound = await request(app).get('/api/products/does-not-exist');
    expect(notFound.statusCode).toBe(404);
  });
});
