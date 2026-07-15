const usuarioRepo = require('../repositories/usuarioRepo');
const { generarReporteOcupacion, obtenerReportes } = require('../services/reporteService');

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Panel de administración (solo admin)
 */

/**
 * @swagger
 * /api/admin/usuarios:
 *   get:
 *     summary: Listar todos los usuarios
 *     tags: [Admin]
 *     responses:
 *       200: { description: Lista de usuarios }
 */
const getUsuarios = async (req, res, next) => {
  try {
    const usuarios = (await usuarioRepo.findAll()).map(usuarioRepo.sinDatosSensibles);
    res.json({ status: 'ok', total: usuarios.length, data: usuarios });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/admin/usuarios/{id}:
 *   patch:
 *     summary: Actualizar rol o datos de un usuario
 *     tags: [Admin]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rol: { type: string, enum: [estudiante, gestor, admin] }
 *               puntos_penalizacion: { type: integer, minimum: 0 }
 *     responses:
 *       200: { description: Usuario actualizado }
 */
const updateUsuario = async (req, res, next) => {
  try {
    const { rol, puntos_penalizacion } = req.body;
    const usuario = await usuarioRepo.updateRolYPenalizacion(parseInt(req.params.id), { rol, puntos_penalizacion });
    if (!usuario) return res.status(404).json({ status: 'error', message: 'Usuario no encontrado' });
    res.json({ status: 'ok', data: usuarioRepo.sinDatosSensibles(usuario) });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/admin/usuarios/{id}:
 *   delete:
 *     summary: Eliminar un usuario
 *     tags: [Admin]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Usuario eliminado }
 */
const deleteUsuario = async (req, res, next) => {
  try {
    const eliminado = await usuarioRepo.deleteById(parseInt(req.params.id));
    if (!eliminado) return res.status(404).json({ status: 'error', message: 'Usuario no encontrado' });
    res.json({ status: 'ok', message: 'Usuario eliminado correctamente' });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/admin/reportes:
 *   post:
 *     summary: Generar reporte de ocupación por periodo
 *     tags: [Admin]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [desde, hasta]
 *             properties:
 *               desde: { type: string, format: date, example: "2026-07-01" }
 *               hasta: { type: string, format: date, example: "2026-07-07" }
 *     responses:
 *       201: { description: Reporte generado y guardado en MongoDB }
 */
const generarReporte = async (req, res, next) => {
  try {
    const { desde, hasta } = req.body;
    if (!desde || !hasta) {
      return res.status(400).json({ status: 'error', message: 'Se requieren los campos desde y hasta' });
    }
    const reporte = await generarReporteOcupacion(desde, hasta, req.usuario._id);
    res.status(201).json({ status: 'ok', data: reporte });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/admin/reportes:
 *   get:
 *     summary: Obtener últimos reportes generados
 *     tags: [Admin]
 *     responses:
 *       200: { description: Lista de reportes }
 */
const getReportes = async (req, res, next) => {
  try {
    const reportes = await obtenerReportes(parseInt(req.query.limit) || 10);
    res.json({ status: 'ok', total: reportes.length, data: reportes });
  } catch (error) { next(error); }
};

module.exports = { getUsuarios, updateUsuario, deleteUsuario, generarReporte, getReportes };
