import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { LogoWhiteSVG } from '../assets/logo';
import {
  LayoutDashboard,
  FileText,
  Package,
  Users,
  ArrowLeftRight,
  BarChart3,
  UserCog,
  Settings,
  HelpCircle,
  LogOut,
  User,
  AlertTriangle,
} from 'lucide-react';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Tableau de bord' },
  { path: '/facturation', icon: FileText, label: 'Facturation' },
  { path: '/produits', icon: Package, label: 'Produits/Services' },
  { path: '/clients', icon: Users, label: 'Clients' },
  { path: '/transactions', icon: ArrowLeftRight, label: 'Entrées/Sorties' },
  { path: '/analytics', icon: BarChart3, label: 'Analytics' },
  { path: '/utilisateurs', icon: UserCog, label: 'Utilisateurs' },
  { path: '/parametres', icon: Settings, label: 'Paramètres' },
];

export default function Sidebar() {
  const { state, logout } = useApp();
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    logout();
    navigate('/login');
    setShowLogoutModal(false);
  };

  return (
    <>
    {/* Modal de confirmation de déconnexion */}
    {showLogoutModal && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center">
        <div 
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={() => setShowLogoutModal(false)}
        />
        <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 animate-scaleIn">
          <div className="p-6 text-center">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-orange-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Confirmation de déconnexion</h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir vous déconnecter de SCT Business Manager ?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Annuler
              </button>
              <button
                onClick={confirmLogout}
                className="flex-1 px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      </div>
    )}

    <div className="w-72 h-screen bg-gradient-to-b from-sidebar to-sidebar-dark text-white flex flex-col min-h-screen">
      {/* Logo */}
      <div className="p-4 flex justify-center">
        <LogoWhiteSVG className="w-44 h-24" />
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              isActive ? 'sidebar-item-active' : 'sidebar-item'
            }
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer - toujours en bas */}
      <div className="mt-auto p-4 border-t border-white/10">
        <button className="sidebar-item w-full">
          <HelpCircle size={20} />
          <span>Aide</span>
        </button>

        <div className="sidebar-item mt-2">
          <User size={20} />
          <span>{state.currentUser?.fullName || 'Utilisateur'}</span>
        </div>

        <button
          onClick={handleLogout}
          className="sidebar-item w-full mt-2 text-red-300 hover:text-red-200 hover:bg-red-500/20"
        >
          <LogOut size={20} />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
    </>
  );
}
