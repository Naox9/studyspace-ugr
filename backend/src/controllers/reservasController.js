const { Reserva, Espacio, Usuario } = require('../models/mongoModels');
const { confirmarCheckin } = require('../services/checkinService');
const { emailConfirmacionReserva, emailCancelacion } = require('../services/emailService');
const logger = require('../config/logger');

const LIMITE_HORAS_SEMANALES = 10;

// ─── CALCULAR HORAS ──────────────────────────────────────────────────────────
const calcularHoras = (horaInicio, horaFin) => {
  const [h1, m1] = horaInicio.split(':').map(Number);
  const [h2, m2] = horaFin.split(':').map(Number);
  return ((h2 * 60 + m2) - (h1 * 60 + m1)) / 60;
};

/**
 * @swagger
 * tags:
 *   name: Reservas
 *   description: Gestión de reservas de salas
 */

/**
 * @swagger
 * /api/reservas:
 *   post:
 *     summary: Crear una nueva reserva
 *     tags: [Reservas]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [espacio_id, fecha_reserva, hora_inicio, hora_fin]
 *             properties:
 *               espacio_id: { type: string }
 *               fecha_reserva: { type: string, format: date, example: "2026-07-15" }
 *               hora_inicio: { type: string, example: "10:00" }
 *               hora_fin: { type: string, example: "12:00" }
 *     responses:
 *       201: { description: Reserva creada }
 *       400: { description: Error de validación o límite semanal superado }
 *       409: { description: Conflicto de horario }
 */
const createReserva = async (req, res, next) => {
  try {
    const { espacio_id, fecha_reserva, hora_inicio, hora_fin } = req.body;
    const usuarioId = req.usuario._id;

    // 1. Verificar que el espacio existe y está disponible
    const espacio = await Espacio.findById(espacio_id);
    if (!espacio) return res.status(404).json({ status: 'error', message: 'Espacio no encontrado' });
    if (!['disponible', 'reservada'].includes(espacio.estado)) {
      return res.status(400).json({ status: 'error', message: `El espacio no está disponible (estado: ${espacio.estado})` });
    }

    // 2. Comprobar conflicto de horario para esa sala y fecha
    const conflicto = await Reserva.findOne({
      espacio_id,
      fecha_reserva: new Date(fecha_reserva),
      estado: { $in: ['pendiente', 'confirmada'] },
      $or: [
        { hora_inicio: { $lt: hora_fin }, hora_fin: { $gt: hora_inicio } },
      ],
    });
    if (conflicto) {
      return res.status(409).json({ status: 'error', message: 'Ya existe una reserva para ese espacio en ese horario' });
    }

    // 3. Verificar límite semanal de horas
    const inicioSemana = new Date(fecha_reserva);
    inicioSemana.setDate(inicioSemana.getDate() - inicioSemana.getDay());
    const finSemana = new Date(inicioSemana);
    finSemana.setDate(finSemana.getDate() + 6);

    const reservasSemana = await Reserva.find({
      usuario_id: usuarioId,
      fecha_reserva: { $gte: inicioSemana, $lte: finSemana },
      estado: { $in: ['pendiente', 'confirmada'] },
    });

    const horasReservadas = reservasSemana.reduce(
      (acc, r) => acc + calcularHoras(r.hora_inicio, r.hora_fin), 0
    );
    const horasNuevas = calcularHoras(hora_inicio, hora_fin);

    if (horasReservadas + horasNuevas > LIMITE_HORAS_SEMANALES) {
      return res.status(400).json({
        status: 'error',
        message: `Límite semanal superado. Llevas ${horasReservadas}h reservadas de ${LIMITE_HORAS_SEMANALES}h permitidas.`,
      });
    }

    // 4. Calcular tiempo de expiración automática (fecha_reserva + hora_inicio + 15 min)
    const [h, m] = hora_inicio.split(':').map(Number);
    const expira = new Date(fecha_reserva);
    expira.setHours(h, m + 15, 0, 0);

    // 5. Crear reserva
    const reserva = await Reserva.create({
      usuario_id: usuarioId,
      espacio_id,
      fecha_reserva: new Date(fecha_reserva),
      hora_inicio,
      hora_fin,
      expira_en: expira,
    });

    // 6. Email de confirmación (no bloquea la respuesta si falla)
    emailConfirmacionReserva(req.usuario, reserva, espacio);

    logger.info(`Nueva reserva: ${req.usuario.email} → ${espacio.nombre_sala} ${fecha_reserva} ${hora_inicio}-${hora_fin}`);
    res.status(201).json({ status: 'ok', data: reserva });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/reservas/mis-reservas:
 *   get:
 *     summary: Obtener reservas del usuario autenticado
 *     tags: [Reservas]
 *     responses:
 *       200: { description: Lista de reservas del usuario }
 */
const getMisReservas = async (req, res, next) => {
  try {
    const reservas = await Reserva.find({ usuario_id: req.usuario._id })
      .populate('espacio_id', 'nombre_sala ubicacion estado')
      .sort({ fecha_reserva: -1 });
    res.json({ status: 'ok', total: reservas.length, data: reservas });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/reservas/{id}/checkin:
 *   post:
 *     summary: Confirmar asistencia (check-in) en la sala
 *     tags: [Reservas]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Check-in confirmado }
 *       400: { description: Plazo de 15 minutos superado }
 *       410: { description: Reserva expirada }
 */
const checkin = async (req, res, next) => {
  try {
    const reserva = await confirmarCheckin(req.params.id, req.usuario._id);
    res.json({ status: 'ok', message: 'Check-in confirmado correctamente', data: reserva });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/reservas/{id}:
 *   delete:
 *     summary: Cancelar una reserva
 *     tags: [Reservas]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Reserva cancelada }
 */
const cancelarReserva = async (req, res, next) => {
  try {
    const reserva = await Reserva.findById(req.params.id).populate('espacio_id');
    if (!reserva) return res.status(404).json({ status: 'error', message: 'Reserva no encontrada' });

    const esPropia = String(reserva.usuario_id) === String(req.usuario._id);
    const esAdminOGestor = ['admin', 'gestor'].includes(req.usuario.rol);

    if (!esPropia && !esAdminOGestor) {
      return res.status(403).json({ status: 'error', message: 'No autorizado para cancelar esta reserva' });
    }
    if (['cancelada', 'expirada'].includes(reserva.estado)) {
      return res.status(400).json({ status: 'error', message: `La reserva ya está ${reserva.estado}` });
    }

    reserva.estado = 'cancelada';
    reserva.expira_en = undefined;
    await reserva.save();

    emailCancelacion(req.usuario, reserva, reserva.espacio_id);

    logger.info(`Reserva ${reserva._id} cancelada por ${req.usuario.email}`);
    res.json({ status: 'ok', message: 'Reserva cancelada correctamente' });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/reservas:
 *   get:
 *     summary: Listar todas las reservas (solo admin/gestor)
 *     tags: [Reservas]
 *     responses:
 *       200: { description: Lista de todas las reservas }
 */
const getAllReservas = async (req, res, next) => {
  try {
    const filtro = {};
    if (req.query.estado) filtro.estado = req.query.estado;
    if (req.query.espacio_id) filtro.espacio_id = req.query.espacio_id;

    const reservas = await Reserva.find(filtro)
      .populate('usuario_id', 'nombre apellidos email')
      .populate('espacio_id', 'nombre_sala ubicacion')
      .sort({ fecha_reserva: -1 })
      .limit(100);

    res.json({ status: 'ok', total: reservas.length, data: reservas });
  } catch (error) { next(error); }
};

module.exports = { createReserva, getMisReservas, checkin, cancelarReserva, getAllReservas };
