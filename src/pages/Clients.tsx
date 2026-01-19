import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Client, ClientType } from '../types';
import Modal from '../components/Modal';
import { Plus, Search, Edit, Trash2, Mail, Phone, MapPin, Users } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function Clients() {
  const { state, dispatch } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    type: 'particulier' as ClientType,
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
  });

  const resetForm = () => {
    setFormData({
      type: 'particulier',
      name: '',
      email: '',
      phone: '',
      address: '',
      city: '',
    });
    setEditingClient(null);
  };

  const openModal = (client?: Client) => {
    if (client) {
      setEditingClient(client);
      setFormData({
        type: client.type,
        name: client.name,
        email: client.email,
        phone: client.phone,
        address: client.address,
        city: client.city,
      });
    } else {
      resetForm();
    }
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingClient) {
      dispatch({
        type: 'UPDATE_CLIENT',
        payload: { ...editingClient, ...formData },
      });
    } else {
      const newClient: Client = {
        id: uuidv4(),
        ...formData,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_CLIENT', payload: newClient });
    }

    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce client ?')) {
      dispatch({ type: 'DELETE_CLIENT', payload: id });
    }
  };

  // Filtrage
  const filteredClients = state.clients.filter(client =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Stats
  const particuliers = state.clients.filter(c => c.type === 'particulier').length;
  const entreprises = state.clients.filter(c => c.type === 'entreprise').length;

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Clients</h1>
        <button onClick={() => openModal()} className="btn-primary">
          <Plus size={20} />
          Nouveau client
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="card-gradient-blue p-6">
          <p className="text-white/80">Total clients</p>
          <p className="text-4xl font-bold text-white">{state.clients.length}</p>
        </div>
        <div className="card-gradient-pink p-6">
          <p className="text-white/80">Particuliers</p>
          <p className="text-4xl font-bold text-white">{particuliers}</p>
        </div>
        <div className="card-gradient-cyan p-6">
          <p className="text-white/80">Entreprises</p>
          <p className="text-4xl font-bold text-white">{entreprises}</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Rechercher un client..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field pl-12"
        />
      </div>

      {/* Clients List */}
      {filteredClients.length === 0 ? (
        <div className="card text-center py-16">
          <Users size={64} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Aucun client</h3>
          <p className="text-gray-500 mb-6">Ajoutez vos clients pour gérer vos relations commerciales</p>
          <button onClick={() => openModal()} className="btn-primary mx-auto">
            <Plus size={20} />
            Ajouter un client
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {filteredClients.map((client) => (
            <div key={client.id} className="card animate-slideIn">
              <div className="flex justify-between items-start mb-3">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  client.type === 'particulier' 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'bg-purple-100 text-purple-700'
                }`}>
                  {client.type === 'particulier' ? 'Particulier' : 'Entreprise'}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => openModal(client)}
                    className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(client.id)}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-semibold text-gray-900 mb-3">{client.name}</h3>
              
              <div className="space-y-2 text-sm text-gray-600">
                <p className="flex items-center gap-2">
                  <Mail size={14} className="text-blue-500" />
                  {client.email}
                </p>
                <p className="flex items-center gap-2">
                  <Phone size={14} className="text-emerald-500" />
                  {client.phone}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin size={14} className="text-red-500" />
                  {client.address}, {client.city}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingClient ? 'Modifier le client' : 'Nouveau client'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as ClientType })}
              className="select-field"
            >
              <option value="particulier">Particulier</option>
              <option value="entreprise">Entreprise</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input-field"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone *</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Adresse</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ville</label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              className="input-field"
            />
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
              {editingClient ? 'Modifier' : 'Ajouter'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
