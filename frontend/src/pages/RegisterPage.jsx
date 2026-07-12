import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { register, clearError } from '../store/slices/authSlice';
import { BookOpen, UserPlus } from 'lucide-react';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, usuario } = useSelector((s) => s.auth);
  const [form, setForm] = useState({ nombre: '', apellidos: '', email: '', password: '' });

  useEffect(() => { if (usuario) navigate('/dashboard'); }, [usuario, navigate]);
  useEffect(() => { return () => dispatch(clearError()); }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(register(form));
  };

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-ugr-50 to-blue-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-ugr-700 rounded-2xl mb-4">
            <BookOpen size={32} className="text-white" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">StudySpace UGR</h1>
          <p className="text-gray-500 mt-1">Gestión de salas de estudio</p>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Crear cuenta</h2>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4" role="alert">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="nombre" className="label">Nombre</label>
                <input id="nombre" type="text" className="input" placeholder="Naoufal" value={form.nombre} onChange={set('nombre')} required autoComplete="given-name" />
              </div>
              <div>
                <label htmlFor="apellidos" className="label">Apellidos</label>
                <input id="apellidos" type="text" className="input" placeholder="Zikar" value={form.apellidos} onChange={set('apellidos')} required autoComplete="family-name" />
              </div>
            </div>
            <div>
              <label htmlFor="email" className="label">Email UGR</label>
              <input id="email" type="email" className="input" placeholder="usuario@correo.ugr.es" value={form.email} onChange={set('email')} required autoComplete="email" />
              <p className="text-xs text-gray-400 mt-1">Debe ser @correo.ugr.es</p>
            </div>
            <div>
              <label htmlFor="password" className="label">Contraseña</label>
              <input id="password" type="password" className="input" placeholder="Mínimo 8 caracteres y 1 número" value={form.password} onChange={set('password')} required autoComplete="new-password" />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" aria-label="Cargando" /> : <UserPlus size={16} aria-hidden="true" />}
              {loading ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="text-ugr-700 font-medium hover:underline">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
