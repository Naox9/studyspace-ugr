const authService = require('../services/authService');
const logger = require('../config/logger');

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Registro, login y gestión de tokens
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Registrar nuevo usuario
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre, apellidos, email, password]
 *             properties:
 *               nombre: { type: string, example: "Naoufal" }
 *               apellidos: { type: string, example: "Zikar" }
 *               email: { type: string, example: "naoufal@correo.ugr.es" }
 *               password: { type: string, example: "MiPassword123" }
 *               rol: { type: string, enum: [estudiante, gestor, admin], default: estudiante }
 *     responses:
 *       201: { description: Usuario creado correctamente }
 *       400: { description: Error de validación }
 *       409: { description: Email ya registrado }
 */
const register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.status(201).json({ status: 'ok', data: { usuario: result.usuario, accessToken: result.accessToken } });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Iniciar sesión
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: "naoufal@correo.ugr.es" }
 *               password: { type: string, example: "MiPassword123" }
 *     responses:
 *       200: { description: Login exitoso, devuelve accessToken }
 *       401: { description: Credenciales incorrectas }
 */
const login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.status(200).json({ status: 'ok', data: { usuario: result.usuario, accessToken: result.accessToken } });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Renovar access token usando refresh token (cookie httpOnly)
 *     tags: [Auth]
 *     security: []
 *     responses:
 *       200: { description: Nuevo accessToken generado }
 *       401: { description: Refresh token inválido o expirado }
 */
const refresh = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) return res.status(401).json({ status: 'error', message: 'Refresh token no encontrado' });
    const result = await authService.refreshAccessToken(refreshToken);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ status: 'ok', data: { accessToken: result.accessToken } });
  } catch (error) { next(error); }
};

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Obtener datos del usuario autenticado
 *     tags: [Auth]
 *     responses:
 *       200: { description: Datos del usuario actual }
 */
const me = async (req, res) => {
  const { _id, nombre, apellidos, email, rol, puntos_penalizacion } = req.usuario;
  res.json({ status: 'ok', data: { id: _id, nombre, apellidos, email, rol, puntos_penalizacion } });
};

const logout = (req, res) => {
  res.clearCookie('refreshToken');
  res.json({ status: 'ok', message: 'Sesión cerrada correctamente' });
};

module.exports = { register, login, refresh, me, logout };
