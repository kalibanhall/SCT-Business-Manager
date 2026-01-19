import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { WidgetConfig, Transaction, Currency, EXPENSE_CATEGORIES } from '../types';
import Modal from '../components/Modal';
import { 
  Settings, Plus, Download, RefreshCw, 
  BarChart3, PieChart, TrendingUp
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart as RechartsPieChart, Pie, Cell
} from 'recharts';
import { v4 as uuidv4 } from 'uuid';

export default function Analytics() {
  const { state, dispatch, formatCurrency } = useApp();
  const [showConfig, setShowConfig] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [period, setPeriod] = useState('6');

  // Form state pour nouvelle dépense
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    amount: 0,
    currency: 'USD' as Currency,
    category: '',
    destinataire: '',
    attachment: '', // base64 ou chemin
  });

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      description: '',
      amount: 0,
      currency: 'USD',
      category: '',
      destinataire: '',
      attachment: '',
    });
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const newTransaction: Transaction = {
      id: uuidv4(),
      type: 'sortie',
      date: formData.date,
      description: formData.description,
      amount: formData.amount,
      currency: formData.currency,
      category: formData.category,
      sourceOrDestination: formData.destinataire,
      attachment: formData.attachment,
      createdBy: state.currentUser!.id,
      createdByName: state.currentUser!.fullName,
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_TRANSACTION', payload: newTransaction });
    setIsModalOpen(false);
    resetForm();
  };

  // Gestion de l'upload de fichier (image/pdf)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setFormData((prev) => ({ ...prev, attachment: ev.target?.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const toggleWidget = (key: keyof WidgetConfig) => {
    dispatch({
      type: 'UPDATE_WIDGET_CONFIG',
      payload: { ...state.widgetConfig, [key]: !state.widgetConfig[key] },
    });
  };

  // Données pour le graphique
  const chartData = useMemo(() => {
    const months: string[] = [];
    const now = new Date();
    const periodMonths = parseInt(period);
    
    for (let i = periodMonths - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(date.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }));
    }

    return months.map((month, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (periodMonths - 1 - index), 1);
      const monthStr = date.toISOString().slice(0, 7);
      
      const revenus = state.invoices
        .filter(inv => inv.status !== 'brouillon' && inv.createdAt.startsWith(monthStr))
        .reduce((sum, inv) => sum + inv.total, 0);
      
      const depenses = state.transactions
        .filter(t => t.type === 'sortie' && t.date.startsWith(monthStr))
        .reduce((sum, t) => sum + t.amount, 0);

      return { name: month, revenus, depenses };
    });
  }, [state.invoices, state.transactions, period]);

  // Données pour camembert dépenses
  const expensesByCategory = useMemo(() => {
    const categories: Record<string, number> = {};
    state.transactions
      .filter(t => t.type === 'sortie')
      .forEach(t => {
        categories[t.category] = (categories[t.category] || 0) + t.amount;
      });
    
    return Object.entries(categories).map(([name, value]) => ({ name, value }));
  }, [state.transactions]);

  const COLORS = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

  // Stats
  const totalExpenses = state.transactions
    .filter(t => t.type === 'sortie')
    .reduce((sum, t) => sum + t.amount, 0);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthExpenses = state.transactions
    .filter(t => t.type === 'sortie' && t.date.startsWith(currentMonth))
    .reduce((sum, t) => sum + t.amount, 0);

  const transactionsCount = state.transactions.length;

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Analytics & Dépenses</h1>
        <div className="flex gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="select-field w-40"
          >
            <option value="3">3 derniers mois</option>
            <option value="6">6 derniers mois</option>
            <option value="12">12 derniers mois</option>
          </select>
          <button
            onClick={() => setShowConfig(!showConfig)}
            className={`btn-primary ${showConfig ? 'bg-blue-700' : ''}`}
          >
            <Settings size={20} />
            {showConfig ? 'Fermer Config' : 'Configurer Widgets'}
          </button>
          <button onClick={() => setIsModalOpen(true)} className="btn-success">
            <Plus size={20} />
            Ajouter Dépense
          </button>
          <button className="btn-secondary">
            <Download size={20} />
            Exporter données
          </button>
          <button className="btn-secondary">
            <RefreshCw size={20} />
            Actualiser
          </button>
        </div>
      </div>

      {/* Widget Config */}
      {showConfig && (
        <div className="card mb-6 animate-fadeIn">
          <h3 className="font-semibold text-gray-900 mb-4">Configuration des Widgets Analytics</h3>
          <div className="grid grid-cols-3 gap-4">
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={state.widgetConfig.summaryCards}
                onChange={() => toggleWidget('summaryCards')}
                className="w-5 h-5"
              />
              <BarChart3 size={18} className="text-blue-500" />
              <span>Cartes de résumé</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={state.widgetConfig.revenueExpenseChart}
                onChange={() => toggleWidget('revenueExpenseChart')}
                className="w-5 h-5"
              />
              <TrendingUp size={18} className="text-emerald-500" />
              <span>Graphique CA vs Dépenses</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={state.widgetConfig.expensesByCategory}
                onChange={() => toggleWidget('expensesByCategory')}
                className="w-5 h-5"
              />
              <PieChart size={18} className="text-amber-500" />
              <span>Dépenses par catégorie</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={state.widgetConfig.salesByClient}
                onChange={() => toggleWidget('salesByClient')}
                className="w-5 h-5"
              />
              <span>👥 Ventes par client</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={state.widgetConfig.salesByCategory}
                onChange={() => toggleWidget('salesByCategory')}
                className="w-5 h-5"
              />
              <span>📦 Ventes par catégorie</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={state.widgetConfig.expensesList}
                onChange={() => toggleWidget('expensesList')}
                className="w-5 h-5"
              />
              <span>📋 Liste des dépenses</span>
            </label>
          </div>
        </div>
      )}

      {/* Revenue vs Expenses Chart */}
      {state.widgetConfig.revenueExpenseChart && (
        <div className="card mb-6">
          <h3 className="font-semibold text-gray-900 mb-4">Évolution CA vs Dépenses</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="revenus" 
                name="Revenus"
                stroke="#10b981" 
                strokeWidth={2}
                dot={{ fill: '#10b981' }}
              />
              <Line 
                type="monotone" 
                dataKey="depenses" 
                name="Dépenses"
                stroke="#ef4444" 
                strokeWidth={2}
                dot={{ fill: '#ef4444' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Stats Cards */}
      {state.widgetConfig.summaryCards && (
        <div className="grid grid-cols-3 gap-6 mb-6">
          <div className="card">
            <p className="text-gray-500 text-sm mb-1">TOTAL DES DÉPENSES</p>
            <p className="text-3xl font-bold text-gray-900">{formatCurrency(totalExpenses)}</p>
          </div>
          <div className="card">
            <p className="text-gray-500 text-sm mb-1">DÉPENSES CE MOIS</p>
            <p className="text-3xl font-bold text-gray-900">{formatCurrency(monthExpenses)}</p>
          </div>
          <div className="card">
            <p className="text-gray-500 text-sm mb-1">NOMBRE DE TRANSACTIONS</p>
            <p className="text-3xl font-bold text-gray-900">{transactionsCount}</p>
          </div>
        </div>
      )}

      {/* Expenses by Category */}
      {state.widgetConfig.expensesByCategory && expensesByCategory.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Dépenses par catégorie</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Pie
                data={expensesByCategory}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {expensesByCategory.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Add Expense Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title="Ajouter une dépense"
      >
        <form onSubmit={handleAddExpense} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input-field"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Montant *</label>
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                className="input-field"
                min="0"
                step="0.01"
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

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="select-field"
              required
            >
              <option value="">Sélectionner...</option>
              {EXPENSE_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Destinataire *</label>
            <input
              type="text"
              value={formData.destinataire}
              onChange={(e) => setFormData({ ...formData, destinataire: e.target.value })}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pièce jointe (image, PDF, etc.)</label>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFileChange}
              className="input-field"
            />
            {formData.attachment && (
              <div className="mt-2 text-xs text-green-600">Fichier prêt à être ajouté</div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => { setIsModalOpen(false); resetForm(); }}
              className="btn-secondary"
            >
              Annuler
            </button>
            <button type="submit" className="btn-success">
              Ajouter
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
