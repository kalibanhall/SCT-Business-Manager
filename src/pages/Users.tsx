import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { User, UserRole } from '../types';
import Modal from '../components/Modal';
import { Plus, Search, Edit, Trash2, Users, Crown, Briefcase, CheckCircle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function UsersPage() {
  const { state, dispatch } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    role: 'caissier' as UserRole,
    password: '',
    confirmPassword: '',
  });

  const [error, setError] = useState('');

  const resetForm = () => {
    setFormData({
      username: '',
      fullName: '',
      email: '',
      role: 'caissier',
      password: '',
      confirmPassword: '',
    });
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    if (state.users.some(u => u.username === formData.username)) {
      setError('Ce nom d\'utilisateur existe déjà');
      return;
    }

    const newUser: User = {
      id: uuidv4(),
      username: formData.username,
      fullName: formData.fullName,
      email: formData.email,
      password: formData.password,
      secretQuestion: '',
      secretAnswer: '',
      role: formData.role,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_USER', payload: newUser });
    setIsModalOpen(false);
    resetForm();
  };

  const toggleUserStatus = (user: User) => {
    if (user.id === state.currentUser?.id) {
      alert('Vous ne pouvez pas désactiver votre propre compte');
      return;
    }
    dispatch({
      type: 'UPDATE_USER',
      payload: { ...user, isActive: !user.isActive },
    });
  };

  const handleDelete = (id: string) => {
    if (id === state.currentUser?.id) {
      alert('Vous ne pouvez pas supprimer votre propre compte');
      return;
    }
    if (confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
      dispatch({ type: 'DELETE_USER', payload: id });
    }
  };

  const changeRole = (user: User, newRole: UserRole) => {
    dispatch({
      type: 'UPDATE_USER',
      payload: { ...user, role: newRole },
    });
  };

  // Filtrage
  const filteredUsers = state.users.filter(user =>
    user.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Stats
  const admins = state.users.filter(u => u.role === 'admin').length;
  const caissiers = state.users.filter(u => u.role === 'caissier').length;
  const actifs = state.users.filter(u => u.isActive).length;

  // Vérifier si l'utilisateur actuel est admin
  const isAdmin = state.currentUser?.role === 'admin';

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Gestion des Utilisateurs</h1>
        {isAdmin && (
          <button onClick={() => setIsModalOpen(true)} className="btn-primary">
            <Plus size={20} />
            Nouvel Utilisateur
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
            <Users size={24} className="text-purple-600" />
          </div>
          <div>
            <p className="text-gray-500 text-sm">TOTAL UTILISATEURS</p>
            <p className="text-2xl font-bold text-gray-900">{state.users.length}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
            <Crown size={24} className="text-amber-600" />
          </div>
          <div>
            <p className="text-gray-500 text-sm">ADMINISTRATEURS</p>
            <p className="text-2xl font-bold text-gray-900">{admins}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
            <Briefcase size={24} className="text-red-600" />
          </div>
          <div>
            <p className="text-gray-500 text-sm">CAISSIERS</p>
            <p className="text-2xl font-bold text-gray-900">{caissiers}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
            <CheckCircle size={24} className="text-emerald-600" />
          </div>
          <div>
            <p className="text-gray-500 text-sm">ACTIFS</p>
            <p className="text-2xl font-bold text-gray-900">{actifs}</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Rechercher un utilisateur..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field pl-12"
        />
      </div>

      {/* Users Table */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Liste des utilisateurs ({state.users.length})</h3>
        <table className="w-full">
          <thead className="border-b">
            <tr className="text-left text-gray-500 text-sm">
              <th className="pb-3">UTILISATEUR</th>
              <th className="pb-3">EMAIL</th>
              <th className="pb-3">RÔLE</th>
              <th className="pb-3">DERNIÈRE CONNEXION</th>
              <th className="pb-3">STATUT</th>
              <th className="pb-3">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id} className="border-b hover:bg-gray-50">
                <td className="py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold">
                        {user.fullName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{user.fullName}</p>
                      <p className="text-sm text-gray-500">@{user.username}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 text-gray-600">{user.email}</td>
                <td className="py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit ${
                    user.role === 'admin' 
                      ? 'bg-amber-100 text-amber-700' 
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {user.role === 'admin' && <Crown size={12} />}
                    {user.role === 'admin' ? 'Admin' : 'Caissier'}
                  </span>
                </td>
                <td className="py-4 text-gray-500">
                  {user.lastLogin 
                    ? new Date(user.lastLogin).toLocaleDateString('fr-FR')
                    : 'Jamais'
                  }
                </td>
                <td className="py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    user.isActive 
                      ? 'bg-emerald-100 text-emerald-700' 
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {user.isActive ? '✓ Actif' : 'Inactif'}
                  </span>
                </td>
                <td className="py-4">
                  {isAdmin && user.id !== state.currentUser?.id && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleUserStatus(user)}
                        className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
                      >
                        <Edit size={16} />
                      </button>
                      <select
                        value={user.role}
                        onChange={(e) => changeRole(user, e.target.value as UserRole)}
                        className="text-sm border rounded-lg px-2 py-1"
                      >
                        <option value="admin">Admin</option>
                        <option value="caissier">Caissier</option>
                      </select>
                      <button
                        onClick={() => handleDelete(user.id)}
                        className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title="Nouvel Utilisateur"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom d'utilisateur *</label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="Nom d'utilisateur"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet *</label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Nom et prénom"
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="email@exemple.com"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rôle *</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                className="select-field"
              >
                <option value="caissier">Caissier</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe *</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Mot de passe"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirmer mot de passe *</label>
              <input
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="Confirmer le mot de passe"
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-semibold text-blue-800 mb-2">Permissions par rôle :</h4>
            <p className="text-sm text-blue-700 mb-1">
              <Crown size={14} className="inline mr-1" />
              <strong>Administrateur :</strong> Accès complet, gestion des utilisateurs, modification/suppression de tous les éléments
            </p>
            <p className="text-sm text-blue-700">
              <Briefcase size={14} className="inline mr-1" />
              <strong>Caissier :</strong> Consultation et création uniquement, pas de suppression ni de gestion utilisateurs
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => { setIsModalOpen(false); resetForm(); }}
              className="btn-secondary"
            >
              Annuler
            </button>
            <button type="submit" className="btn-primary">
              Créer Utilisateur
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
