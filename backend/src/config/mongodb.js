const mongoose = require('mongoose');

const connectMongoDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('✅ MongoDB Atlas conectado correctamente');

    // Crear índices al conectar
    await createIndexes();
  } catch (error) {
    console.error('❌ Error al conectar MongoDB:', error.message);
    process.exit(1);
  }
};

const createIndexes = async () => {
  try {
    const db = mongoose.connection.db;

    // Índice único en email de usuarios
    await db.collection('usuarios').createIndex({ email: 1 }, { unique: true });

    // Índice compuesto para consultas de disponibilidad
    await db.collection('reservas').createIndex({ espacio_id: 1, fecha_reserva: 1 });

    // TTL index: elimina reservas expiradas automáticamente
    await db.collection('reservas').createIndex(
      { expira_en: 1 },
      { expireAfterSeconds: 0, sparse: true }
    );

    // Índice para logs
    await db.collection('logs').createIndex({ creado_en: 1 });

    console.log('✅ Índices MongoDB creados correctamente');
  } catch (error) {
    console.error('⚠️  Aviso al crear índices:', error.message);
  }
};

module.exports = connectMongoDB;
