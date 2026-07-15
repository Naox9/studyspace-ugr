const jwt = require('jsonwebtoken');
const usuarioRepo = require('../repositories/usuarioRepo');
const logger = require('../config/logger');

// ─── VERIFICAR JWT ────────────────────────────────────────────────────────────
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        message: 'Token de acceso requerido',
        timestamp: new Date().toISOString(),
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    const usuario = await usuarioRepo.findById(decoded.id);
    if (!usuario) {
      return res.status(401).json({
        status: 'error',
        message: 'Usuario no encontrado',
        timestamp: new Date().toISOString(),
      });
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    logger.error(`Error de autenticación: ${error.message}`);
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'error',
        message: 'Token expirado. Usa el refresh token para renovarlo.',
        timestamp: new Date().toISOString(),
      });
    }
    return res.status(401).json({
      status: 'error',
      message: 'Token inválido',
      timestamp: new Date().toISOString(),
    });
  }
};

// ─── RBAC: CONTROL DE ACCESO POR ROL ─────────────────────────────────────────
// Uso: authorize('admin') o authorize('admin', 'gestor')
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        status: 'error',
        message: 'No autenticado',
        timestamp: new Date().toISOString(),
      });
    }
    if (!roles.includes(req.usuario.rol)) {
      logger.warn(`Acceso denegado: ${req.usuario.email} intentó acceder como [${roles.join(',')}]`);
      return res.status(403).json({
        status: 'error',
        message: `Acceso denegado. Se requiere uno de los roles: ${roles.join(', ')}`,
        timestamp: new Date().toISOString(),
      });
    }
    next();
  };
};

module.exports = { verifyToken, authorize };
