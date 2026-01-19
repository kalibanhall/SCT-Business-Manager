import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Product, ProductType, Currency, PRODUCT_CATEGORIES } from '../types';
import Modal from '../components/Modal';
import { Plus, Search, Edit, Trash2, Package } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function Products() {
  const { state, dispatch, formatCurrency } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'service' | 'produit'>('all');

  // Form state
  const [formData, setFormData] = useState({
    type: 'service' as ProductType,
    name: '',
    category: '',
    description: '',
    price: 0,
    currency: 'USD' as Currency,
    quantity: 1,
  });

  const resetForm = () => {
    setFormData({
      type: 'service',
      name: '',
      category: '',
      description: '',
      price: 0,
      currency: 'USD',
      quantity: 1,
    });
    setEditingProduct(null);
  };

  const openModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        type: product.type,
        name: product.name,
        category: product.category,
        description: product.description || '',
        price: product.price,
        currency: product.currency,
        quantity: product.quantity || 1,
      });
    } else {
      resetForm();
    }
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingProduct) {
      dispatch({
        type: 'UPDATE_PRODUCT',
        payload: { ...editingProduct, ...formData },
      });
    } else {
      const newProduct: Product = {
        id: uuidv4(),
        ...formData,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_PRODUCT', payload: newProduct });
    }

    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce produit/service ?')) {
      dispatch({ type: 'DELETE_PRODUCT', payload: id });
    }
  };

  // Filtrage
  const filteredProducts = state.products
    .filter(p => filter === 'all' || p.type === filter)
    .filter(p =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase())
    );

  // Stats
  const services = state.products.filter(p => p.type === 'service').length;
  const produits = state.products.filter(p => p.type === 'produit').length;
  const totalValue = state.products.reduce((sum, p) => sum + p.price, 0);

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Produits & Services</h1>
          <p className="text-gray-500 mt-1">
            Devise: <span className="font-semibold text-blue-600">USD</span> | 1 USD = {state.settings.financial.exchangeRate.toLocaleString()} CDF
          </p>
        </div>
        <button onClick={() => openModal()} className="btn-primary">
          <Plus size={20} />
          Nouveau
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <div className="card">
          <p className="text-gray-500 text-sm">Total</p>
          <p className="text-4xl font-bold text-gray-900">{state.products.length}</p>
        </div>
        <div className="card-gradient-pink p-4">
          <p className="text-white/80">Services</p>
          <p className="text-3xl font-bold text-white">{services}</p>
        </div>
        <div className="card-gradient-blue p-4">
          <p className="text-white/80">Produits</p>
          <p className="text-3xl font-bold text-white">{produits}</p>
        </div>
        <div className="card-gradient-cyan p-4">
          <p className="text-white/80">Valeur totale</p>
          <p className="text-2xl font-bold text-white">{formatCurrency(totalValue)}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher un produit/service..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-12"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Tous
          </button>
          <button
            onClick={() => setFilter('service')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === 'service' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Services
          </button>
          <button
            onClick={() => setFilter('produit')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === 'produit' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Produits
          </button>
        </div>
      </div>

      {/* Products List */}
      {filteredProducts.length === 0 ? (
        <div className="card text-center py-16">
          <Package size={64} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Aucun produit ou service</h3>
          <p className="text-gray-500 mb-6">Ajoutez vos produits et services pour faciliter la facturation</p>
          <button onClick={() => openModal()} className="btn-primary mx-auto">
            <Plus size={20} />
            Ajouter un produit
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {filteredProducts.map((product) => (
            <div key={product.id} className="card animate-slideIn">
              <div className="flex justify-between items-start mb-3">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  product.type === 'service' 
                    ? 'bg-purple-100 text-purple-700' 
                    : 'bg-amber-100 text-amber-700'
                }`}>
                  {product.type === 'service' ? 'Service' : 'Produit'}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => openModal(product)}
                    className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-semibold text-gray-900 mb-1">{product.name}</h3>
              <p className="text-sm text-gray-500 mb-2">{product.category}</p>
              {product.description && (
                <p className="text-sm text-gray-400 mb-3">{product.description}</p>
              )}
              <p className="text-xl font-bold text-blue-600">
                {formatCurrency(product.price, product.currency)}
              </p>
              {typeof product.quantity === 'number' && product.quantity > 1 && (
                <p className="text-sm text-gray-500 mt-1">Quantité : {product.quantity}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingProduct ? 'Modifier le produit/service' : 'Nouveau produit/service'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as ProductType })}
              className="select-field"
            >
              <option value="service">Service</option>
              <option value="produit">Produit</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Nom du produit/service"
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
            <input
              type="text"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              placeholder="Formation, Consultation, Matériel, etc."
              className="input-field"
              list="categories"
              required
            />
            <datalist id="categories">
              {PRODUCT_CATEGORIES.map(cat => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description (optionnel)</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brève description du produit ou service"
              className="input-field resize-none"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prix *</label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
                className="input-field"
                min="0"
                step="0.01"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantité *</label>
              <input
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                placeholder="1"
                className="input-field"
                min="1"
                step="1"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Devise *</label>
              <select
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value as Currency })}
                className="select-field"
              >
                <option value="USD">USD</option>
                <option value="CDF">CDF</option>
              </select>
            </div>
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
              {editingProduct ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
