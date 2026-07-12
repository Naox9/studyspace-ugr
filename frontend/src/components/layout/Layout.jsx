import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { BookOpen, Calendar, LayoutDashboard, LogOut, Settings, Shield } from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['estudiante', 'gestor', 'admin'] },
  { to: '/mis-reservas', icon: Calendar, label: 'Mis Reservas', roles: ['estudiante', 'gestor', 'admin'] },
  { to: '/admin', icon: Shield, label: 'Administración', roles: ['admin'] },
];

export default function Layout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { usuario } = useSelector((s) => s.auth);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login');
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive ? 'bg-ugr-700 text-white' : 'text-gray-600 hover:bg-gray-100'
    }`;

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <BookOpen className="text-ugr-700" size={24} aria-hidden="true" />
            <div>
              <h1 className="font-bold text-gray-900 text-sm">StudySpace</h1>
              <p className="text-xs text-gray-500">Universidad de Granada</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1" aria-label="Navegación principal">
          {navItems
            .filter(item => item.roles.includes(usuario?.rol))
            .map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} className={navClass} aria-label={label}>
                <Icon size={18} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
        </nav>

        {/* Usuario */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-ugr-100 flex items-center justify-center">
              <span className="text-ugr-700 font-semibold text-sm" aria-hidden="true">
                {usuario?.nombre?.[0]?.toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{usuario?.nombre}</p>
              <p className="text-xs text-gray-500 capitalize">{usuario?.rol}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Cerrar sesión"
          >
            <LogOut size={16} aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto p-8" id="main-content">
        <Outlet />
      </main>
    </div>
  );
}
