const { body, param, validationResult } = require('express-validator');

// ─── EJECUTAR VALIDACIONES ────────────────────────────────────────────────────
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      status: 'error',
      message: 'Error de validación',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
      timestamp: new Date().toISOString(),
    });
  }
  next();
};

// ─── REGLAS DE VALIDACIÓN ────────────────────────────────────────────────────

const registerRules = [
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio').isLength({ max: 50 }),
  body('apellidos').trim().notEmpty().withMessage('Los apellidos son obligatorios').isLength({ max: 100 }),
  body('email')
    .trim().isEmail().withMessage('Email inválido')
    .matches(/@correo\.ugr\.es$/).withMessage('El email debe ser @correo.ugr.es'),
  body('password')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
    .matches(/\d/).withMessage('La contraseña debe contener al menos un número'),
  body('rol').optional().isIn(['estudiante', 'gestor', 'admin']).withMessage('Rol inválido'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Email inválido'),
  body('password').notEmpty().withMessage('La contraseña es obligatoria'),
];

const espacioRules = [
  body('nombre_sala').trim().notEmpty().withMessage('El nombre de la sala es obligatorio').isLength({ max: 50 }),
  body('capacidad').isInt({ min: 1 }).withMessage('La capacidad debe ser mayor que 0'),
  body('ubicacion').trim().notEmpty().withMessage('La ubicación es obligatoria'),
  body('estado').optional().isIn(['disponible', 'mantenimiento', 'fuera_servicio']),
  body('equipamiento').optional().isArray().withMessage('El equipamiento debe ser un array'),
];

const reservaRules = [
  body('espacio_id').notEmpty().withMessage('El ID del espacio es obligatorio'),
  body('fecha_reserva')
    .isISO8601().withMessage('Formato de fecha inválido (ISO8601)')
    .custom((value) => {
      if (new Date(value) < new Date().setHours(0, 0, 0, 0)) {
        throw new Error('No se puede reservar en una fecha pasada');
      }
      return true;
    }),
  body('hora_inicio')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('hora_inicio debe tener formato HH:MM'),
  body('hora_fin')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('hora_fin debe tener formato HH:MM')
    .custom((hora_fin, { req }) => {
      if (hora_fin <= req.body.hora_inicio) {
        throw new Error('hora_fin debe ser posterior a hora_inicio');
      }
      return true;
    }),
];

const mongoIdRule = (field) => [
  param(field).isMongoId().withMessage(`El ${field} debe ser un ID válido de MongoDB`),
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  espacioRules,
  reservaRules,
  mongoIdRule,
};
