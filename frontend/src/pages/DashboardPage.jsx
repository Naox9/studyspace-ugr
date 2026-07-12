import { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchEspacios } from '../store/slices/espaciosSlice';
import { createReserva, clearMessages } from '../store/slices/reservasSlice';
import { updateEstadoEspacio } from '../store/slices/espaciosSlice';
import {
  MapPin, Users, Wifi, Zap, Monitor, RefreshCw,
  CheckCircle, Clock, Wrench, XCircle, Calendar
} from 'lucide-react';

const ESTADO_CONFIG = {
  disponible:   { label: 'Disponible',   color: 'bg-green-100 text-green-800',  dot: 'bg-green-500',  icon: CheckCircle },
  reservada:    { label: 'Reservada',    color: 'bg-blue-100 text-blue-800',    dot: 'bg-blue-500',   icon: Clock },
  ocupada:      { label: 'Ocupada',      color: 'bg-red-100 text-red-800',      dot: 'bg-red-500',    icon: XCircle },
  mantenimiento:{ label: 'Mantenimiento',color: 'bg-yellow-100 text-yellow-800',dot: 'bg-yellow-500', icon: Wrench },
  fuera_servicio:{ label: 'Fuera servicio',color:'bg-gray-100 text-gray-600',   dot: 'bg-gray-400',   icon: XCircle },
};

const FRANJAS = ['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00'];

function EspacioCard({ espacio, onReservar, onCambiarEstado, rol }) {
  const cfg = ESTADO_CONFIG[espacio.estado] || ESTADO_CONFIG.disponible;
  const Icon = cfg.icon;

  return (
    <article className="card hover:shadow-md transition-shadow" aria-label={`Sala ${espacio.nombre_sala}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">{espacio.nombre_sala}</h3>
          <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
            <MapPin size={11} aria-hidden="true" /> {espacio.ubicacion}
          </p>
        </div>
        <span className={`badge ${cfg.color} flex items-center gap-1`}>
          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
          {cfg.label}
        </span>
      </div>

      <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
        <span className="flex items-center gap-1"><Users size={12} aria-hidden="true" /> {espacio.capacidad} plazas</span>
      </div>

      {espacio.equipamiento?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4">
          {espacio.equipamiento.map((eq, i) => (
            <span key={i} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">{eq}</span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        {espacio.estado === 'disponible' && (
          <button
            onClick={() => onReservar(espacio)}
            className="btn-primary flex-1 text-sm flex items-center justify-center gap-1"
            aria-label={`Reservar ${espacio.nombre_sala}`}
          >
            <Calendar size={14} aria-hidden="true" /> Reservar
          </button>
        )}
        {['admin', 'gestor'].includes(rol) && (
          <select
            value={espacio.estado}
            onChange={(e) => onCambiarEstado(espacio._id, e.target.value)}
            className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 bg-white"
            aria-label={`Cambiar estado de ${espacio.nombre_sala}`}
          >
            {Object.entries(ESTADO_CONFIG).map(([val, { label }]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
        )}
      </div>
    </article>
  );
}

function ReservaModal({ espacio, onClose, onConfirm, loading }) {
  const hoy = new Date().toISOString().split('T')[0];
  const [fecha, setFecha] = useState(hoy);
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFin, setHoraFin] = useState('11:00');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (horaFin <= horaInicio) { setError('La hora de fin debe ser posterior a la de inicio'); return; }
    setError('');
    onConfirm({ espacio_id: espacio._id, fecha_reserva: fecha, hora_inicio: horaInicio, hora_fin: horaFin });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h2 id="modal-title" className="text-lg font-semibold text-gray-900 mb-1">Reservar sala</h2>
        <p className="text-sm text-gray-500 mb-4">{espacio.nombre_sala} — {espacio.ubicacion}</p>

        {error && <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4" role="alert"><p className="text-sm text-red-700">{error}</p></div>}

        <div className="space-y-4">
          <div>
            <label htmlFor="fecha" className="label">Fecha</label>
            <input id="fecha" type="date" className="input" min={hoy} value={fecha} onChange={e => setFecha(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="hora-inicio" className="label">Hora inicio</label>
              <select id="hora-inicio" className="input" value={horaInicio} onChange={e => setHoraInicio(e.target.value)}>
                {FRANJAS.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="hora-fin" className="label">Hora fin</label>
              <select id="hora-fin" className="input" value={horaFin} onChange={e => setHoraFin(e.target.value)}>
                {FRANJAS.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
          </div>
          <p className="text-xs text-amber-600 bg-amber-50 rounded-lg p-3">
            ⚠️ Debes hacer check-in en los primeros 15 minutos o la reserva se cancelará automáticamente.
          </p>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1">
            {loading ? 'Reservando...' : 'Confirmar reserva'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { list: espacios, loading: loadingEspacios } = useSelector(s => s.espacios);
  const { loading: loadingReserva, error, success } = useSelector(s => s.reservas);
  const { usuario } = useSelector(s => s.auth);

  const [filtroEstado, setFiltroEstado] = useState('');
  const [espacioSeleccionado, setEspacioSeleccionado] = useState(null);

  const cargarEspacios = useCallback(() => {
    const filtros = {};
    if (filtroEstado) filtros.estado = filtroEstado;
    dispatch(fetchEspacios(filtros));
  }, [dispatch, filtroEstado]);

  useEffect(() => { cargarEspacios(); }, [cargarEspacios]);

  // Auto-refresh cada 30 segundos para actualización "en tiempo real"
  useEffect(() => {
    const interval = setInterval(cargarEspacios, 30000);
    return () => clearInterval(interval);
  }, [cargarEspacios]);

  useEffect(() => {
    if (success) {
      setEspacioSeleccionado(null);
      const t = setTimeout(() => dispatch(clearMessages()), 4000);
      return () => clearTimeout(t);
    }
  }, [success, dispatch]);

  const handleReservar = (datos) => dispatch(createReserva(datos));
  const handleCambiarEstado = (id, estado) => dispatch(updateEstadoEspacio({ id, estado }));

  const resumen = {
    disponibles: espacios.filter(e => e.estado === 'disponible').length,
    ocupadas: espacios.filter(e => ['ocupada', 'reservada'].includes(e.estado)).length,
    mantenimiento: espacios.filter(e => ['mantenimiento', 'fuera_servicio'].includes(e.estado)).length,
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">Bienvenido, {usuario?.nombre}. Consulta la disponibilidad en tiempo real.</p>
        </div>
        <button onClick={cargarEspacios} className="btn-secondary flex items-center gap-2" aria-label="Actualizar disponibilidad">
          <RefreshCw size={16} aria-hidden="true" className={loadingEspacios ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Disponibles', val: resumen.disponibles, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Ocupadas', val: resumen.ocupadas, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Mantenimiento', val: resumen.mantenimiento, color: 'text-yellow-600', bg: 'bg-yellow-50' },
        ].map(({ label, val, color, bg }) => (
          <div key={label} className={`card ${bg} border-0`}>
            <p className={`text-2xl font-bold ${color}`}>{val}</p>
            <p className="text-sm text-gray-600 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Notificaciones */}
      {success && <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4" role="alert"><p className="text-sm text-green-700">{success}</p></div>}
      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4" role="alert"><p className="text-sm text-red-700">{error}</p></div>}

      {/* Filtro */}
      <div className="flex items-center gap-3 mb-6">
        <label htmlFor="filtro-estado" className="text-sm font-medium text-gray-700">Filtrar por estado:</label>
        <select id="filtro-estado" className="input w-auto" value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}>
          <option value="">Todos</option>
          {Object.entries(ESTADO_CONFIG).map(([val, { label }]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>
      </div>

      {/* Grid de espacios */}
      {loadingEspacios ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ugr-700" aria-label="Cargando espacios" />
        </div>
      ) : espacios.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Users size={40} className="mx-auto mb-3 opacity-40" aria-hidden="true" />
          <p>No hay espacios disponibles con ese filtro</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {espacios.map(espacio => (
            <EspacioCard
              key={espacio._id}
              espacio={espacio}
              rol={usuario?.rol}
              onReservar={setEspacioSeleccionado}
              onCambiarEstado={handleCambiarEstado}
            />
          ))}
        </div>
      )}

      {/* Modal de reserva */}
      {espacioSeleccionado && (
        <ReservaModal
          espacio={espacioSeleccionado}
          onClose={() => setEspacioSeleccionado(null)}
          onConfirm={handleReservar}
          loading={loadingReserva}
        />
      )}
    </div>
  );
}
