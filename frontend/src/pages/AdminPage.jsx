import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createEspacio } from '../store/slices/espaciosSlice';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, Building2, BarChart2, Plus, Trash2, RefreshCw } from 'lucide-react';
import api from '../utils/api';

const TABS = [
  { id: 'reportes',  label: 'Reportes',   icon: BarChart2 },
  { id: 'espacios',  label: 'Espacios',   icon: Building2 },
  { id: 'usuarios',  label: 'Usuarios',   icon: Users },
];

export default function AdminPage() {
  const dispatch = useDispatch();
  const { usuario } = useSelector(s => s.auth);
  const [tab, setTab] = useState('reportes');
  const [usuarios, setUsuarios] = useState([]);
  const [reportes, setReportes] = useState([]);
  const [espacios, setEspacios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  // Nuevo espacio
  const [nuevoEspacio, setNuevoEspacio] = useState({ nombre_sala:'', capacidad:'', ubicacion:'', equipamiento:'' });

  // Reporte form
  const hoy = new Date().toISOString().split('T')[0];
  const hace7 = new Date(Date.now()-7*864e5).toISOString().split('T')[0];
  const [rptDesde, setRptDesde] = useState(hace7);
  const [rptHasta, setRptHasta] = useState(hoy);

  const notify = (m) => { setMsg(m); setTimeout(() => setMsg(''), 3500); };

  useEffect(() => {
    if (tab === 'usuarios') {
      setLoading(true);
      api.get('/admin/usuarios').then(({ data }) => setUsuarios(data.data)).finally(() => setLoading(false));
    }
    if (tab === 'reportes') {
      api.get('/admin/reportes').then(({ data }) => setReportes(data.data));
    }
    if (tab === 'espacios') {
      setLoading(true);
      api.get('/espacios').then(({ data }) => setEspacios(data.data)).finally(() => setLoading(false));
    }
  }, [tab]);

  const handleGenerarReporte = async () => {
    setLoading(true);
    try {
      const { data } = await api.post('/admin/reportes', { desde: rptDesde, hasta: rptHasta });
      setReportes(prev => [data.data, ...prev]);
      notify('✅ Reporte generado correctamente');
    } catch (e) {
      notify('❌ ' + (e.response?.data?.message || 'Error al generar reporte'));
    } finally { setLoading(false); }
  };

  const handleDeleteUsuario = async (id) => {
    if (!window.confirm('¿Eliminar este usuario?')) return;
    await api.delete(`/admin/usuarios/${id}`);
    setUsuarios(prev => prev.filter(u => u._id !== id));
    notify('Usuario eliminado');
  };

  const handleChangeRol = async (id, rol) => {
    await api.patch(`/admin/usuarios/${id}`, { rol });
    setUsuarios(prev => prev.map(u => u._id === id ? { ...u, rol } : u));
    notify('Rol actualizado');
  };

  const handleCrearEspacio = async () => {
    try {
      const payload = {
        ...nuevoEspacio,
        capacidad: parseInt(nuevoEspacio.capacidad),
        equipamiento: nuevoEspacio.equipamiento.split(',').map(s => s.trim()).filter(Boolean),
      };
      const result = await dispatch(createEspacio(payload));
      if (!result.error) {
        setNuevoEspacio({ nombre_sala:'', capacidad:'', ubicacion:'', equipamiento:'' });
        setEspacios(prev => [...prev, result.payload]);
        notify('✅ Espacio creado correctamente');
      }
    } catch { notify('❌ Error al crear espacio'); }
  };

  const ROL_COLORS = { admin: 'bg-purple-100 text-purple-800', gestor: 'bg-blue-100 text-blue-800', estudiante: 'bg-green-100 text-green-800' };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Panel de Administración</h1>

      {msg && <div className={`rounded-lg p-3 mb-4 text-sm ${msg.startsWith('❌') ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'}`} role="alert">{msg}</div>}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === id ? 'bg-white shadow-sm text-ugr-700' : 'text-gray-600 hover:text-gray-900'}`}
          >
            <Icon size={15} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {/* REPORTES TAB */}
      {tab === 'reportes' && (
        <div className="space-y-6" role="tabpanel">
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">Generar nuevo reporte de ocupación</h2>
            <div className="flex gap-3 flex-wrap items-end">
              <div>
                <label htmlFor="rpt-desde" className="label">Desde</label>
                <input id="rpt-desde" type="date" className="input" value={rptDesde} onChange={e => setRptDesde(e.target.value)} />
              </div>
              <div>
                <label htmlFor="rpt-hasta" className="label">Hasta</label>
                <input id="rpt-hasta" type="date" className="input" value={rptHasta} onChange={e => setRptHasta(e.target.value)} />
              </div>
              <button onClick={handleGenerarReporte} disabled={loading} className="btn-primary flex items-center gap-2">
                <BarChart2 size={15} aria-hidden="true" /> Generar
              </button>
            </div>
          </div>

          {reportes.length > 0 && reportes[0]?.datos?.resumen?.por_sala && (
            <div className="card">
              <h2 className="font-semibold text-gray-900 mb-1">Último reporte — Ocupación por sala</h2>
              <p className="text-xs text-gray-500 mb-4">{reportes[0].periodo?.desde} → {reportes[0].periodo?.hasta}</p>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={reportes[0].datos.resumen.por_sala} margin={{ top:5, right:20, bottom:20, left:0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="nombre_sala" tick={{ fontSize:12 }} angle={-20} textAnchor="end" />
                  <YAxis tick={{ fontSize:12 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="total_reservas" fill="#1d4ed8" name="Reservas" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
              {reportes[0].datos.sala_mas_solicitada && (
                <p className="text-sm text-gray-600 mt-3 bg-blue-50 rounded-lg p-3">
                  🏆 Sala más solicitada: <strong>{reportes[0].datos.sala_mas_solicitada.nombre_sala}</strong> ({reportes[0].datos.sala_mas_solicitada.total_reservas} reservas)
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* ESPACIOS TAB */}
      {tab === 'espacios' && (
        <div className="space-y-4" role="tabpanel">
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">Añadir nuevo espacio</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Nombre de la sala</label>
                <input className="input" placeholder="Sala A" value={nuevoEspacio.nombre_sala} onChange={e => setNuevoEspacio(p => ({...p, nombre_sala: e.target.value}))} />
              </div>
              <div>
                <label className="label">Capacidad</label>
                <input type="number" className="input" placeholder="20" value={nuevoEspacio.capacidad} onChange={e => setNuevoEspacio(p => ({...p, capacidad: e.target.value}))} />
              </div>
              <div className="col-span-2">
                <label className="label">Ubicación</label>
                <input className="input" placeholder="Planta 1, Biblioteca" value={nuevoEspacio.ubicacion} onChange={e => setNuevoEspacio(p => ({...p, ubicacion: e.target.value}))} />
              </div>
              <div className="col-span-2">
                <label className="label">Equipamiento (separado por comas)</label>
                <input className="input" placeholder="proyector HDMI, enchufes, pizarra" value={nuevoEspacio.equipamiento} onChange={e => setNuevoEspacio(p => ({...p, equipamiento: e.target.value}))} />
              </div>
            </div>
            <button onClick={handleCrearEspacio} className="btn-primary mt-4 flex items-center gap-2">
              <Plus size={15} aria-hidden="true" /> Crear espacio
            </button>
          </div>

          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">Espacios registrados ({espacios.length})</h2>
            <div className="divide-y divide-gray-100">
              {espacios.map(e => (
                <div key={e._id} className="py-3 flex items-center gap-3">
                  <div className="flex-1">
                    <p className="font-medium text-sm text-gray-900">{e.nombre_sala}</p>
                    <p className="text-xs text-gray-500">{e.ubicacion} · {e.capacidad} plazas</p>
                  </div>
                  <span className={`badge text-xs ${e.estado === 'disponible' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{e.estado}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* USUARIOS TAB */}
      {tab === 'usuarios' && (
        <div className="card" role="tabpanel">
          <h2 className="font-semibold text-gray-900 mb-4">Gestión de usuarios ({usuarios.length})</h2>
          {loading ? (
            <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-ugr-700" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase tracking-wider border-b border-gray-200">
                    <th className="pb-3 pr-4">Usuario</th>
                    <th className="pb-3 pr-4">Email</th>
                    <th className="pb-3 pr-4">Rol</th>
                    <th className="pb-3 pr-4">Penalizaciones</th>
                    <th className="pb-3">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {usuarios.map(u => (
                    <tr key={u._id} className="hover:bg-gray-50">
                      <td className="py-3 pr-4 font-medium text-gray-900">{u.nombre} {u.apellidos}</td>
                      <td className="py-3 pr-4 text-gray-600 text-xs">{u.email}</td>
                      <td className="py-3 pr-4">
                        {u._id === usuario?._id
                          ? <span className={`badge ${ROL_COLORS[u.rol]}`}>{u.rol}</span>
                          : (
                            <select
                              value={u.rol}
                              onChange={e => handleChangeRol(u._id, e.target.value)}
                              className="text-xs border border-gray-300 rounded px-2 py-1"
                              aria-label={`Rol de ${u.nombre}`}
                            >
                              <option value="estudiante">estudiante</option>
                              <option value="gestor">gestor</option>
                              <option value="admin">admin</option>
                            </select>
                          )
                        }
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`badge ${u.puntos_penalizacion > 0 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                          {u.puntos_penalizacion}
                        </span>
                      </td>
                      <td className="py-3">
                        {u._id !== usuario?._id && (
                          <button
                            onClick={() => handleDeleteUsuario(u._id)}
                            className="text-red-500 hover:text-red-700 transition-colors"
                            aria-label={`Eliminar usuario ${u.nombre}`}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
