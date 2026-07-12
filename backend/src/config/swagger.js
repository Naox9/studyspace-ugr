const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'StudySpace UGR API',
      version: '1.0.0',
      description: `
## API REST para la gestión de salas de estudio - Universidad de Granada

**Autor:** Naoufal Zikar  
**Asignatura:** Ingeniería de Sistemas de Información

### Autenticación
La mayoría de endpoints requieren un **JWT Bearer token**.
Obtén el token en \`POST /api/auth/login\` y pégalo en el botón **Authorize**.
      `,
      contact: { name: 'Naoufal Zikar', email: 'naoufal@correo.ugr.es' },
    },
    servers: [
      { url: 'http://localhost:3001', description: 'Servidor de desarrollo' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'error' },
            message: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
