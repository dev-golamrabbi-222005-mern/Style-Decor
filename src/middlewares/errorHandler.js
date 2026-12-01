function notFoundHandler(req, res) {
  res.status(404).send({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, _next) {
  const status = err.statusCode || err.status || 500;
  const isProd = process.env.NODE_ENV === "production";
  if (status >= 500) {
    console.error("Unhandled Server Error:", err);
  }
  res.status(status).send({
    message: status >= 500 && isProd ? "Internal Server Error" : err.message || "Server Error",
  });
}

module.exports = { notFoundHandler, errorHandler };
