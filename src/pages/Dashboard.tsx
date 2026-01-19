import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { 
  Pencil, 
  DollarSign, 
  Users, 
  Package, 
  FileText, 
  BarChart3
} from 'lucide-react';

export default function Dashboard() {
  const { state, formatCurrency } = useApp();
  const navigate = useNavigate();

  // Calculs des statistiques
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthInvoices = state.invoices.filter(
    inv => inv.status !== 'brouillon' && inv.createdAt.startsWith(currentMonth)
  );
  const monthRevenue = monthInvoices.reduce((sum, inv) => sum + inv.total, 0);
  
  const monthExpenses = state.transactions
    .filter(t => t.type === 'sortie' && t.date.startsWith(currentMonth))
    .reduce((sum, t) => sum + t.amount, 0);

  const pendingInvoicesTotal = state.invoices
    .filter(inv => inv.status === 'validee')
    .reduce((sum, inv) => sum + inv.total, 0);

  const draftsCount = state.invoices.filter(inv => inv.status === 'brouillon').length;

  const monthNames = [
    'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
    'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'
  ];
  const currentMonthName = monthNames[new Date().getMonth()];

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Tableau de bord</h1>
        
        {/* Taux de change */}
        <div className="bg-blue-600 text-white px-6 py-3 rounded-xl">
          <p className="text-sm opacity-80">Taux de change</p>
          <p className="text-xl font-bold">1 USD = {state.settings.financial.exchangeRate.toLocaleString()} CDF</p>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        {/* Chiffre d'affaires */}
        <div className="card border-2 border-blue-200 flex items-center gap-6">
          <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center">
            <Pencil size={24} className="text-gray-600" />
          </div>
          <div>
            <p className="text-gray-500 text-sm">Chiffre d'affaires</p>
            <p className="text-sm text-gray-400">{currentMonthName} <Pencil size={12} className="inline" /></p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-4xl font-bold text-gray-900">{formatCurrency(monthRevenue)}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl text-gray-400">{monthInvoices.length}</p>
            <p className="text-sm text-gray-400">factures</p>
          </div>
        </div>

        {/* Dépenses */}
        <div className="card-gradient-purple flex items-center gap-6 p-6">
          <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
            <DollarSign size={24} className="text-white" />
          </div>
          <div>
            <p className="text-white/80 text-sm">Dépenses</p>
            <p className="text-sm text-white/60">{currentMonthName} <Pencil size={12} className="inline" /></p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-4xl font-bold text-white">{formatCurrency(monthExpenses)}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-white/80">Estimation</p>
          </div>
        </div>
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <div className="card">
          <p className="text-gray-500 text-sm mb-2">Clients</p>
          <p className="text-4xl font-bold text-gray-900">{state.clients.length}</p>
          <div className="mt-3 h-1 bg-gray-100 rounded">
            <div 
              className="h-full bg-emerald-500 rounded" 
              style={{ width: `${Math.min(state.clients.length * 10, 100)}%` }}
            />
          </div>
        </div>

        <div className="card">
          <p className="text-gray-500 text-sm mb-2">Produits/Services</p>
          <p className="text-4xl font-bold text-gray-900">{state.products.length}</p>
          <div className="mt-3 h-1 bg-gray-100 rounded">
            <div 
              className="h-full bg-blue-500 rounded" 
              style={{ width: `${Math.min(state.products.length * 10, 100)}%` }}
            />
          </div>
        </div>

        <div className="card">
          <p className="text-gray-500 text-sm mb-2">Factures en attente</p>
          <p className="text-4xl font-bold text-gray-900">{formatCurrency(pendingInvoicesTotal)}</p>
        </div>

        <div className="card">
          <p className="text-gray-500 text-sm mb-2">Brouillons sauvegardés</p>
          <p className="text-4xl font-bold text-gray-900">{draftsCount}</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-4 gap-4">
        <button 
          onClick={() => navigate('/facturation')}
          className="btn-primary justify-center py-4 text-lg"
        >
          <FileText size={20} />
          Nouvelle Facture
        </button>

        <button 
          onClick={() => navigate('/clients')}
          className="btn-secondary justify-center py-4 text-lg"
        >
          <Users size={20} />
          Ajouter Client
        </button>

        <button 
          onClick={() => navigate('/produits')}
          className="btn-secondary justify-center py-4 text-lg"
        >
          <Package size={20} />
          Nouveau Produit
        </button>

        <button 
          onClick={() => navigate('/analytics')}
          className="btn-cyan justify-center py-4 text-lg"
        >
          <BarChart3 size={20} />
          Voir Analyses
        </button>
      </div>
    </div>
  );
}
