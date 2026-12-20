function notFound(req, res) {
  res.status(404).json({ message: `Not found: ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Server error';
  if (err.name === 'CastError') {
    status = 404;
    message = 'Resource not found';
  } else if (err.name === 'ValidationError') {
    status = 400;
  } else if (err.code === 11000) {
    status = 400;
    message = 'Duplicate value: ' + Object.keys(err.keyValue || {}).join(', ');
  }
  if (status >= 500 && process.env.NODE_ENV !== 'test') console.error(err);
  res.status(status).json({ message });
}

module.exports = { notFound, errorHandler };
