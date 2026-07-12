# StudySpace UGR 📚

> Sistema de gestión y reserva de salas de estudio — Universidad de Granada  
> **Autor:** Naoufal Zikar | **Asignatura:** Ingeniería de Sistemas de Información

---

## Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + Vite + TailwindCSS + Redux Toolkit |
| Backend | Node.js + Express (MVC) |
| BD Relacional | PostgreSQL |
| BD NoSQL | MongoDB Atlas |
| Auth | JWT (access + refresh) + bcrypt |
| Documentación API | Swagger UI |
| Emails | Nodemailer |
| OAuth | Google OAuth 2.0 |
| Logging | Winston + Morgan |
| Tareas programadas | node-cron |

---

## Estructura del proyecto

```
studyspace-ugr/
├── backend/
│   ├── src/
│   │   ├── config/         # MongoDB, PostgreSQL, Swagger, Passport, Logger
│   │   ├── controllers/    # Auth, Espacios, Reservas, Admin
│   │   ├── middleware/     # JWT auth, RBAC, validación, error handler
│   │   ├── models/         # Modelos Mongoose (Usuario, Espacio, Reserva, Log, Reporte)
│   │   ├── routes/         # index.js con todas las rutas REST
│   │   ├── services/       # authService, emailService, checkinService, reporteService
│   │   └── app.js          # Entry point Express
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Layout, UI components
│   │   ├── pages/          # Login, Register, Dashboard, MisReservas, Checkin, Admin
│   │   ├── store/          # Redux: auth, espacios, reservas slices
│   │   └── utils/          # api.js (axios + interceptores)
│   └── package.json
└── database/
    └── schema.sql          # Esquema PostgreSQL completo (4 tablas + índices + seed)
```

---

## Instalación y arranque

### Requisitos
- Node.js >= 18
- PostgreSQL >= 14
- Cuenta en MongoDB Atlas (gratis)

### 1. Backend

```bash
cd backend
cp .env.example .env
# Rellena las variables en .env
npm install
npm start
```

API disponible en: `http://localhost:3001`  
Swagger UI en: `http://localhost:3001/api-docs`

### 2. Base de datos SQL

```bash
# En PostgreSQL, crear la base de datos y ejecutar el schema:
psql -U postgres -c "CREATE DATABASE studyspace_ugr;"
psql -U postgres -d studyspace_ugr -f database/schema.sql
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App disponible en: `http://localhost:5173`

---

## Endpoints principales

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/auth/register` | ❌ | Registrar usuario |
| POST | `/api/auth/login` | ❌ | Login (devuelve JWT) |
| GET | `/api/auth/google` | ❌ | OAuth con Google |
| GET | `/api/espacios` | ✅ | Listar salas con estado |
| PATCH | `/api/espacios/:id/estado` | Admin/Gestor | Cambiar estado sala |
| POST | `/api/reservas` | Estudiante | Crear reserva |
| POST | `/api/reservas/:id/checkin` | Estudiante | Confirmar asistencia |
| DELETE | `/api/reservas/:id` | Estudiante | Cancelar reserva |
| POST | `/api/admin/reportes` | Admin | Generar reporte de ocupación |

---

## Roles y permisos

| Acción | Estudiante | Gestor | Admin |
|--------|-----------|--------|-------|
| Ver salas | ✅ | ✅ | ✅ |
| Reservar sala | ✅ | ✅ | ✅ |
| Check-in | ✅ | ✅ | ✅ |
| Cambiar estado sala | ❌ | ✅ | ✅ |
| Crear/eliminar salas | ❌ | ❌ | ✅ |
| Gestionar usuarios | ❌ | ❌ | ✅ |
| Generar reportes | ❌ | ❌ | ✅ |

---

## Funcionalidades clave

- **Check-in automático:** si el estudiante no confirma en 15 minutos, la reserva expira automáticamente (cron job cada minuto)
- **TTL index MongoDB:** las reservas expiradas se eliminan automáticamente por MongoDB sin cron externo adicional
- **Doble JWT:** access token (15 min) + refresh token (7 días) en httpOnly cookie
- **Notificaciones por email:** confirmación de reserva, recordatorio de check-in, aviso de cancelación
- **Rate limiting:** máximo 10 intentos de login por IP cada 15 minutos
- **Swagger:** documentación interactiva completa en `/api-docs`
- **Reportes analíticos:** generación y almacenamiento en MongoDB con gráficos en el panel admin

---

## Despliegue con Docker (recomendado)

El proyecto está completamente dockerizado siguiendo el Seminario 3 de la asignatura.

### Requisitos
- Docker Desktop instalado
- Eso es todo — no necesitas Node.js, PostgreSQL ni MongoDB instalados en local

### Arranque completo con un solo comando

```bash
docker compose up --build
```

Esto levanta automáticamente los 4 servicios:

| Servicio | URL |
|---------|-----|
| Frontend (React) | http://localhost:3000 |
| Backend (API REST) | http://localhost:3001 |
| Swagger UI | http://localhost:3001/api-docs |
| PostgreSQL | localhost:5432 |
| MongoDB | localhost:27017 |

### Otros comandos útiles

```bash
# Arrancar en segundo plano
docker compose up --build -d

# Ver contenedores activos
docker ps

# Ver logs de un servicio concreto
docker compose logs backend

# Parar todos los servicios
docker compose down

# Parar y eliminar los datos (¡cuidado!)
docker compose down -v
```

### Variables de entorno opcionales
Crea un archivo `.env` en la raíz del proyecto para personalizar credenciales.
Consulta `backend/.env.example` para ver las variables disponibles.
