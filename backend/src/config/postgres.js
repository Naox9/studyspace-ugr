const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PG_HOST,
  port: process.env.PG_PORT,
  database: process.env.PG_DATABASE,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('connect', () => {
  console.log('✅ PostgreSQL conectado correctamente');
});

pool.on('error', (err) => {
  console.error('❌ Error en el pool de PostgreSQL:', err.message);
});

// Helper genérico de consulta, usado por los repositorios (usuarioRepo, espacioRepo)
const query = (text, params) => pool.query(text, params);

// Comprobación de conectividad al arrancar el servidor (ver app.js)
const testConnection = async () => {
  await pool.query('SELECT 1');
};

module.exports = { pool, query, testConnection };
