// ============================================================
// Manejador de errores centralizado.
// Cualquier `next(err)` o excepcion async (capturada por
// el wrapper asyncHandler) termina aqui, devolviendo JSON
// consistente en vez de HTML de stacktrace.
// ============================================================

function notFoundHandler(req, res) {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error('[ERROR]', err);

  let status = err.status || 500;
  if (err.code === 'LIMIT_FILE_SIZE') status = 413;
  const message = err.message || 'Error interno del servidor';

  res.status(status).json({ error: message });
}

module.exports = { notFoundHandler, errorHandler };
