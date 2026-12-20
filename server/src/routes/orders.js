const router = require('express').Router();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const HttpError = require('../utils/httpError');
const { protect, admin } = require('../middleware/auth');

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

router.post('/', protect, async (req, res) => {
  const { items, shippingAddress } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, 'Cart is empty');
  const addr = shippingAddress || {};
  for (const k of ['address', 'city', 'postalCode', 'country']) {
    if (!addr[k] || !String(addr[k]).trim()) throw new HttpError(400, `Shipping ${k} is required`);
  }

  // Merge duplicate lines and validate input
  const qtyById = new Map();
  for (const it of items) {
    const id = String(it.product || '');
    const qty = parseInt(it.qty, 10);
    if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid product id');
    if (!Number.isInteger(qty) || qty < 1) throw new HttpError(400, 'Invalid quantity');
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  }

  // Prices come from the database, never from the client.
  const products = await Product.find({ _id: { $in: [...qtyById.keys()] } });
  if (products.length !== qtyById.size) throw new HttpError(400, 'One or more products no longer exist');

  const orderItems = products.map((p) => {
    const qty = qtyById.get(String(p._id));
    if (qty > p.countInStock) throw new HttpError(400, `Only ${p.countInStock} of "${p.name}" in stock`);
    return { product: p._id, name: p.name, image: p.image, price: p.price, qty };
  });

  // Reserve stock atomically per product; roll back if any fails (race with another buyer).
  const decremented = [];
  for (const it of orderItems) {
    const r = await Product.updateOne(
      { _id: it.product, countInStock: { $gte: it.qty } },
      { $inc: { countInStock: -it.qty } }
    );
    if (r.modifiedCount !== 1) {
      await Promise.all(
        decremented.map((d) => Product.updateOne({ _id: d.product }, { $inc: { countInStock: d.qty } }))
      );
      throw new HttpError(400, `"${it.name}" just sold out, please update your cart`);
    }
    decremented.push(it);
  }

  const totalPrice = Math.round(orderItems.reduce((s, i) => s + i.price * i.qty, 0) * 100) / 100;
  const order = await Order.create({
    user: req.user._id,
    items: orderItems,
    shippingAddress: {
      address: addr.address,
      city: addr.city,
      postalCode: addr.postalCode,
      country: addr.country,
    },
    totalPrice,
  });
  res.status(201).json(order);
});

router.get('/mine', protect, async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
});

router.get('/', protect, admin, async (_req, res) => {
  const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 });
  res.json(orders);
});

router.put('/:id/status', protect, admin, async (req, res) => {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) throw new HttpError(400, 'Invalid status');
  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, 'Order not found');
  if (status === 'cancelled' && order.status !== 'cancelled') {
    // Return stock to inventory
    await Promise.all(
      order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { countInStock: i.qty } }))
    );
  }
  order.status = status;
  await order.save();
  res.json(order);
});

module.exports = router;
