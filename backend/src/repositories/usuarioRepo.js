const { query } = require('../config/postgres');

// Todas las consultas a la tabla USUARIO (PostgreSQL) viven aquí.
// El resto del backend (authService, middleware, adminController) nunca escribe SQL directamente.

// Convierte una fila de Postgres al mismo shape que usaba el resto del código
// cuando el usuario venía de Mongoose (_id como string, mismos nombres de campo),
// para no tener que tocar controllers/frontend que ya esperan ese formato.
const toDTO = (row) => {
  if (!row) return null;
  return {
    _id: String(row.id_usuario),
    id_usuario: row.id_usuario,
    nombre: row.nombre,
    apellidos: row.apellidos,
    email: row.email,
    password: row.password,
    rol: row.rol,
    puntos_penalizacion: row.puntos_penalizacion,
    google_id: row.google_id,
    refresh_token: row.refresh_token,
    creado_en: row.creado_en,
  };
};

const findByEmail = async (email) => {
  const { rows } = await query('SELECT * FROM USUARIO WHERE email = $1', [email]);
  return toDTO(rows[0]);
};

const findById = async (id) => {
  const { rows } = await query('SELECT * FROM USUARIO WHERE id_usuario = $1', [id]);
  return toDTO(rows[0]);
};

const findByGoogleId = async (googleId) => {
  const { rows } = await query('SELECT * FROM USUARIO WHERE google_id = $1', [googleId]);
  return toDTO(rows[0]);
};

const findAll = async () => {
  const { rows } = await query('SELECT * FROM USUARIO ORDER BY creado_en DESC');
  return rows.map(toDTO);
};

const create = async ({ nombre, apellidos, email, password, rol, google_id }) => {
  const { rows } = await query(
    `INSERT INTO USUARIO (nombre, apellidos, email, password, rol, google_id)
     VALUES ($1, $2, $3, $4, $5::rol_enum, $6) RETURNING *`,
    [nombre, apellidos, email, password, rol || 'estudiante', google_id || null]
  );
  return toDTO(rows[0]);
};

const updateRefreshToken = async (id, hashedToken) => {
  await query('UPDATE USUARIO SET refresh_token = $1, actualizado_en = NOW() WHERE id_usuario = $2', [hashedToken, id]);
};

const updateRolYPenalizacion = async (id, { rol, puntos_penalizacion }) => {
  const { rows } = await query(
    `UPDATE USUARIO SET
       rol = COALESCE($1::rol_enum, rol),
       puntos_penalizacion = COALESCE($2, puntos_penalizacion),
       actualizado_en = NOW()
     WHERE id_usuario = $3 RETURNING *`,
    [rol || null, puntos_penalizacion ?? null, id]
  );
  return toDTO(rows[0]);
};

const incrementarPenalizacion = async (id) => {
  await query('UPDATE USUARIO SET puntos_penalizacion = puntos_penalizacion + 1 WHERE id_usuario = $1', [id]);
};

const deleteById = async (id) => {
  const { rowCount } = await query('DELETE FROM USUARIO WHERE id_usuario = $1', [id]);
  return rowCount > 0;
};

// Quita password/refresh_token antes de mandar el usuario al cliente
const sinDatosSensibles = (usuario) => {
  if (!usuario) return null;
  const { password, refresh_token, ...resto } = usuario;
  return resto;
};

module.exports = {
  findByEmail, findById, findByGoogleId, findAll, create,
  updateRefreshToken, updateRolYPenalizacion, incrementarPenalizacion,
  deleteById, sinDatosSensibles,
};
