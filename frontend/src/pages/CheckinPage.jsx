import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { hacerCheckin } from '../store/slices/reservasSlice';
import { CheckCircle, XCircle, Clock, MapPin } from 'lucide-react';
import api from '../utils/api';

export default function CheckinPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector(s => s.reservas);
  const [reserva, setReserva] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    api.get(`/reservas/mis-reservas`).then(({ data }) => {
      const r = data.data.find(r => r._id === id);
      setReserva(r || null);
    }).catch(() => setReserva(null));
  }, [id]);

  const handleCheckin = async () => {
    const result = await dispatch(hacerCheckin(id));
    if (!result.error) setDone(true);
  };

  if (done) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="card text-center max-w-sm w-full">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={32} className="text-green-600" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">¡Check-in confirmado!</h2>
        <p className="text-gray-500 text-sm mb-6">Tu asistencia ha sido registrada correctamente.</p>
        <button onClick={() => navigate('/mis-reservas')} className="btn-primary w-full">
          Ver mis reservas
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="card max-w-sm w-full text-center">
        <div className="w-16 h-16 bg-ugr-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Clock size={32} className="text-ugr-700" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Confirmar asistencia</h1>
        <p className="text-sm text-gray-500 mb-6">Tienes 15 minutos desde la hora de inicio para hacer check-in</p>

        {reserva && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <p className="font-semibold text-gray-900">{reserva.espacio_id?.nombre_sala}</p>
            <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
              <MapPin size={12} aria-hidden="true" /> {reserva.espacio_id?.ubicacion}
            </p>
            <p className="text-sm text-gray-600 mt-1">
              {new Date(reserva.fecha_reserva).toLocaleDateString('es-ES')} · {reserva.hora_inicio} – {reserva.hora_fin}
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4" role="alert">
            <div className="flex items-center gap-2 text-red-700">
              <XCircle size={16} aria-hidden="true" />
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}

        <button
          onClick={handleCheckin}
          disabled={loading}
          className="btn-primary w-full flex items-center justify-center gap-2"
          aria-label="Confirmar asistencia a la sala"
        >
          {loading
            ? <><span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" aria-label="Cargando" /> Confirmando...</>
            : <><CheckCircle size={16} aria-hidden="true" /> Confirmar asistencia</>
          }
        </button>

        <button onClick={() => navigate('/mis-reservas')} className="btn-secondary w-full mt-3 text-sm">
          Volver a mis reservas
        </button>
      </div>
    </div>
  );
}
