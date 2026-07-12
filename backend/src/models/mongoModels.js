const mongoose = require('mongoose');
const { Schema } = mongoose;

// ─── USUARIO ─────────────────────────────────────────────────────────────────
const usuarioSchema = new Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 50 },
  apellidos: { type: String, required: true, trim: true, maxlength: 100 },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    match: [/^[^\s@]+@correo\.ugr\.es$/, 'El email debe ser @correo.ugr.es'],
  },
  password: { type: String, required: true, select: false },
  rol: { type: String, enum: ['estudiante', 'gestor', 'admin'], default: 'estudiante' },
  puntos_penalizacion: { type: Number, default: 0, min: 0 },
  google_id: { type: String, sparse: true },
  refresh_token: { type: String, select: false },
}, { timestamps: { createdAt: 'creado_en', updatedAt: 'actualizado_en' } });

// ─── ESPACIO ─────────────────────────────────────────────────────────────────
const espacioSchema = new Schema({
  nombre_sala: { type: String, required: true, unique: true, trim: true, maxlength: 50 },
  capacidad: { type: Number, required: true, min: 1 },
  ubicacion: { type: String, required: true, trim: true },
  estado: {
    type: String,
    enum: ['disponible', 'ocupada', 'reservada', 'mantenimiento', 'fuera_servicio'],
    default: 'disponible',
  },
  // Array embebido: aprovechar flexibilidad de MongoDB (no necesita tabla separada como en SQL)
  equipamiento: [{ type: String, trim: true }],
}, { timestamps: { createdAt: 'creado_en', updatedAt: 'actualizado_en' } });

// ─── RESERVA ─────────────────────────────────────────────────────────────────
const reservaSchema = new Schema({
  usuario_id: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
  espacio_id: { type: Schema.Types.ObjectId, ref: 'Espacio', required: true },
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
  usuario_id: { type: Schema.Types.ObjectId, ref: 'Usuario' },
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
  generado_por: { type: Schema.Types.ObjectId, ref: 'Usuario' },
  periodo: {
    desde: { type: String },
    hasta: { type: String },
  },
  datos: { type: Schema.Types.Mixed, required: true },
});

module.exports = {
  Usuario: mongoose.model('Usuario', usuarioSchema),
  Espacio: mongoose.model('Espacio', espacioSchema),
  Reserva: mongoose.model('Reserva', reservaSchema),
  Log: mongoose.model('Log', logSchema),
  Reporte: mongoose.model('Reporte', reporteSchema),
};
