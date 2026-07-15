const cron = require('node-cron');
const { Reserva } = require('../models/mongoModels');
const usuarioRepo = require('../repositories/usuarioRepo');
const espacioRepo = require('../repositories/espacioRepo');
const { emailCancelacion } = require('./emailService');
const logger = require('../config/logger');

// ─── CHECK-IN: CONFIRMAR ASISTENCIA ─────────────────────────────────────────
const confirmarCheckin = async (reservaId, usuarioId) => {
  const reserva = await Reserva.findById(reservaId);

  if (!reserva) throw Object.assign(new Error('Reserva no encontrada'), { status: 404 });
  if (reserva.usuario_id !== usuarioId) {
    throw Object.assign(new Error('No autorizado para hacer check-in en esta reserva'), { status: 403 });
  }
  if (reserva.estado !== 'pendiente') {
    throw Object.assign(new Error(`No se puede hacer check-in en una reserva con estado: ${reserva.estado}`), { status: 400 });
  }

  // Verificar que estamos dentro del margen de 15 minutos
  const ahora = new Date();
  const [h, m] = reserva.hora_inicio.split(':').map(Number);
  const inicioReserva = new Date(reserva.fecha_reserva);
  inicioReserva.setHours(h, m, 0, 0);

  const minutosDesdeInicio = (ahora - inicioReserva) / 60000;

  if (minutosDesdeInicio > 15) {
    reserva.estado = 'expirada';
    await reserva.save();
    throw Object.assign(
      new Error('El plazo de 15 minutos para el check-in ha expirado. La reserva ha sido cancelada.'),
      { status: 410 }
    );
  }

  // Confirmar check-in
  reserva.confirmada = true;
  reserva.estado = 'confirmada';
  reserva.expira_en = undefined; // Quitar el TTL — ya no debe auto-eliminarse
  await reserva.save();

  logger.info(`✅ Check-in confirmado: reserva ${reservaId} por usuario ${usuarioId}`);
  return reserva;
};

// ─── CRON JOB: AUTO-EXPIRAR RESERVAS SIN CHECK-IN ────────────────────────────
// Se ejecuta cada minuto. Busca reservas pendientes cuyo plazo de 15 min ya pasó.
const iniciarCronAutoExpiracion = () => {
  cron.schedule('* * * * *', async () => {
    try {
      const ahora = new Date();
      const hace15min = new Date(ahora.getTime() - 15 * 60 * 1000);

      // Buscar reservas pendientes cuya hora de inicio ya pasó hace más de 15 min
      const reservasExpiradas = await Reserva.find({
        estado: 'pendiente',
        confirmada: false,
        fecha_reserva: { $lte: ahora },
      });

      for (const reserva of reservasExpiradas) {
        const [h, m] = reserva.hora_inicio.split(':').map(Number);
        const inicioReserva = new Date(reserva.fecha_reserva);
        inicioReserva.setHours(h, m, 0, 0);

        if (inicioReserva <= hace15min) {
          reserva.estado = 'expirada';
          await reserva.save();

          logger.warn(`⏰ Reserva ${reserva._id} expirada automáticamente (sin check-in)`);

          // usuario_id/espacio_id ahora son enteros de Postgres: se busca el
          // detalle ahí para poder notificar por email y sumar la penalización.
          const [usuario, espacio] = await Promise.all([
            usuarioRepo.findById(reserva.usuario_id),
            espacioRepo.findById(reserva.espacio_id),
          ]);

          if (usuario && espacio) {
            await emailCancelacion(usuario, reserva, espacio, 'expirada automáticamente por falta de check-in');
            await usuarioRepo.incrementarPenalizacion(usuario.id_usuario);
          }
        }
      }
    } catch (error) {
      logger.error(`Error en cron de auto-expiración: ${error.message}`);
    }
  });

  logger.info('🕐 Cron de auto-expiración de reservas iniciado (cada 1 min)');
};

module.exports = { confirmarCheckin, iniciarCronAutoExpiracion };
