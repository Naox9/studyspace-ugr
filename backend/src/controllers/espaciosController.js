const { Espacio } = require('../models/mongoModels');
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
    const filtro = {};
    if (req.query.estado) filtro.estado = req.query.estado;
    if (req.query.capacidad_min) filtro.capacidad = { $gte: parseInt(req.query.capacidad_min) };

    const espacios = await Espacio.find(filtro).sort({ nombre_sala: 1 });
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
 *         schema: { type: string }
 *     responses:
 *       200: { description: Datos del espacio }
 *       404: { description: Espacio no encontrado }
 */
const getEspacio = async (req, res, next) => {
  try {
    const espacio = await Espacio.findById(req.params.id);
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
    const espacio = await Espacio.create(req.body);
    logger.info(`Nuevo espacio creado: ${espacio.nombre_sala} por ${req.usuario.email}`);
    res.status(201).json({ status: 'ok', data: espacio });
  } catch (error) { next(error); }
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
 *         schema: { type: string }
 *     responses:
 *       200: { description: Espacio actualizado }
 */
const updateEspacio = async (req, res, next) => {
  try {
    const espacio = await Espacio.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true,
    });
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
 *         schema: { type: string }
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
    const espacio = await Espacio.findByIdAndUpdate(
      req.params.id, { estado }, { new: true, runValidators: true }
    );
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
 *         schema: { type: string }
 *     responses:
 *       200: { description: Espacio eliminado }
 */
const deleteEspacio = async (req, res, next) => {
  try {
    const espacio = await Espacio.findByIdAndDelete(req.params.id);
    if (!espacio) return res.status(404).json({ status: 'error', message: 'Espacio no encontrado' });
    logger.info(`Espacio ${espacio.nombre_sala} eliminado por ${req.usuario.email}`);
    res.json({ status: 'ok', message: 'Espacio eliminado correctamente' });
  } catch (error) { next(error); }
};

module.exports = { getEspacios, getEspacio, createEspacio, updateEspacio, updateEstado, deleteEspacio };
