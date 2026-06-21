// ============================================================
// Envuelve controladores async para que cualquier excepcion
// se reenvie automaticamente a next(err) -> errorHandler,
// evitando try/catch repetido en cada controlador.
// ============================================================
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Helper para lanzar errores con status HTTP especifico.
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = { asyncHandler, httpError };
