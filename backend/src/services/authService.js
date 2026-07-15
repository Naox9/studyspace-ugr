const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const usuarioRepo = require('../repositories/usuarioRepo');
const logger = require('../config/logger');

const SALT_ROUNDS = 10;

// ─── HASH CONTRASEÑA ─────────────────────────────────────────────────────────
const hashPassword = async (password) => bcrypt.hash(password, SALT_ROUNDS);

// ─── VERIFICAR CONTRASEÑA ────────────────────────────────────────────────────
const verifyPassword = async (plain, hashed) => bcrypt.compare(plain, hashed);

// ─── GENERAR TOKENS JWT ──────────────────────────────────────────────────────
const generateTokens = (usuario) => {
  const payload = { id: usuario._id, rol: usuario.rol, email: usuario.email };

  const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
  });

  const refreshToken = jwt.sign(
    { id: usuario._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );

  return { accessToken, refreshToken };
};

// ─── REGISTRAR USUARIO ────────────────────────────────────────────────────────
const register = async ({ nombre, apellidos, email, password, rol }) => {
  const existe = await usuarioRepo.findByEmail(email);
  if (existe) {
    const error = new Error('Ya existe un usuario con ese email');
    error.status = 409;
    throw error;
  }

  const hashedPassword = await hashPassword(password);
  const usuario = await usuarioRepo.create({
    nombre, apellidos, email,
    password: hashedPassword,
    rol: rol || 'estudiante',
  });

  logger.info(`Nuevo usuario registrado: ${email} (${usuario.rol})`);
  const { accessToken, refreshToken } = generateTokens(usuario);

  // Guardar refresh token (hasheado) en la BD
  await usuarioRepo.updateRefreshToken(usuario.id_usuario, await bcrypt.hash(refreshToken, 5));

  return { usuario: { id: usuario._id, nombre, apellidos, email, rol: usuario.rol }, accessToken, refreshToken };
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────
const login = async ({ email, password }) => {
  const usuario = await usuarioRepo.findByEmail(email);
  if (!usuario) {
    const error = new Error('Credenciales incorrectas');
    error.status = 401;
    throw error;
  }

  const passwordOk = await verifyPassword(password, usuario.password);
  if (!passwordOk) {
    const error = new Error('Credenciales incorrectas');
    error.status = 401;
    throw error;
  }

  logger.info(`Login exitoso: ${email}`);
  const { accessToken, refreshToken } = generateTokens(usuario);

  await usuarioRepo.updateRefreshToken(usuario.id_usuario, await bcrypt.hash(refreshToken, 5));

  return {
    usuario: { id: usuario._id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
    accessToken,
    refreshToken,
  };
};

// ─── REFRESH TOKEN ────────────────────────────────────────────────────────────
const refreshAccessToken = async (refreshToken) => {
  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const usuario = await usuarioRepo.findById(decoded.id);
    if (!usuario || !usuario.refresh_token) {
      throw Object.assign(new Error('Refresh token inválido'), { status: 401 });
    }

    const tokenValido = await bcrypt.compare(refreshToken, usuario.refresh_token);
    if (!tokenValido) {
      throw Object.assign(new Error('Refresh token inválido'), { status: 401 });
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(usuario);
    await usuarioRepo.updateRefreshToken(usuario.id_usuario, await bcrypt.hash(newRefreshToken, 5));

    return { accessToken, refreshToken: newRefreshToken };
  } catch (err) {
    if (err.status) throw err;
    throw Object.assign(new Error('Refresh token inválido o expirado'), { status: 401 });
  }
};

// ─── LOGIN CON GOOGLE OAUTH ───────────────────────────────────────────────────
const loginConGoogle = async (profile) => {
  const email = profile.emails[0].value;
  if (!email.endsWith('@correo.ugr.es') && !email.endsWith('@ugr.es')) {
    throw Object.assign(new Error('Solo se permiten cuentas @correo.ugr.es'), { status: 403 });
  }

  let usuario = await usuarioRepo.findByEmail(email);
  if (!usuario) {
    usuario = await usuarioRepo.create({
      nombre: profile.name.givenName,
      apellidos: profile.name.familyName,
      email,
      password: await hashPassword(Math.random().toString(36)),
      google_id: profile.id,
      rol: 'estudiante',
    });
    logger.info(`Usuario creado via Google OAuth: ${email}`);
  }

  const { accessToken, refreshToken } = generateTokens(usuario);
  await usuarioRepo.updateRefreshToken(usuario.id_usuario, await bcrypt.hash(refreshToken, 5));

  return { usuario, accessToken, refreshToken };
};

module.exports = { register, login, refreshAccessToken, loginConGoogle, generateTokens };
