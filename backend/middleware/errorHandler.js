function notFound(req, res) {
  res.status(404).json({ success: false, error: 'Endpoint not found' });
}

function errorHandler(err, req, res, next) {
  console.error('[STARXI ERROR]', {
    message: err.message,
    path: req.path,
    method: req.method,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  res.status(err.status || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
  });
}

module.exports = { notFound, errorHandler };