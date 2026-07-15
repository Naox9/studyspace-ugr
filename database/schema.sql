-- ============================================================
-- StudySpace UGR — Esquema Relacional (PostgreSQL)
-- Autor: Naoufal Zikar
-- Asignatura: Ingeniería de Sistemas de Información — UGR
-- ============================================================

-- Eliminar tablas si existen (orden inverso por FK)
DROP TABLE IF EXISTS RESERVA CASCADE;
DROP TABLE IF EXISTS EQUIPAMIENTO CASCADE;
DROP TABLE IF EXISTS ESPACIO CASCADE;
DROP TABLE IF EXISTS USUARIO CASCADE;

DROP TYPE IF EXISTS rol_enum CASCADE;
DROP TYPE IF EXISTS estado_espacio_enum CASCADE;
DROP TYPE IF EXISTS estado_reserva_enum CASCADE;

-- ─── TIPOS ENUM ──────────────────────────────────────────────────────────────
CREATE TYPE rol_enum AS ENUM ('estudiante', 'gestor', 'admin');
CREATE TYPE estado_espacio_enum AS ENUM ('disponible', 'ocupada', 'reservada', 'mantenimiento', 'fuera_servicio');
CREATE TYPE estado_reserva_enum AS ENUM ('pendiente', 'confirmada', 'cancelada', 'expirada');

-- ─── TABLA: USUARIO ───────────────────────────────────────────────────────────
CREATE TABLE USUARIO (
    id_usuario          SERIAL PRIMARY KEY,
    nombre              VARCHAR(50)  NOT NULL,
    apellidos           VARCHAR(100) NOT NULL,
    email               VARCHAR(100) NOT NULL UNIQUE,
    password            VARCHAR(255) NOT NULL,          -- Hash bcrypt (10 salt rounds)
    rol                 rol_enum     NOT NULL DEFAULT 'estudiante',
    puntos_penalizacion INT          NOT NULL DEFAULT 0 CHECK (puntos_penalizacion >= 0),
    google_id           VARCHAR(255) UNIQUE,             -- NULL si el usuario no usa Google OAuth
    refresh_token        TEXT,                            -- Hash bcrypt del refresh token JWT vigente
    creado_en           TIMESTAMP    NOT NULL DEFAULT NOW(),
    actualizado_en      TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT email_ugr CHECK (email LIKE '%@correo.ugr.es')
);

-- ─── TABLA: ESPACIO ───────────────────────────────────────────────────────────
CREATE TABLE ESPACIO (
    id_sala     SERIAL PRIMARY KEY,
    nombre_sala VARCHAR(50)          NOT NULL UNIQUE,
    capacidad   INT                  NOT NULL CHECK (capacidad > 0),
    ubicacion   VARCHAR(255)         NOT NULL,           -- Corregido: campo que faltaba en el diagrama original
    estado      estado_espacio_enum  NOT NULL DEFAULT 'disponible',
    creado_en   TIMESTAMP            NOT NULL DEFAULT NOW()
);

-- ─── TABLA: EQUIPAMIENTO ─────────────────────────────────────────────────────
-- Normalización 2FN: el array equipamiento[] de MongoDB se convierte en tabla separada en SQL
-- porque equipamiento depende únicamente de id_sala, no de toda la clave primaria de otra entidad.
CREATE TABLE EQUIPAMIENTO (
    id_equip   SERIAL PRIMARY KEY,
    id_sala    INT         NOT NULL,
    nombre     VARCHAR(100) NOT NULL,
    CONSTRAINT fk_equip_sala
        FOREIGN KEY (id_sala)
        REFERENCES ESPACIO(id_sala)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

-- ─── TABLA: RESERVA ───────────────────────────────────────────────────────────
CREATE TABLE RESERVA (
    id_reserva    SERIAL PRIMARY KEY,
    id_usuario    INT                 NOT NULL,
    id_sala       INT                 NOT NULL,
    fecha_reserva DATE                NOT NULL,
    hora_inicio   TIME                NOT NULL,
    hora_fin      TIME                NOT NULL,
    estado        estado_reserva_enum NOT NULL DEFAULT 'pendiente',
    confirmada    BOOLEAN             NOT NULL DEFAULT FALSE,
    creado_en     TIMESTAMP           NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_reserva_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES USUARIO(id_usuario)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_reserva_sala
        FOREIGN KEY (id_sala)
        REFERENCES ESPACIO(id_sala)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_hora_fin_posterior
        CHECK (hora_fin > hora_inicio),
    CONSTRAINT chk_fecha_no_pasada
        CHECK (fecha_reserva >= CURRENT_DATE)
);

-- ─── ÍNDICES ──────────────────────────────────────────────────────────────────

-- Índice único: evitar doble reserva de la misma sala en el mismo horario
CREATE UNIQUE INDEX idx_reserva_no_solape
    ON RESERVA (id_sala, fecha_reserva, hora_inicio);

-- Índice para búsquedas de disponibilidad por sala y fecha
CREATE INDEX idx_reserva_sala_fecha
    ON RESERVA (id_sala, fecha_reserva);

-- Índice para consultar reservas de un usuario
CREATE INDEX idx_reserva_usuario
    ON RESERVA (id_usuario);

-- Índice en email (búsquedas de login)
CREATE UNIQUE INDEX idx_usuario_email
    ON USUARIO (email);

-- Índice de estado de espacio (filtrado en el dashboard)
CREATE INDEX idx_espacio_estado
    ON ESPACIO (estado);

-- Índice en equipamiento por sala
CREATE INDEX idx_equipamiento_sala
    ON EQUIPAMIENTO (id_sala);

-- ─── DATOS DE PRUEBA (SEED) ───────────────────────────────────────────────────

-- Usuarios de ejemplo (contraseña para los tres: Password123)
INSERT INTO USUARIO (nombre, apellidos, email, password, rol) VALUES
('Admin', 'Sistema', 'admin@correo.ugr.es', '$2a$10$kEIIKqO9siksBICkjVdoNO0czL6/EI8gD6G06ti8lYyXk6wgKvxNu', 'admin'),
('Gestor', 'Biblioteca', 'gestor@correo.ugr.es', '$2a$10$kEIIKqO9siksBICkjVdoNO0czL6/EI8gD6G06ti8lYyXk6wgKvxNu', 'gestor'),
('Naoufal', 'Zikar', 'naoufal@correo.ugr.es', '$2a$10$kEIIKqO9siksBICkjVdoNO0czL6/EI8gD6G06ti8lYyXk6wgKvxNu', 'estudiante');

-- Espacios de ejemplo
INSERT INTO ESPACIO (nombre_sala, capacidad, ubicacion, estado) VALUES
('Sala de Estudio A', 20, 'Planta Baja, Biblioteca Central', 'disponible'),
('Sala Grupal B', 8, 'Primera Planta, Ala Norte', 'disponible'),
('Cabina Individual 1', 1, 'Segunda Planta, Zona Silencio', 'disponible'),
('Laboratorio Informática', 30, 'Edificio ETSIIT, Planta 1', 'mantenimiento');

-- Equipamiento de cada sala
INSERT INTO EQUIPAMIENTO (id_sala, nombre) VALUES
(1, 'Proyector HDMI'),
(1, 'Enchufes en mesa'),
(1, 'Pizarra blanca'),
(2, 'TV 55" con HDMI'),
(2, 'Pizarra blanca'),
(2, 'Enchufes en mesa'),
(3, 'Lámpara de escritorio'),
(4, '30 PCs'),
(4, 'Proyector'),
(4, 'Software específico');

-- ─── ESQUEMA RELACIONAL (Notación textual para la memoria) ────────────────────
-- USUARIO    (id_usuario, nombre, apellidos, email, password, rol, puntos_penalizacion)
-- ESPACIO    (id_sala, nombre_sala, capacidad, ubicacion, estado)
-- EQUIPAMIENTO (id_equip, id_sala [FK→ESPACIO], nombre)
-- RESERVA    (id_reserva, id_usuario [FK→USUARIO], id_sala [FK→ESPACIO],
--             fecha_reserva, hora_inicio, hora_fin, estado, confirmada)
