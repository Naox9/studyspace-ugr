const { Reserva, Reporte } = require('../models/mongoModels');
const espacioRepo = require('../repositories/espacioRepo');
const usuarioRepo = require('../repositories/usuarioRepo');
const logger = require('../config/logger');

// ─── GENERAR REPORTE DE OCUPACIÓN SEMANAL ────────────────────────────────────
const generarReporteOcupacion = async (desde, hasta, generadoPor) => {
  const desdeDate = new Date(desde);
  const hastaDate = new Date(hasta);

  const reservas = await Reserva.find({
    fecha_reserva: { $gte: desdeDate, $lte: hastaDate },
    estado: { $in: ['confirmada', 'expirada'] },
  }).lean();

  // Los nombres de sala viven en PostgreSQL: se piden todos de golpe (sin N+1)
  const idsSala = [...new Set(reservas.map(r => r.espacio_id))];
  const espacios = await espacioRepo.findByIds(idsSala);
  const espacioPorId = Object.fromEntries(espacios.map(e => [String(e.id_sala), e]));

  // Agrupar por sala
  const porSala = {};
  for (const r of reservas) {
    const espacio = espacioPorId[String(r.espacio_id)];
    if (!espacio) continue;
    const id = String(espacio.id_sala);
    if (!porSala[id]) {
      porSala[id] = {
        id_sala: id,
        nombre_sala: espacio.nombre_sala,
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
    generado_por: parseInt(generadoPor),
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
  const reportes = await Reporte.find({}).sort({ generado_en: -1 }).limit(limit).lean();

  // generado_por es un id de usuario de PostgreSQL: se enriquece con nombre/email
  const idsUsuario = [...new Set(reportes.map(r => r.generado_por).filter(Boolean))];
  const usuarios = await Promise.all(idsUsuario.map(id => usuarioRepo.findById(id)));
  const usuarioPorId = Object.fromEntries(usuarios.filter(Boolean).map(u => [u.id_usuario, u]));

  return reportes.map(r => ({
    ...r,
    generado_por: usuarioPorId[r.generado_por]
      ? { _id: usuarioPorId[r.generado_por]._id, nombre: usuarioPorId[r.generado_por].nombre, email: usuarioPorId[r.generado_por].email }
      : r.generado_por,
  }));
};

module.exports = { generarReporteOcupacion, obtenerReportes };
