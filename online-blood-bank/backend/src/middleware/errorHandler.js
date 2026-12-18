function errorHandler(err, req, res, next) {
  console.error(err);
  const knownErrors = {
    P2002: { status: 409, message: 'A record with that unique value already exists' },
    P2025: { status: 404, message: 'The requested record was not found' },
  };
  const knownError = knownErrors[err.code];
  const status = knownError?.status || err.statusCode || 500;
  res.status(status).json({
    error: knownError?.message || (status < 500 ? err.message : 'Internal Server Error'),
  });
}

module.exports = errorHandler;
