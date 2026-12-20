const jwt = require('jsonwebtoken');
const User = require('../models/User');
const HttpError = require('../utils/httpError');

async function protect(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Not authorized, no token');
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Not authorized, invalid token');
  }
  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, 'Not authorized, user not found');
  req.user = user;
  next();
}

function admin(req, _res, next) {
  if (!req.user?.isAdmin) throw new HttpError(403, 'Admin access required');
  next();
}

function signToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

module.exports = { protect, admin, signToken };
