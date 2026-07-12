const nodemailer = require('nodemailer');
const axiosRetry = require('axios-retry').default;
const axios = require('axios');
const logger = require('../config/logger');

// Configurar axios-retry con backoff exponencial (resiliencia)
axiosRetry(axios, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) => axiosRetry.isNetworkOrIdempotentRequestError(error),
});

// ─── TRANSPORTER NODEMAILER ──────────────────────────────────────────────────
const createTransporter = () => nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  // Timeout de 5 segundos — si el servicio falla, no bloquea la respuesta al cliente
  connectionTimeout: 5000,
  greetingTimeout: 5000,
});

// ─── ENVIAR EMAIL (con manejo de errores resiliente) ─────────────────────────
const sendEmail = async ({ to, subject, html }) => {
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"StudySpace UGR" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    logger.info(`📧 Email enviado a ${to}: ${subject}`);
    return true;
  } catch (error) {
    // Si falla el email, solo se loguea — NO interrumpe el flujo principal
    logger.error(`❌ Error al enviar email a ${to}: ${error.message}`);
    return false;
  }
};

// ─── PLANTILLAS DE EMAIL ─────────────────────────────────────────────────────

const emailConfirmacionReserva = async (usuario, reserva, espacio) => {
  return sendEmail({
    to: usuario.email,
    subject: '✅ Reserva confirmada - StudySpace UGR',
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px">
        <h2 style="color:#1d4ed8">Reserva confirmada</h2>
        <p>Hola <strong>${usuario.nombre}</strong>,</p>
        <p>Tu reserva ha sido registrada correctamente:</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <tr><td style="padding:8px;border:1px solid #e5e7eb;background:#f9fafb"><strong>Sala</strong></td><td style="padding:8px;border:1px solid #e5e7eb">${espacio.nombre_sala}</td></tr>
          <tr><td style="padding:8px;border:1px solid #e5e7eb;background:#f9fafb"><strong>Ubicación</strong></td><td style="padding:8px;border:1px solid #e5e7eb">${espacio.ubicacion}</td></tr>
          <tr><td style="padding:8px;border:1px solid #e5e7eb;background:#f9fafb"><strong>Fecha</strong></td><td style="padding:8px;border:1px solid #e5e7eb">${reserva.fecha_reserva.toISOString().split('T')[0]}</td></tr>
          <tr><td style="padding:8px;border:1px solid #e5e7eb;background:#f9fafb"><strong>Horario</strong></td><td style="padding:8px;border:1px solid #e5e7eb">${reserva.hora_inicio} - ${reserva.hora_fin}</td></tr>
        </table>
        <p style="background:#fef3c7;padding:12px;border-radius:6px">⚠️ <strong>Recuerda:</strong> Debes hacer el check-in en los primeros 15 minutos. Si no lo haces, la reserva se liberará automáticamente.</p>
        <p style="color:#6b7280;font-size:12px">StudySpace UGR — Universidad de Granada</p>
      </div>
    `,
  });
};

const emailRecordatorioCheckin = async (usuario, reserva, espacio) => {
  return sendEmail({
    to: usuario.email,
    subject: '⏰ Recuerda hacer check-in — StudySpace UGR',
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px">
        <h2 style="color:#d97706">Recordatorio de check-in</h2>
        <p>Hola <strong>${usuario.nombre}</strong>,</p>
        <p>Tu reserva en <strong>${espacio.nombre_sala}</strong> (${reserva.hora_inicio} - ${reserva.hora_fin}) comienza pronto.</p>
        <p style="background:#fee2e2;padding:12px;border-radius:6px">⏳ Tienes <strong>15 minutos</strong> desde la hora de inicio para confirmar tu asistencia. Si no lo haces, la reserva se cancelará automáticamente.</p>
        <a href="${process.env.FRONTEND_URL}/checkin/${reserva._id}" style="display:inline-block;background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;margin-top:12px">Hacer check-in ahora</a>
      </div>
    `,
  });
};

const emailCancelacion = async (usuario, reserva, espacio, motivo = 'cancelada por el usuario') => {
  return sendEmail({
    to: usuario.email,
    subject: '❌ Reserva cancelada — StudySpace UGR',
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px">
        <h2 style="color:#dc2626">Reserva cancelada</h2>
        <p>Hola <strong>${usuario.nombre}</strong>,</p>
        <p>Tu reserva en <strong>${espacio.nombre_sala}</strong> el <strong>${reserva.fecha_reserva.toISOString().split('T')[0]}</strong> (${reserva.hora_inicio} - ${reserva.hora_fin}) ha sido <strong>${motivo}</strong>.</p>
        <p style="color:#6b7280;font-size:12px">StudySpace UGR — Universidad de Granada</p>
      </div>
    `,
  });
};

module.exports = { emailConfirmacionReserva, emailRecordatorioCheckin, emailCancelacion };
