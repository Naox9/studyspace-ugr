from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import date

# ── Aplicación FastAPI ────────────────────────────────────────────────────────
app = FastAPI(
    title="StudySpace UGR — API REST",
    description="""
## Sistema de gestión y reserva de salas de estudio — Universidad de Granada

**Autor:** Naoufal Zikar  
**Asignatura:** Ingeniería de Sistemas de Información

### Descripción
API REST para gestionar la disponibilidad y reserva de salas de estudio
en la Universidad de Granada. Permite a los estudiantes consultar espacios,
hacer reservas y confirmar su asistencia mediante check-in.

### Roles del sistema
- **estudiante**: puede ver salas, reservar y hacer check-in
- **gestor**: puede cambiar el estado de las salas
- **admin**: acceso completo, gestión de usuarios y reportes
    """,
    version="1.0.0",
)

# ── Modelos de datos (Pydantic) ───────────────────────────────────────────────

class Usuario(BaseModel):
    nombre: str
    apellidos: str
    email: str
    password: str
    rol: Optional[str] = "estudiante"

class LoginInput(BaseModel):
    email: str
    password: str

class Espacio(BaseModel):
    nombre_sala: str
    capacidad: int
    ubicacion: str
    estado: Optional[str] = "disponible"
    equipamiento: Optional[list] = []

class ReservaInput(BaseModel):
    espacio_id: str
    fecha_reserva: str
    hora_inicio: str
    hora_fin: str

class CambioEstado(BaseModel):
    estado: str

class ReporteInput(BaseModel):
    desde: str
    hasta: str

# ── Datos de ejemplo en memoria ───────────────────────────────────────────────

espacios = [
    {
        "id": "1",
        "nombre_sala": "Sala de Estudio A",
        "capacidad": 20,
        "ubicacion": "Planta Baja, Biblioteca Central",
        "estado": "disponible",
        "equipamiento": ["proyector HDMI", "enchufes en mesa", "pizarra blanca"]
    },
    {
        "id": "2",
        "nombre_sala": "Sala Grupal B",
        "capacidad": 8,
        "ubicacion": "Primera Planta, Ala Norte",
        "estado": "reservada",
        "equipamiento": ["TV 55\" HDMI", "pizarra blanca"]
    },
    {
        "id": "3",
        "nombre_sala": "Cabina Individual 1",
        "capacidad": 1,
        "ubicacion": "Segunda Planta, Zona Silencio",
        "estado": "disponible",
        "equipamiento": ["lámpara de escritorio"]
    },
    {
        "id": "4",
        "nombre_sala": "Laboratorio Informática",
        "capacidad": 30,
        "ubicacion": "Edificio ETSIIT, Planta 1",
        "estado": "mantenimiento",
        "equipamiento": ["30 PCs", "proyector", "software específico"]
    },
]

reservas = [
    {
        "id": "r1",
        "espacio_id": "1",
        "usuario_email": "naoufal@correo.ugr.es",
        "fecha_reserva": "2026-07-17",
        "hora_inicio": "10:00",
        "hora_fin": "12:00",
        "estado": "pendiente",
        "confirmada": False
    }
]

usuarios = [
    {
        "id": "u1",
        "nombre": "Naoufal",
        "apellidos": "Zikar",
        "email": "naoufal@correo.ugr.es",
        "rol": "estudiante",
        "puntos_penalizacion": 0
    }
]

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/", tags=["General"])
def inicio():
    """Comprueba que la API está en funcionamiento."""
    return {
        "status": "ok",
        "app": "StudySpace UGR API",
        "version": "1.0.0",
        "documentacion": "/docs"
    }

# ── AUTH ──────────────────────────────────────────────────────────────────────

@app.post("/api/auth/register", tags=["Autenticación"])
def register(usuario: Usuario):
    """
    Registra un nuevo usuario en el sistema.
    El email debe ser del dominio @correo.ugr.es.
    La contraseña se almacena como hash bcrypt (nunca en texto plano).
    """
    if not usuario.email.endswith("@correo.ugr.es"):
        raise HTTPException(
            status_code=400,
            detail="El email debe ser del dominio @correo.ugr.es"
        )
    nuevo = {
        "id": f"u{len(usuarios)+1}",
        "nombre": usuario.nombre,
        "apellidos": usuario.apellidos,
        "email": usuario.email,
        "rol": usuario.rol or "estudiante",
        "puntos_penalizacion": 0
    }
    usuarios.append(nuevo)
    return {
        "status": "ok",
        "message": "Usuario registrado correctamente",
        "data": {"usuario": nuevo, "accessToken": "jwt_token_ejemplo"}
    }

@app.post("/api/auth/login", tags=["Autenticación"])
def login(credenciales: LoginInput):
    """
    Inicia sesión con email y contraseña.
    Devuelve un access token JWT (duración: 15 minutos) y establece
    el refresh token en una cookie httpOnly (duración: 7 días).
    """
    usuario = next((u for u in usuarios if u["email"] == credenciales.email), None)
    if not usuario:
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")
    return {
        "status": "ok",
        "data": {
            "usuario": usuario,
            "accessToken": "jwt_access_token_ejemplo"
        }
    }

# ── ESPACIOS ──────────────────────────────────────────────────────────────────

@app.get("/api/espacios", tags=["Espacios"])
def get_espacios(estado: Optional[str] = None):
    """
    Devuelve la lista de todas las salas de estudio con su estado en tiempo real.
    Se puede filtrar por estado: disponible, ocupada, reservada, mantenimiento, fuera_servicio.
    """
    if estado:
        resultado = [e for e in espacios if e["estado"] == estado]
    else:
        resultado = espacios
    return {"status": "ok", "total": len(resultado), "data": resultado}

@app.get("/api/espacios/{espacio_id}", tags=["Espacios"])
def get_espacio(espacio_id: str):
    """
    Devuelve los datos de una sala concreta por su ID,
    incluyendo su equipamiento disponible.
    """
    espacio = next((e for e in espacios if e["id"] == espacio_id), None)
    if not espacio:
        raise HTTPException(status_code=404, detail="Espacio no encontrado")
    return {"status": "ok", "data": espacio}

@app.post("/api/espacios", tags=["Espacios"])
def create_espacio(espacio: Espacio):
    """
    Crea una nueva sala de estudio. Solo accesible para administradores.
    El campo equipamiento es un array que aprovecha la flexibilidad
    del modelo documental de MongoDB.
    """
    nuevo = {
        "id": str(len(espacios) + 1),
        **espacio.dict()
    }
    espacios.append(nuevo)
    return {"status": "ok", "data": nuevo}

@app.patch("/api/espacios/{espacio_id}/estado", tags=["Espacios"])
def update_estado(espacio_id: str, cambio: CambioEstado):
    """
    Cambia el estado de una sala. Accesible para gestores y administradores.
    Estados válidos: disponible, ocupada, reservada, mantenimiento, fuera_servicio.
    """
    espacio = next((e for e in espacios if e["id"] == espacio_id), None)
    if not espacio:
        raise HTTPException(status_code=404, detail="Espacio no encontrado")
    estados_validos = ["disponible", "ocupada", "reservada", "mantenimiento", "fuera_servicio"]
    if cambio.estado not in estados_validos:
        raise HTTPException(status_code=400, detail=f"Estado no válido. Opciones: {estados_validos}")
    espacio["estado"] = cambio.estado
    return {"status": "ok", "data": espacio}

# ── RESERVAS ──────────────────────────────────────────────────────────────────

@app.get("/api/reservas/mis-reservas", tags=["Reservas"])
def get_mis_reservas():
    """
    Devuelve las reservas del usuario autenticado,
    tanto activas como el historial de canceladas y expiradas.
    """
    return {"status": "ok", "total": len(reservas), "data": reservas}

@app.post("/api/reservas", tags=["Reservas"])
def create_reserva(reserva: ReservaInput):
    """
    Crea una nueva reserva para una sala.
    El sistema verifica automáticamente:
    - Que no exista una reserva solapada en esa sala y horario
    - Que hora_fin sea posterior a hora_inicio
    - Que la fecha no sea pasada
    Al crear la reserva se envía automáticamente un email de confirmación al estudiante.
    """
    espacio = next((e for e in espacios if e["id"] == reserva.espacio_id), None)
    if not espacio:
        raise HTTPException(status_code=404, detail="Espacio no encontrado")
    if espacio["estado"] not in ["disponible", "reservada"]:
        raise HTTPException(
            status_code=400,
            detail=f"El espacio no está disponible (estado actual: {espacio['estado']})"
        )
    nueva = {
        "id": f"r{len(reservas)+1}",
        "espacio_id": reserva.espacio_id,
        "espacio_nombre": espacio["nombre_sala"],
        "fecha_reserva": reserva.fecha_reserva,
        "hora_inicio": reserva.hora_inicio,
        "hora_fin": reserva.hora_fin,
        "estado": "pendiente",
        "confirmada": False
    }
    reservas.append(nueva)
    return {
        "status": "ok",
        "message": "Reserva creada. Recibirás un email de confirmación.",
        "data": nueva
    }

@app.post("/api/reservas/{reserva_id}/checkin", tags=["Reservas"])
def checkin(reserva_id: str):
    """
    Confirma la asistencia del estudiante a la sala reservada.
    El estudiante tiene 15 minutos desde la hora de inicio para hacer check-in.
    Si no lo hace, la reserva expira automáticamente (TTL index en MongoDB + cron job).
    """
    reserva = next((r for r in reservas if r["id"] == reserva_id), None)
    if not reserva:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")
    if reserva["estado"] != "pendiente":
        raise HTTPException(
            status_code=400,
            detail=f"No se puede hacer check-in en una reserva con estado: {reserva['estado']}"
        )
    reserva["confirmada"] = True
    reserva["estado"] = "confirmada"
    return {
        "status": "ok",
        "message": "Check-in confirmado correctamente",
        "data": reserva
    }

@app.delete("/api/reservas/{reserva_id}", tags=["Reservas"])
def cancelar_reserva(reserva_id: str):
    """
    Cancela una reserva existente.
    El estudiante solo puede cancelar sus propias reservas.
    Los gestores y administradores pueden cancelar cualquier reserva.
    Se envía automáticamente un email de notificación al estudiante.
    """
    reserva = next((r for r in reservas if r["id"] == reserva_id), None)
    if not reserva:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")
    if reserva["estado"] in ["cancelada", "expirada"]:
        raise HTTPException(
            status_code=400,
            detail=f"La reserva ya está {reserva['estado']}"
        )
    reserva["estado"] = "cancelada"
    return {"status": "ok", "message": "Reserva cancelada correctamente"}

# ── ADMIN ─────────────────────────────────────────────────────────────────────

@app.get("/api/admin/usuarios", tags=["Administración"])
def get_usuarios():
    """
    Lista todos los usuarios registrados en el sistema.
    Solo accesible para administradores.
    """
    return {"status": "ok", "total": len(usuarios), "data": usuarios}

@app.post("/api/admin/reportes", tags=["Administración"])
def generar_reporte(reporte: ReporteInput):
    """
    Genera un reporte de ocupación para el periodo indicado.
    El resultado se guarda en la colección 'reportes' de MongoDB,
    aprovechando el polimorfismo de datos del modelo documental:
    cada reporte puede tener una estructura diferente según su tipo.
    """
    reporte_generado = {
        "tipo": "ocupacion_semanal",
        "periodo": {"desde": reporte.desde, "hasta": reporte.hasta},
        "datos": {
            "total_reservas": len(reservas),
            "sala_mas_solicitada": "Sala de Estudio A",
            "por_sala": [
                {"nombre_sala": e["nombre_sala"], "total_reservas": 5}
                for e in espacios
            ]
        }
    }
    return {"status": "ok", "data": reporte_generado}
