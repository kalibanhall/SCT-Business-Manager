import { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Settings as SettingsType, BankAccount } from '../types';
import { LogoWhiteSVG } from '../assets/logo';
import { Edit, Save, X, Building, DollarSign, Info, Plus, Trash2, Database, Download, Upload, AlertTriangle, RotateCcw } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

type Tab = 'entreprise' | 'financiers' | 'donnees' | 'apropos';

export default function Settings() {
  const { state, dispatch } = useApp();
  const [activeTab, setActiveTab] = useState<Tab>('entreprise');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<SettingsType>(state.settings);
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: formData });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setFormData(state.settings);
    setIsEditing(false);
  };

  const addBankAccount = () => {
    const newAccount: BankAccount = {
      id: uuidv4(),
      accountNumber: '',
      accountName: '',
      bankName: '',
      currency: 'USD',
    };
    setFormData({
      ...formData,
      company: {
        ...formData.company,
        bankAccounts: [...formData.company.bankAccounts, newAccount],
      },
    });
  };

  const updateBankAccount = (id: string, field: keyof BankAccount, value: string) => {
    setFormData({
      ...formData,
      company: {
        ...formData.company,
        bankAccounts: formData.company.bankAccounts.map(acc =>
          acc.id === id ? { ...acc, [field]: value } : acc
        ),
      },
    });
  };

  const removeBankAccount = (id: string) => {
    setFormData({
      ...formData,
      company: {
        ...formData.company,
        bankAccounts: formData.company.bankAccounts.filter(acc => acc.id !== id),
      },
    });
  };

  // Fonctions d'import/export de données
  const handleExportData = () => {
    const dataToExport = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      data: {
        users: state.users,
        clients: state.clients,
        products: state.products,
        invoices: state.invoices,
        transactions: state.transactions,
        settings: state.settings,
      }
    };
    
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sct-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const importedData = JSON.parse(content);
        
        // Vérifier si c'est un format valide
        if (importedData.data) {
          // Nouveau format avec métadonnées
          if (importedData.data.users) {
            dispatch({ type: 'IMPORT_DATA', payload: importedData.data });
          }
        } else if (importedData.users || importedData.clients || importedData.invoices) {
          // Ancien format direct (localStorage brut)
          dispatch({ type: 'IMPORT_DATA', payload: importedData });
        } else {
          throw new Error('Format de fichier non reconnu');
        }
        
        setImportMessage({ type: 'success', text: 'Données importées avec succès ! Rechargez la page pour voir les changements.' });
        setTimeout(() => window.location.reload(), 2000);
      } catch (error) {
        setImportMessage({ type: 'error', text: 'Erreur lors de l\'import: fichier invalide ou corrompu.' });
      }
    };
    reader.readAsText(file);
    
    // Reset l'input pour permettre de réimporter le même fichier
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImportOldApp = () => {
    // Essayer de lire l'ancien localStorage avec la clé de l'ancienne app
    const possibleKeys = ['sct-app-state', 'sct-business-manager', 'app-state', 'invoiceApp'];
    let importedData = null;
    
    for (const key of possibleKeys) {
      const stored = localStorage.getItem(key);
      if (stored && key !== 'sct-app-state') { // Ne pas réimporter les données actuelles
        try {
          importedData = JSON.parse(stored);
          break;
        } catch {
          continue;
        }
      }
    }
    
    if (importedData) {
      if (confirm('Des données d\'une ancienne application ont été trouvées. Voulez-vous les importer ? Cela remplacera vos données actuelles.')) {
        dispatch({ type: 'IMPORT_DATA', payload: importedData });
        setImportMessage({ type: 'success', text: 'Données de l\'ancienne application importées avec succès !' });
        setTimeout(() => window.location.reload(), 2000);
      }
    } else {
      setImportMessage({ type: 'error', text: 'Aucune donnée d\'ancienne application trouvée sur cet ordinateur.' });
    }
  };

  const handleResetInvoiceNumbers = () => {
    if (confirm('Êtes-vous sûr de vouloir réinitialiser le numérotage des factures ? Toutes les factures existantes seront supprimées. Cette action est irréversible.')) {
      dispatch({ type: 'RESET_INVOICES' });
      setImportMessage({ type: 'success', text: 'Numérotage des factures réinitialisé avec succès !' });
    }
  };

  const tabs = [
    { id: 'entreprise', label: 'Entreprise', icon: Building },
    { id: 'financiers', label: 'Paramètres Financiers', icon: DollarSign },
    { id: 'donnees', label: 'Données', icon: Database },
    { id: 'apropos', label: 'À propos', icon: Info },
  ];

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
            <Building size={20} className="text-purple-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Paramètres</h1>
        </div>
        
        {isEditing ? (
          <div className="flex gap-3">
            <button onClick={handleCancel} className="btn-secondary">
              <X size={20} />
              Annuler
            </button>
            <button onClick={handleSave} className="btn-success">
              <Save size={20} />
              Sauvegarder
            </button>
          </div>
        ) : (
          <button onClick={() => setIsEditing(true)} className="btn-primary">
            <Edit size={20} />
            Modifier
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as Tab)}
            className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.id
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <tab.icon size={18} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="card">
        {/* Entreprise Tab */}
        {activeTab === 'entreprise' && (
          <div className="space-y-6">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 mb-2">
                <Building size={20} className="text-blue-500" />
                Informations de l'entreprise
              </h3>
              <p className="text-gray-500 text-sm mb-4">
                Ces informations apparaîtront sur vos factures et documents officiels
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom de l'entreprise *</label>
                <input
                  type="text"
                  value={formData.company.name}
                  onChange={(e) => setFormData({
                    ...formData,
                    company: { ...formData.company, name: e.target.value }
                  })}
                  className="input-field"
                  disabled={!isEditing}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">RCCM (Registre de Commerce)</label>
                <input
                  type="text"
                  value={formData.company.rccm}
                  onChange={(e) => setFormData({
                    ...formData,
                    company: { ...formData.company, rccm: e.target.value }
                  })}
                  className="input-field"
                  disabled={!isEditing}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ID National</label>
              <input
                type="text"
                value={formData.company.idNational}
                onChange={(e) => setFormData({
                  ...formData,
                  company: { ...formData.company, idNational: e.target.value }
                })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Adresse complète *</label>
              <input
                type="text"
                value={formData.company.address}
                onChange={(e) => setFormData({
                  ...formData,
                  company: { ...formData.company, address: e.target.value }
                })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ville</label>
                <input
                  type="text"
                  value={formData.company.city}
                  onChange={(e) => setFormData({
                    ...formData,
                    company: { ...formData.company, city: e.target.value }
                  })}
                  className="input-field"
                  disabled={!isEditing}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone *</label>
                <input
                  type="tel"
                  value={formData.company.phone}
                  onChange={(e) => setFormData({
                    ...formData,
                    company: { ...formData.company, phone: e.target.value }
                  })}
                  className="input-field"
                  disabled={!isEditing}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={formData.company.email}
                  onChange={(e) => setFormData({
                    ...formData,
                    company: { ...formData.company, email: e.target.value }
                  })}
                  className="input-field"
                  disabled={!isEditing}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Site web</label>
                <input
                  type="url"
                  value={formData.company.website}
                  onChange={(e) => setFormData({
                    ...formData,
                    company: { ...formData.company, website: e.target.value }
                  })}
                  className="input-field"
                  disabled={!isEditing}
                />
              </div>
            </div>

            {/* Bank Accounts */}
            <div className="border-t pt-6 mt-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="flex items-center gap-2 font-semibold text-gray-900">
                  🏦 Comptes Bancaires (USD)
                </h4>
                {isEditing && (
                  <button type="button" onClick={addBankAccount} className="btn-secondary text-sm">
                    <Plus size={16} />
                    Ajouter un compte
                  </button>
                )}
              </div>

              {formData.company.bankAccounts.map((account, index) => (
                <div key={account.id} className="bg-gray-50 p-4 rounded-lg mb-4">
                  <div className="flex justify-between items-center mb-3">
                    <h5 className="font-medium text-blue-600">Compte Bancaire {index + 1}</h5>
                    {isEditing && formData.company.bankAccounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeBankAccount(account.id)}
                        className="p-1 text-red-500 hover:bg-red-100 rounded"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Numéro de compte</label>
                      <input
                        type="text"
                        value={account.accountNumber}
                        onChange={(e) => updateBankAccount(account.id, 'accountNumber', e.target.value)}
                        className="input-field"
                        disabled={!isEditing}
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Intitulé du compte</label>
                      <input
                        type="text"
                        value={account.accountName}
                        onChange={(e) => updateBankAccount(account.id, 'accountName', e.target.value)}
                        className="input-field"
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                  <div className="mt-3">
                    <label className="block text-sm text-gray-600 mb-1">Nom de la banque</label>
                    <input
                      type="text"
                      value={account.bankName}
                      onChange={(e) => updateBankAccount(account.id, 'bankName', e.target.value)}
                      className="input-field"
                      disabled={!isEditing}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Financiers Tab */}
        {activeTab === 'financiers' && (
          <div className="space-y-6">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 mb-2">
                <DollarSign size={20} className="text-amber-500" />
                Paramètres Financiers
              </h3>
              <p className="text-gray-500 text-sm">
                Configuration des devises et du taux de change
              </p>
            </div>

            {/* Exchange Rate */}
            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-semibold text-gray-900 mb-4">Taux de Change</h4>
              <p className="text-3xl font-bold text-blue-600 mb-2">
                1 USD = {formData.financial.exchangeRate.toLocaleString()} CDF
              </p>
              <p className="text-sm text-gray-500">
                Dernière mise à jour: {new Date(formData.financial.exchangeRateUpdatedAt).toLocaleDateString('fr-FR')}
              </p>

              {isEditing && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nouveau taux de change (1 USD = ? CDF)
                  </label>
                  <input
                    type="number"
                    value={formData.financial.exchangeRate}
                    onChange={(e) => setFormData({
                      ...formData,
                      financial: {
                        ...formData.financial,
                        exchangeRate: parseFloat(e.target.value) || 0,
                        exchangeRateUpdatedAt: new Date().toISOString(),
                      }
                    })}
                    className="input-field w-64"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Exemple: Si 1 USD = 2850 CDF, entrez 2850
                  </p>
                </div>
              )}
            </div>

            {/* Default Currency */}
            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-semibold text-gray-900 mb-2">Devise Principale</h4>
              <p className="text-sm text-gray-500 mb-3">Devise par défaut pour les factures</p>
              <div className="flex items-center gap-2 bg-white p-3 rounded-lg border w-fit">
                <span className="text-2xl">💵</span>
                <span className="font-medium">USD - Dollar américain</span>
              </div>
            </div>

            {/* TVA Settings */}
            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-semibold text-gray-900 mb-4">🧾 Taxe sur la Valeur Ajoutée (TVA)</h4>
              <p className="text-sm text-gray-500 mb-4">
                Configurez le taux de TVA appliqué automatiquement sur les factures normales. Les factures proforma sont émises sans TVA.
              </p>

              <div className="flex items-center gap-4 mb-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.financial.taxEnabled}
                    onChange={(e) => setFormData({
                      ...formData,
                      financial: {
                        ...formData.financial,
                        taxEnabled: e.target.checked,
                      }
                    })}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                    disabled={!isEditing}
                  />
                  <span className="font-medium text-gray-700">Activer la TVA sur les factures</span>
                </label>
              </div>

              {formData.financial.taxEnabled && (
                <div className="bg-white p-4 rounded-lg border">
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Taux de TVA (%)
                      </label>
                      <input
                        type="number"
                        value={formData.financial.taxRate}
                        onChange={(e) => setFormData({
                          ...formData,
                          financial: {
                            ...formData.financial,
                            taxRate: parseFloat(e.target.value) || 0,
                          }
                        })}
                        min="0"
                        max="100"
                        step="0.5"
                        className="input-field w-32"
                        disabled={!isEditing}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-3xl font-bold text-blue-600">{formData.financial.taxRate}%</p>
                      <p className="text-sm text-gray-500">Taux actuel</p>
                    </div>
                  </div>
                  <div className="mt-4 bg-blue-50 p-3 rounded-lg">
                    <p className="text-sm text-blue-700">
                      <strong>Exemple :</strong> Pour un montant de 1 000 USD, la TVA sera de{' '}
                      <strong>{(1000 * formData.financial.taxRate / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} USD</strong>,
                      soit un total TTC de{' '}
                      <strong>{(1000 + 1000 * formData.financial.taxRate / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} USD</strong>
                    </p>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    ⚠️ La TVA ne s'applique qu'aux factures normales. Les factures proforma sont toujours émises hors taxe.
                  </p>
                </div>
              )}

              {!formData.financial.taxEnabled && (
                <div className="bg-amber-50 p-3 rounded-lg border border-amber-200">
                  <p className="text-sm text-amber-700">
                    La TVA est actuellement désactivée. Toutes les factures seront émises sans TVA.
                  </p>
                </div>
              )}
            </div>

            {/* Conversion Example */}
            <div className="bg-blue-50 p-6 rounded-xl">
              <h4 className="flex items-center gap-2 font-semibold text-blue-800 mb-4">
                💱 Exemple de Conversion
              </h4>
              <div className="grid grid-cols-2 gap-8">
                <div className="text-center">
                  <p className="text-gray-600">1,000 USD</p>
                  <p className="text-2xl">→</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {(1000 * formData.financial.exchangeRate).toLocaleString()} CDF
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-gray-600">100,000 CDF</p>
                  <p className="text-2xl">→</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {(100000 / formData.financial.exchangeRate).toFixed(2)} USD
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Données Tab */}
        {activeTab === 'donnees' && (
          <div className="space-y-6">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 mb-2">
                <Database size={20} className="text-blue-500" />
                Gestion des Données
              </h3>
              <p className="text-gray-500 text-sm">
                Importez ou exportez vos données pour les sauvegarder ou les transférer
              </p>
            </div>

            {/* Message d'alerte */}
            {importMessage && (
              <div className={`p-4 rounded-xl flex items-center gap-3 ${
                importMessage.type === 'success' 
                  ? 'bg-green-50 text-green-800 border border-green-200' 
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}>
                <AlertTriangle size={20} />
                {importMessage.text}
              </div>
            )}

            {/* Statistiques actuelles */}
            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="font-semibold text-gray-900 mb-4">📊 Statistiques de vos données</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-2xl font-bold text-blue-600">{state.clients.length}</p>
                  <p className="text-gray-500 text-sm">Clients</p>
                </div>
                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-2xl font-bold text-purple-600">{state.products.length}</p>
                  <p className="text-gray-500 text-sm">Produits</p>
                </div>
                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-2xl font-bold text-green-600">{state.invoices.length}</p>
                  <p className="text-gray-500 text-sm">Factures</p>
                </div>
                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-2xl font-bold text-orange-600">{state.transactions.length}</p>
                  <p className="text-gray-500 text-sm">Transactions</p>
                </div>
                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-2xl font-bold text-pink-600">{state.users.length}</p>
                  <p className="text-gray-500 text-sm">Utilisateurs</p>
                </div>
              </div>
            </div>

            {/* Export */}
            <div className="bg-blue-50 p-6 rounded-xl">
              <h4 className="flex items-center gap-2 font-semibold text-blue-800 mb-2">
                <Download size={20} />
                Exporter les données
              </h4>
              <p className="text-blue-600 text-sm mb-4">
                Téléchargez une copie de sauvegarde de toutes vos données
              </p>
              <button onClick={handleExportData} className="btn-primary">
                <Download size={20} />
                Exporter mes données
              </button>
            </div>

            {/* Import */}
            <div className="bg-amber-50 p-6 rounded-xl">
              <h4 className="flex items-center gap-2 font-semibold text-amber-800 mb-2">
                <Upload size={20} />
                Importer des données
              </h4>
              <p className="text-amber-600 text-sm mb-4">
                Restaurez vos données à partir d'un fichier de sauvegarde
              </p>
              <input
                type="file"
                ref={fileInputRef}
                accept=".json"
                onChange={handleImportData}
                className="hidden"
              />
              <button 
                onClick={() => fileInputRef.current?.click()} 
                className="btn-secondary bg-amber-100 hover:bg-amber-200 text-amber-800"
              >
                <Upload size={20} />
                Importer depuis un fichier
              </button>
            </div>

            {/* Récupération ancienne app */}
            <div className="bg-purple-50 p-6 rounded-xl">
              <h4 className="flex items-center gap-2 font-semibold text-purple-800 mb-2">
                🔄 Récupérer l'ancienne base de données
              </h4>
              <p className="text-purple-600 text-sm mb-4">
                Si vous aviez une ancienne version de l'application installée sur ce PC, vous pouvez tenter de récupérer ses données
              </p>
              <button 
                onClick={handleImportOldApp} 
                className="btn-secondary bg-purple-100 hover:bg-purple-200 text-purple-800"
              >
                🔍 Rechercher les anciennes données
              </button>
            </div>

            {/* Réinitialiser le numérotage */}
            <div className="bg-orange-50 p-6 rounded-xl">
              <h4 className="flex items-center gap-2 font-semibold text-orange-800 mb-2">
                <RotateCcw size={20} />
                Réinitialiser le numérotage des factures
              </h4>
              <p className="text-orange-600 text-sm mb-4">
                Remet le compteur de factures à zéro. Toutes les factures existantes seront supprimées.
              </p>
              <button 
                onClick={handleResetInvoiceNumbers} 
                className="btn-secondary bg-orange-100 hover:bg-orange-200 text-orange-800"
              >
                <RotateCcw size={20} />
                Réinitialiser le numérotage
              </button>
            </div>

            {/* Avertissement */}
            <div className="bg-red-50 p-4 rounded-xl border border-red-200">
              <p className="flex items-center gap-2 text-red-800 font-medium">
                <AlertTriangle size={18} />
                Attention
              </p>
              <p className="text-red-600 text-sm mt-1">
                L'importation de données remplacera toutes vos données actuelles. Assurez-vous d'exporter une sauvegarde avant d'importer de nouvelles données.
              </p>
            </div>
          </div>
        )}

        {/* À propos Tab */}
        {activeTab === 'apropos' && (
          <div className="space-y-6">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 mb-2">
                <Info size={20} className="text-blue-500" />
                À propos
              </h3>
            </div>

            {/* App Info Card */}
            <div className="bg-gradient-to-br from-blue-600 via-green-500 to-yellow-400 text-white p-8 rounded-xl text-center shadow-xl">
              <div className="flex justify-center mb-4 bg-white/95 rounded-xl p-4 mx-auto w-fit">
                <LogoWhiteSVG className="w-64 h-32 object-contain" />
              </div>
              <h2 className="text-3xl font-bold mb-2">SCT Business Manager</h2>
              <p className="text-white/90 text-lg">Votre Architecte Numérique</p>
              <div className="mt-4 inline-block bg-white/20 px-4 py-2 rounded-full">
                <span className="font-semibold">Version 2.2.0</span>
              </div>
              <p className="text-white/80 mt-4 max-w-lg mx-auto">
                Application de gestion d'entreprise complète pour la facturation, la gestion des clients, des produits et le suivi des transactions financières.
              </p>
            </div>

            {/* Details */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
                <p className="text-blue-600 text-sm font-medium">Version</p>
                <p className="font-bold text-xl text-blue-900">2.2.0</p>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
                <p className="text-green-600 text-sm font-medium">Développé par</p>
                <p className="font-bold text-green-900">Kaliban Hall</p>
              </div>
              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-xl border border-yellow-200">
                <p className="text-yellow-600 text-sm font-medium">Pour</p>
                <p className="font-bold text-yellow-900">Source Creative</p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
                <p className="text-purple-600 text-sm font-medium">Année</p>
                <p className="font-bold text-xl text-purple-900">2026</p>
              </div>
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200 col-span-2">
                <p className="text-gray-600 text-sm font-medium">Technologies</p>
                <p className="font-bold text-gray-900">Electron + React + TypeScript + TailwindCSS</p>
              </div>
            </div>

            {/* Features */}
            <div className="bg-gray-50 p-6 rounded-xl">
              <h4 className="flex items-center gap-2 font-semibold text-gray-900 mb-4">
                ✨ Fonctionnalités
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <p className="flex items-center gap-2">
                  <span className="text-blue-500">📊</span>
                  Tableau de bord avec statistiques en temps réel
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-blue-500">📄</span>
                  Facturation avec génération PDF professionnelle
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-blue-500">👥</span>
                  Gestion complète des clients
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-blue-500">📦</span>
                  Catalogue de produits et services
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-blue-500">📈</span>
                  Analytics et graphiques détaillés
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-blue-500">👤</span>
                  Gestion multi-utilisateurs
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-blue-500">💱</span>
                  Support multi-devises (USD/CDF)
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-blue-500">💾</span>
                  Fonctionnement 100% hors ligne
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center text-gray-500 pt-4 border-t">
              <p className="font-medium">© 2026 Source Creative. Tous droits réservés.</p>
              <p className="text-sm mt-1">
                Made with <span className="text-red-500">❤</span> by Kaliban Hall
              </p>
              <p className="text-xs mt-2 text-gray-400">
                Version 2.2.0 - Février 2026
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
