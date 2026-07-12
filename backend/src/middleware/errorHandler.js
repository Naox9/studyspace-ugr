const logger = require('../config/logger');

// ─── MANEJADOR GLOBAL DE ERRORES ──────────────────────────────────────────────
// Captura cualquier error no tratado y responde con formato JSON estandarizado
const errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Error interno del servidor';

  // Errores de Mongoose
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map(e => e.message).join(', ');
  }
  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `Ya existe un registro con ese ${field}`;
  }
  if (err.name === 'CastError') {
    status = 400;
    message = 'ID con formato inválido';
  }

  // Errores de PostgreSQL
  if (err.code === '23505') { status = 409; message = 'Registro duplicado en la base de datos'; }
  if (err.code === '23503') { status = 400; message = 'Referencia a un registro inexistente'; }
  if (err.code === '23514') { status = 400; message = 'Violación de restricción de la base de datos'; }

  // Log de errores 5xx
  if (status >= 500) {
    logger.error(`${status} - ${message} - ${req.method} ${req.originalUrl}`, {
      stack: err.stack,
      body: req.body,
    });
  }

  res.status(status).json({
    status: 'error',
    message,
    timestamp: new Date().toISOString(),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

// ─── 404 NOT FOUND ────────────────────────────────────────────────────────────
const notFound = (req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    timestamp: new Date().toISOString(),
  });
};

module.exports = { errorHandler, notFound };
