const router = require('express').Router();
const Product = require('../models/Product');
const HttpError = require('../utils/httpError');
const { protect, admin } = require('../middleware/auth');

const FIELDS = ['name', 'description', 'price', 'image', 'category', 'countInStock'];
const pick = (body = {}) =>
  Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const filter = {};
  if (req.query.q) filter.name = { $regex: escapeRegex(String(req.query.q)), $options: 'i' };
  if (req.query.category) filter.category = String(req.query.category);

  const [products, total, categories] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
    Product.distinct('category'),
  ]);
  res.json({ products, page, pages: Math.max(1, Math.ceil(total / limit)), total, categories: categories.sort() });
});

router.get('/:id', async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(product);
});

router.post('/', protect, admin, async (req, res) => {
  const product = await Product.create(pick(req.body));
  res.status(201).json(product);
});

router.put('/:id', protect, admin, async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, pick(req.body), {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(product);
});

router.delete('/:id', protect, admin, async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  res.json({ message: 'Product deleted' });
});

module.exports = router;
