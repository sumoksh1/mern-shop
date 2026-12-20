const router = require('express').Router();
const User = require('../models/User');
const HttpError = require('../utils/httpError');
const { protect, signToken } = require('../middleware/auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) throw new HttpError(400, 'Name, email and password are required');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Invalid email');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  if (await User.exists({ email: email.toLowerCase() })) throw new HttpError(400, 'Email already registered');

  const user = await User.create({ name, email, passwordHash: await User.hashPassword(password) });
  res.status(201).json({ user: user.toPublic(), token: signToken(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw new HttpError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user || !(await user.matchPassword(password))) throw new HttpError(401, 'Invalid email or password');
  res.json({ user: user.toPublic(), token: signToken(user) });
});

router.get('/me', protect, (req, res) => {
  res.json({ user: req.user.toPublic() });
});

module.exports = router;
