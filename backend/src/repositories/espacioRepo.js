const { query, pool } = require('../config/postgres');

// Todas las consultas a ESPACIO/EQUIPAMIENTO (PostgreSQL) viven aquí.

// Convierte una fila (con el equipamiento ya agregado como array) al shape
// que ya esperaba el resto del backend cuando Espacio venía de Mongoose.
const toDTO = (row) => {
  if (!row) return null;
  return {
    _id: String(row.id_sala),
    id_sala: row.id_sala,
    nombre_sala: row.nombre_sala,
    capacidad: row.capacidad,
    ubicacion: row.ubicacion,
    estado: row.estado,
    equipamiento: (row.equipamiento || []).filter(Boolean),
    creado_en: row.creado_en,
  };
};

// SELECT con el equipamiento embebido como array (json_agg), igual que en MongoDB
const SELECT_BASE = `
  SELECT e.*, COALESCE(
    (SELECT json_agg(eq.nombre ORDER BY eq.id_equip) FROM EQUIPAMIENTO eq WHERE eq.id_sala = e.id_sala),
    '[]'
  ) AS equipamiento
  FROM ESPACIO e
`;

const findAll = async ({ estado, capacidad_min } = {}) => {
  const condiciones = [];
  const params = [];
  if (estado) { params.push(estado); condiciones.push(`e.estado = $${params.length}`); }
  if (capacidad_min) { params.push(capacidad_min); condiciones.push(`e.capacidad >= $${params.length}`); }
  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const { rows } = await query(`${SELECT_BASE} ${where} ORDER BY e.nombre_sala ASC`, params);
  return rows.map(toDTO);
};

const findById = async (id) => {
  const { rows } = await query(`${SELECT_BASE} WHERE e.id_sala = $1`, [id]);
  return toDTO(rows[0]);
};

// findByIds: para enriquecer varias reservas de golpe sin hacer N+1 queries a Postgres
const findByIds = async (ids) => {
  if (!ids.length) return [];
  const { rows } = await query(`${SELECT_BASE} WHERE e.id_sala = ANY($1::int[])`, [ids]);
  return rows.map(toDTO);
};

const create = async ({ nombre_sala, capacidad, ubicacion, estado, equipamiento }) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO ESPACIO (nombre_sala, capacidad, ubicacion, estado)
       VALUES ($1, $2, $3, COALESCE($4, 'disponible')::estado_espacio_enum) RETURNING *`,
      [nombre_sala, capacidad, ubicacion, estado]
    );
    const espacio = rows[0];
    if (Array.isArray(equipamiento) && equipamiento.length) {
      const values = equipamiento.map((_, i) => `($1, $${i + 2})`).join(', ');
      await client.query(
        `INSERT INTO EQUIPAMIENTO (id_sala, nombre) VALUES ${values}`,
        [espacio.id_sala, ...equipamiento]
      );
    }
    await client.query('COMMIT');
    return findById(espacio.id_sala);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const update = async (id, { nombre_sala, capacidad, ubicacion, estado, equipamiento }) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rowCount } = await client.query(
      `UPDATE ESPACIO SET
         nombre_sala = COALESCE($1, nombre_sala),
         capacidad   = COALESCE($2, capacidad),
         ubicacion   = COALESCE($3, ubicacion),
         estado      = COALESCE($4::estado_espacio_enum, estado)
       WHERE id_sala = $5`,
      [nombre_sala || null, capacidad || null, ubicacion || null, estado || null, id]
    );
    if (rowCount === 0) { await client.query('ROLLBACK'); return null; }

    if (Array.isArray(equipamiento)) {
      await client.query('DELETE FROM EQUIPAMIENTO WHERE id_sala = $1', [id]);
      if (equipamiento.length) {
        const values = equipamiento.map((_, i) => `($1, $${i + 2})`).join(', ');
        await client.query(`INSERT INTO EQUIPAMIENTO (id_sala, nombre) VALUES ${values}`, [id, ...equipamiento]);
      }
    }
    await client.query('COMMIT');
    return findById(id);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const updateEstado = async (id, estado) => {
  const { rowCount } = await query('UPDATE ESPACIO SET estado = $1::estado_espacio_enum WHERE id_sala = $2', [estado, id]);
  if (rowCount === 0) return null;
  return findById(id);
};

const deleteById = async (id) => {
  const { rows } = await query('DELETE FROM ESPACIO WHERE id_sala = $1 RETURNING nombre_sala', [id]);
  return rows[0] || null;
};

module.exports = { findAll, findById, findByIds, create, update, updateEstado, deleteById };
