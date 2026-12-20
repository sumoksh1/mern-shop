const request = require('supertest');
const db = require('./setup');
const app = require('../src/app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');

beforeAll(db.start);
afterEach(db.clear);
afterAll(db.stop);

async function registerUser(overrides = {}) {
  const body = { name: 'Alice', email: 'alice@test.com', password: 'secret123', ...overrides };
  const res = await request(app).post('/api/auth/register').send(body);
  return res.body;
}

async function adminToken() {
  await User.create({
    name: 'Admin',
    email: 'admin@test.com',
    passwordHash: await User.hashPassword('adminpass'),
    isAdmin: true,
  });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'adminpass' });
  return res.body.token;
}

describe('health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('auth', () => {
  it('registers, logs in and returns the current user', async () => {
    const reg = await registerUser();
    expect(reg.token).toBeDefined();
    expect(reg.user).toMatchObject({ name: 'Alice', email: 'alice@test.com', isAdmin: false });
    expect(reg.user.passwordHash).toBeUndefined();

    const login = await request(app).post('/api/auth/login').send({ email: 'ALICE@test.com', password: 'secret123' });
    expect(login.status).toBe(200);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('alice@test.com');
  });

  it('rejects duplicate emails and short passwords', async () => {
    await registerUser();
    const dup = await request(app).post('/api/auth/register').send({ name: 'B', email: 'alice@test.com', password: 'secret123' });
    expect(dup.status).toBe(400);
    const short = await request(app).post('/api/auth/register').send({ name: 'B', email: 'b@test.com', password: '123' });
    expect(short.status).toBe(400);
  });

  it('rejects a wrong password and missing token', async () => {
    await registerUser();
    const bad = await request(app).post('/api/auth/login').send({ email: 'alice@test.com', password: 'nope' });
    expect(bad.status).toBe(401);
    const me = await request(app).get('/api/auth/me');
    expect(me.status).toBe(401);
  });
});

describe('products', () => {
  beforeEach(async () => {
    await Product.insertMany([
      { name: 'Red Shirt', price: 10, category: 'Clothing', countInStock: 5 },
      { name: 'Blue Shirt', price: 12, category: 'Clothing', countInStock: 5 },
      { name: 'Laptop', price: 900, category: 'Electronics', countInStock: 2 },
    ]);
  });

  it('lists with search, category filter and categories', async () => {
    const all = await request(app).get('/api/products');
    expect(all.body.total).toBe(3);
    expect(all.body.categories).toEqual(['Clothing', 'Electronics']);

    const search = await request(app).get('/api/products?q=shirt');
    expect(search.body.total).toBe(2);

    const cat = await request(app).get('/api/products?category=Electronics');
    expect(cat.body.products.map((p) => p.name)).toEqual(['Laptop']);
  });

  it('returns 404 for an unknown or malformed id', async () => {
    expect((await request(app).get('/api/products/000000000000000000000000')).status).toBe(404);
    expect((await request(app).get('/api/products/not-an-id')).status).toBe(404);
  });

  it('only lets admins create, update and delete', async () => {
    const { token: userToken } = await registerUser();
    const forbidden = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'X', price: 1 });
    expect(forbidden.status).toBe(403);

    const token = await adminToken();
    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Mug', price: 8, countInStock: 3 });
    expect(created.status).toBe(201);

    const updated = await request(app)
      .put(`/api/products/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ price: 9.5 });
    expect(updated.body.price).toBe(9.5);

    const invalid = await request(app)
      .put(`/api/products/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ price: -1 });
    expect(invalid.status).toBe(400);

    const deleted = await request(app)
      .delete(`/api/products/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);
  });
});

describe('orders', () => {
  const address = { address: '1 Main St', city: 'Delhi', postalCode: '110001', country: 'India' };

  it('computes the total from database prices and decrements stock', async () => {
    const p = await Product.create({ name: 'Book', price: 20, countInStock: 5 });
    const { token } = await registerUser();

    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ product: p._id, qty: 2, price: 0.01 }], shippingAddress: address });
    expect(res.status).toBe(201);
    expect(res.body.totalPrice).toBe(40);
    expect((await Product.findById(p._id)).countInStock).toBe(3);

    const mine = await request(app).get('/api/orders/mine').set('Authorization', `Bearer ${token}`);
    expect(mine.body).toHaveLength(1);
  });

  it('rejects orders above available stock and without login', async () => {
    const p = await Product.create({ name: 'Rare', price: 5, countInStock: 1 });
    const { token } = await registerUser();
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ product: p._id, qty: 2 }], shippingAddress: address });
    expect(res.status).toBe(400);

    const anon = await request(app).post('/api/orders').send({ items: [{ product: p._id, qty: 1 }], shippingAddress: address });
    expect(anon.status).toBe(401);
  });

  it('lets admins list orders and cancelling restores stock', async () => {
    const p = await Product.create({ name: 'Pen', price: 2, countInStock: 4 });
    const { token } = await registerUser();
    const order = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ product: p._id, qty: 3 }], shippingAddress: address });

    const userList = await request(app).get('/api/orders').set('Authorization', `Bearer ${token}`);
    expect(userList.status).toBe(403);

    const admin = await adminToken();
    const list = await request(app).get('/api/orders').set('Authorization', `Bearer ${admin}`);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].user.email).toBe('alice@test.com');

    const cancel = await request(app)
      .put(`/api/orders/${order.body._id}/status`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ status: 'cancelled' });
    expect(cancel.body.status).toBe('cancelled');
    expect((await Product.findById(p._id)).countInStock).toBe(4);
  });
});
