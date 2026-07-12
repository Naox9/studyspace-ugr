import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchMisReservas, cancelarReserva, clearMessages } from '../store/slices/reservasSlice';
import { Calendar, Clock, MapPin, CheckCircle, XCircle, AlertTriangle, LogIn } from 'lucide-react';

const ESTADO_CONFIG = {
  pendiente:  { label: 'Pendiente check-in', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  confirmada: { label: 'Confirmada',         color: 'bg-green-100 text-green-800',   icon: CheckCircle },
  cancelada:  { label: 'Cancelada',          color: 'bg-gray-100 text-gray-600',     icon: XCircle },
  expirada:   { label: 'Expirada',           color: 'bg-red-100 text-red-700',       icon: AlertTriangle },
};

export default function MisReservasPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { list: reservas, loading, error, success } = useSelector(s => s.reservas);

  useEffect(() => { dispatch(fetchMisReservas()); }, [dispatch]);

  useEffect(() => {
    if (success) {
      const t = setTimeout(() => dispatch(clearMessages()), 4000);
      return () => clearTimeout(t);
    }
  }, [success, dispatch]);

  const activas = reservas.filter(r => ['pendiente', 'confirmada'].includes(r.estado));
  const historial = reservas.filter(r => ['cancelada', 'expirada'].includes(r.estado));

  const handleCancelar = (id) => {
    if (window.confirm('¿Seguro que quieres cancelar esta reserva?')) {
      dispatch(cancelarReserva(id));
    }
  };

  const ReservaCard = ({ reserva }) => {
    const cfg = ESTADO_CONFIG[reserva.estado] || ESTADO_CONFIG.pendiente;
    const Icon = cfg.icon;
    const fecha = new Date(reserva.fecha_reserva).toLocaleDateString('es-ES', { weekday:'long', day:'numeric', month:'long' });

    return (
      <article className="card" aria-label={`Reserva ${reserva.espacio_id?.nombre_sala}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">{reserva.espacio_id?.nombre_sala || 'Sala desconocida'}</h3>
            <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
              <MapPin size={11} aria-hidden="true" /> {reserva.espacio_id?.ubicacion}
            </p>
          </div>
          <span className={`badge ${cfg.color} flex items-center gap-1 whitespace-nowrap`}>
            <Icon size={11} aria-hidden="true" /> {cfg.label}
          </span>
        </div>

        <div className="flex items-center gap-4 mt-3 text-sm text-gray-600">
          <span className="flex items-center gap-1.5">
            <Calendar size={14} aria-hidden="true" className="text-ugr-600" />
            <span className="capitalize">{fecha}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={14} aria-hidden="true" className="text-ugr-600" />
            {reserva.hora_inicio} – {reserva.hora_fin}
          </span>
        </div>

        {reserva.estado === 'pendiente' && (
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => navigate(`/checkin/${reserva._id}`)}
              className="btn-primary flex-1 text-sm flex items-center justify-center gap-1"
              aria-label="Hacer check-in"
            >
              <LogIn size={14} aria-hidden="true" /> Check-in
            </button>
            <button
              onClick={() => handleCancelar(reserva._id)}
              className="btn-secondary text-sm text-red-600 hover:bg-red-50"
              aria-label="Cancelar reserva"
            >
              Cancelar
            </button>
          </div>
        )}
      </article>
    );
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ugr-700" aria-label="Cargando reservas" />
    </div>
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Mis Reservas</h1>

      {success && <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4" role="alert"><p className="text-sm text-green-700">{success}</p></div>}
      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4" role="alert"><p className="text-sm text-red-700">{error}</p></div>}

      {/* Activas */}
      <section aria-labelledby="activas-heading">
        <h2 id="activas-heading" className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
          Reservas activas ({activas.length})
        </h2>
        {activas.length === 0 ? (
          <div className="card text-center py-10 text-gray-400">
            <Calendar size={36} className="mx-auto mb-2 opacity-40" aria-hidden="true" />
            <p>No tienes reservas activas</p>
            <button onClick={() => navigate('/dashboard')} className="btn-primary mt-4 text-sm">
              Reservar una sala
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {activas.map(r => <ReservaCard key={r._id} reserva={r} />)}
          </div>
        )}
      </section>

      {/* Historial */}
      {historial.length > 0 && (
        <section aria-labelledby="historial-heading" className="mt-8">
          <h2 id="historial-heading" className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Historial ({historial.length})
          </h2>
          <div className="space-y-3 opacity-70">
            {historial.map(r => <ReservaCard key={r._id} reserva={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
