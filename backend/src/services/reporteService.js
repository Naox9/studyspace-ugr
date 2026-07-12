const { Reserva, Espacio, Reporte } = require('../models/mongoModels');
const logger = require('../config/logger');

// ─── GENERAR REPORTE DE OCUPACIÓN SEMANAL ────────────────────────────────────
const generarReporteOcupacion = async (desde, hasta, generadoPor) => {
  const desdeDate = new Date(desde);
  const hastaDate = new Date(hasta);

  const reservas = await Reserva.find({
    fecha_reserva: { $gte: desdeDate, $lte: hastaDate },
    estado: { $in: ['confirmada', 'expirada'] },
  }).populate('espacio_id');

  // Agrupar por sala
  const porSala = {};
  for (const r of reservas) {
    if (!r.espacio_id) continue;
    const id = String(r.espacio_id._id);
    if (!porSala[id]) {
      porSala[id] = {
        id_sala: id,
        nombre_sala: r.espacio_id.nombre_sala,
        total_reservas: 0,
        confirmadas: 0,
        expiradas: 0,
      };
    }
    porSala[id].total_reservas++;
    if (r.estado === 'confirmada') porSala[id].confirmadas++;
    if (r.estado === 'expirada') porSala[id].expiradas++;
  }

  const datos = Object.values(porSala).sort((a, b) => b.total_reservas - a.total_reservas);
  const salasMasSolicitada = datos[0] || null;

  const reporte = await Reporte.create({
    tipo: 'ocupacion_semanal',
    generado_por: generadoPor,
    periodo: { desde, hasta },
    datos: {
      resumen: { total_reservas: reservas.length, por_sala: datos },
      sala_mas_solicitada: salasMasSolicitada,
    },
  });

  logger.info(`📊 Reporte de ocupación generado: ${desde} → ${hasta}`);
  return reporte;
};

// ─── OBTENER ÚLTIMOS REPORTES ────────────────────────────────────────────────
const obtenerReportes = async (limit = 10) => {
  return Reporte.find({}).sort({ generado_en: -1 }).limit(limit).populate('generado_por', 'nombre email');
};

module.exports = { generarReporteOcupacion, obtenerReportes };
