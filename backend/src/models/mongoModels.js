const mongoose = require('mongoose');
const { Schema } = mongoose;

// NOTA: USUARIO y ESPACIO ya NO viven en MongoDB — se movieron a PostgreSQL
// (ver database/schema.sql y backend/src/repositories/usuarioRepo.js / espacioRepo.js).
// Los modelos de abajo (Reserva, Log, Reporte) siguen en Mongo porque necesitan
// la flexibilidad de esquema y el índice TTL que no tiene sentido replicar en SQL.
// usuario_id/espacio_id ya no son ObjectId con ref: ahora son enteros que apuntan
// al id_usuario / id_sala de PostgreSQL (referencia cruzada por ID, sin FK a nivel de BD).

// ─── RESERVA ─────────────────────────────────────────────────────────────────
const reservaSchema = new Schema({
  usuario_id: { type: Number, required: true },
  espacio_id: { type: Number, required: true },
  fecha_reserva: { type: Date, required: true },
  // hora_inicio y hora_fin como strings HH:MM (deliberado):
  // el sistema gestiona franjas horarias que siempre se combinan con fecha_reserva,
  // por lo que ISODate introduciría redundancia de fecha y complejidad de timezone innecesaria.
  hora_inicio: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
  hora_fin: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
  estado: {
    type: String,
    enum: ['pendiente', 'confirmada', 'cancelada', 'expirada'],
    default: 'pendiente',
  },
  confirmada: { type: Boolean, default: false },
  // TTL: MongoDB elimina el documento automáticamente cuando llega esta fecha
  expira_en: { type: Date, sparse: true },
}, { timestamps: { createdAt: 'creado_en', updatedAt: 'actualizado_en' } });

// ─── LOG ──────────────────────────────────────────────────────────────────────
const logSchema = new Schema({
  tipo: { type: String, required: true },
  usuario_id: { type: Number },
  detalle: { type: Schema.Types.Mixed },
  ip: { type: String },
  creado_en: { type: Date, default: Date.now },
});

// ─── REPORTE ─────────────────────────────────────────────────────────────────
// Documentos analíticos variables: su lugar correcto es MongoDB, no el esquema SQL.
// La estructura varía según el tipo de reporte (ocupación, penalizaciones, etc.)
const reporteSchema = new Schema({
  tipo: { type: String, required: true, enum: ['ocupacion_diaria', 'ocupacion_semanal', 'sala_mas_solicitada', 'penalizaciones'] },
  generado_en: { type: Date, default: Date.now },
  generado_por: { type: Number },
  periodo: {
    desde: { type: String },
    hasta: { type: String },
  },
  datos: { type: Schema.Types.Mixed, required: true },
});

module.exports = {
  Reserva: mongoose.model('Reserva', reservaSchema),
  Log: mongoose.model('Log', logSchema),
  Reporte: mongoose.model('Reporte', reporteSchema),
};
