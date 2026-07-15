const espacioRepo = require('../repositories/espacioRepo');
const logger = require('../config/logger');

/**
 * @swagger
 * tags:
 *   name: Espacios
 *   description: Gestión de salas de estudio
 */

/**
 * @swagger
 * /api/espacios:
 *   get:
 *     summary: Listar todos los espacios disponibles
 *     tags: [Espacios]
 *     parameters:
 *       - in: query
 *         name: estado
 *         schema: { type: string, enum: [disponible, ocupada, reservada, mantenimiento, fuera_servicio] }
 *       - in: query
 *         name: capacidad_min
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Lista de espacios }
 */
const getEspacios = async (req, res, next) => {
  try {
    const espacios = await espacioRepo.findAll({
      estado: req.query.estado,
      capacidad_min: req.query.capacidad_min ? parseInt(req.query.capacidad_min) : undefined,
    });
    res.json({ status: 'ok', total: espacios.length, data: espacios });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/espacios/{id}:
 *   get:
 *     summary: Obtener un espacio por ID
 *     tags: [Espacios]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Datos del espacio }
 *       404: { description: Espacio no encontrado }
 */
const getEspacio = async (req, res, next) => {
  try {
    const espacio = await espacioRepo.findById(parseInt(req.params.id));
    if (!espacio) return res.status(404).json({ status: 'error', message: 'Espacio no encontrado' });
    res.json({ status: 'ok', data: espacio });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/espacios:
 *   post:
 *     summary: Crear nuevo espacio (solo admin)
 *     tags: [Espacios]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre_sala, capacidad, ubicacion]
 *             properties:
 *               nombre_sala: { type: string, example: "Sala de Estudio A" }
 *               capacidad: { type: integer, example: 20 }
 *               ubicacion: { type: string, example: "Planta Baja, Biblioteca" }
 *               equipamiento: { type: array, items: { type: string }, example: ["proyector HDMI", "enchufes"] }
 *     responses:
 *       201: { description: Espacio creado }
 */
const createEspacio = async (req, res, next) => {
  try {
    const espacio = await espacioRepo.create(req.body);
    logger.info(`Nuevo espacio creado: ${espacio.nombre_sala} por ${req.usuario.email}`);
    res.status(201).json({ status: 'ok', data: espacio });
  } catch (error) {
    if (error.code === '23505') { // unique_violation (nombre_sala duplicado)
      return res.status(409).json({ status: 'error', message: 'Ya existe una sala con ese nombre' });
    }
    next(error);
  }
};

/**
 * @swagger
 * /api/espacios/{id}:
 *   put:
 *     summary: Actualizar datos de un espacio (solo admin/gestor)
 *     tags: [Espacios]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Espacio actualizado }
 */
const updateEspacio = async (req, res, next) => {
  try {
    const espacio = await espacioRepo.update(parseInt(req.params.id), req.body);
    if (!espacio) return res.status(404).json({ status: 'error', message: 'Espacio no encontrado' });
    logger.info(`Espacio ${espacio.nombre_sala} actualizado por ${req.usuario.email}`);
    res.json({ status: 'ok', data: espacio });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/espacios/{id}/estado:
 *   patch:
 *     summary: Cambiar estado de un espacio (solo gestor/admin)
 *     tags: [Espacios]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [estado]
 *             properties:
 *               estado: { type: string, enum: [disponible, ocupada, reservada, mantenimiento, fuera_servicio] }
 *     responses:
 *       200: { description: Estado actualizado }
 */
const updateEstado = async (req, res, next) => {
  try {
    const { estado } = req.body;
    const espacio = await espacioRepo.updateEstado(parseInt(req.params.id), estado);
    if (!espacio) return res.status(404).json({ status: 'error', message: 'Espacio no encontrado' });
    logger.info(`Estado de ${espacio.nombre_sala} → ${estado} por ${req.usuario.email}`);
    res.json({ status: 'ok', data: espacio });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/espacios/{id}:
 *   delete:
 *     summary: Eliminar un espacio (solo admin)
 *     tags: [Espacios]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Espacio eliminado }
 */
const deleteEspacio = async (req, res, next) => {
  try {
    const eliminado = await espacioRepo.deleteById(parseInt(req.params.id));
    if (!eliminado) return res.status(404).json({ status: 'error', message: 'Espacio no encontrado' });
    logger.info(`Espacio ${eliminado.nombre_sala} eliminado por ${req.usuario.email}`);
    res.json({ status: 'ok', message: 'Espacio eliminado correctamente' });
  } catch (error) { next(error); }
};

module.exports = { getEspacios, getEspacio, createEspacio, updateEspacio, updateEstado, deleteEspacio };
