require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const fs = require('fs');
const path = require('path');

const connectMongoDB = require('./config/mongodb');
const { testConnection: testPostgres } = require('./config/postgres');
const swaggerSpec = require('./config/swagger');
const logger = require('./config/logger');
const passport = require('./config/passport');
const routes = require('./routes/index');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { iniciarCronAutoExpiracion } = require('./services/checkinService');

// ─── CREAR DIRECTORIO DE LOGS ─────────────────────────────────────────────────
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const app = express();

// ─── SEGURIDAD ────────────────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));

// ─── PARSERS ──────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ─── LOGGING HTTP ─────────────────────────────────────────────────────────────
app.use(morgan('combined', {
  stream: { write: (msg) => logger.info(msg.trim()) },
}));

// ─── PASSPORT ────────────────────────────────────────────────────────────────
app.use(passport.initialize());

// ─── SWAGGER ─────────────────────────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'StudySpace UGR API',
  customCss: '.swagger-ui .topbar { background-color: #1d4ed8; }',
}));

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'StudySpace UGR API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ─── RUTAS API ────────────────────────────────────────────────────────────────
app.use('/api', routes);

// ─── 404 Y ERROR HANDLER ─────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── INICIALIZACIÓN ───────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;

const start = async () => {
  try {
    // PostgreSQL: usuarios y espacios (datos maestros / identidad)
    await testPostgres();
    logger.info('✅ PostgreSQL conectado correctamente');

    // MongoDB: reservas, logs, reportes (capa operativa con TTL y agregaciones)
    await connectMongoDB();
    iniciarCronAutoExpiracion();

    app.listen(PORT, () => {
      logger.info(`🚀 StudySpace UGR API arrancado en http://localhost:${PORT}`);
      logger.info(`📖 Swagger disponible en http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    logger.error(`Error al iniciar la aplicación: ${error.message}`);
    process.exit(1);
  }
};

start();

module.exports = app;
