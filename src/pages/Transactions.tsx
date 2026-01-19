import { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Transaction, TransactionType, Currency, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../types';
import Modal from '../components/Modal';
import { 
  Plus, TrendingUp, TrendingDown, Upload, X, FileText, Image, 
  Calendar, DollarSign, Tag, FileCheck, Trash2, Eye, Download
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function Transactions() {
  const { state, dispatch, formatCurrency } = useApp();
  const [activeTab, setActiveTab] = useState<TransactionType>('entree');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<TransactionType>('entree');
  const [previewAttachment, setPreviewAttachment] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    amount: 0,
    currency: 'USD' as Currency,
    category: '',
    sourceOrDestination: '',
    attachment: '',
    attachmentName: '',
  });

  // Filtrage selon l'onglet
  const filteredTransactions = state.transactions.filter(t => t.type === activeTab);

  // Calculs statistiques
  const totalEntrees = state.transactions
    .filter(t => t.type === 'entree')
    .reduce((sum, t) => sum + (t.currency === 'USD' ? t.amount : t.amount / state.settings.financial.exchangeRate), 0);
  
  const totalSorties = state.transactions
    .filter(t => t.type === 'sortie')
    .reduce((sum, t) => sum + (t.currency === 'USD' ? t.amount : t.amount / state.settings.financial.exchangeRate), 0);

  const solde = totalEntrees - totalSorties;

  // Gestion de l'upload de fichier
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      alert('Format non supporté. Veuillez uploader un PDF ou une image (JPEG, PNG, GIF, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Le fichier est trop volumineux. Taille maximale: 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData({
        ...formData,
        attachment: reader.result as string,
        attachmentName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const removeAttachment = () => {
    setFormData({ ...formData, attachment: '', attachmentName: '' });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      description: '',
      amount: 0,
      currency: 'USD',
      category: '',
      sourceOrDestination: '',
      attachment: '',
      attachmentName: '',
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.description || !formData.amount || !formData.category) return;
    
    const newTransaction: Transaction = {
      id: uuidv4(),
      type: modalType,
      date: formData.date,
      description: formData.description,
      amount: Number(formData.amount),
      currency: formData.currency,
      category: formData.category,
      sourceOrDestination: formData.sourceOrDestination,
      attachment: formData.attachment,
      createdBy: state.currentUser?.id || '',
      createdByName: state.currentUser?.fullName || '',
      createdAt: new Date().toISOString(),
    };
    
    dispatch({ type: 'ADD_TRANSACTION', payload: newTransaction });
    setIsModalOpen(false);
    resetForm();
  };

  const deleteTransaction = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette transaction ?')) {
      dispatch({ type: 'DELETE_TRANSACTION', payload: id });
    }
  };

  const downloadAttachment = (attachment: string, transactionId: string) => {
    const link = document.createElement('a');
    link.href = attachment;
    link.download = `piece_jointe_${transactionId}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getFileIcon = (attachment: string) => {
    if (attachment.startsWith('data:application/pdf')) {
      return <FileText className="text-red-500" size={20} />;
    }
    return <Image className="text-blue-500" size={20} />;
  };

  const categories = modalType === 'entree' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="animate-fadeIn">
      {/* Header avec stats */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
          <p className="text-gray-500 mt-1">Gérez vos entrées et sorties d'argent</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => { setIsModalOpen(true); setModalType('entree'); }} 
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <TrendingUp size={18} /> Nouvelle entrée
          </button>
          <button 
            onClick={() => { setIsModalOpen(true); setModalType('sortie'); }} 
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <TrendingDown size={18} /> Nouvelle sortie
          </button>
        </div>
      </div>

      {/* Cartes statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-5 text-white shadow-lg">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-white/20 rounded-lg">
              <TrendingUp size={24} />
            </div>
            <span className="text-green-100 font-medium">Total Entrées</span>
          </div>
          <p className="text-3xl font-bold">{formatCurrency(totalEntrees)}</p>
          <p className="text-green-200 text-sm mt-1">{state.transactions.filter(t => t.type === 'entree').length} transactions</p>
        </div>
        
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-5 text-white shadow-lg">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-white/20 rounded-lg">
              <TrendingDown size={24} />
            </div>
            <span className="text-red-100 font-medium">Total Sorties</span>
          </div>
          <p className="text-3xl font-bold">{formatCurrency(totalSorties)}</p>
          <p className="text-red-200 text-sm mt-1">{state.transactions.filter(t => t.type === 'sortie').length} transactions</p>
        </div>
        
        <div className={`bg-gradient-to-br ${solde >= 0 ? 'from-blue-500 to-blue-600' : 'from-orange-500 to-orange-600'} rounded-xl p-5 text-white shadow-lg`}>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-white/20 rounded-lg">
              <DollarSign size={24} />
            </div>
            <span className={`${solde >= 0 ? 'text-blue-100' : 'text-orange-100'} font-medium`}>Solde</span>
          </div>
          <p className="text-3xl font-bold">{formatCurrency(solde)}</p>
          <p className={`${solde >= 0 ? 'text-blue-200' : 'text-orange-200'} text-sm mt-1`}>
            {solde >= 0 ? 'Bénéfice' : 'Déficit'}
          </p>
        </div>
      </div>

      {/* Tabs Entrée / Sortie */}
      <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
        <button
          className={`px-6 py-2.5 rounded-lg font-semibold transition-all ${
            activeTab === 'entree' 
              ? 'bg-green-600 text-white shadow-md' 
              : 'text-gray-600 hover:bg-gray-200'
          }`}
          onClick={() => setActiveTab('entree')}
        >
          <div className="flex items-center gap-2">
            <TrendingUp size={18} />
            Entrées
          </div>
        </button>
        <button
          className={`px-6 py-2.5 rounded-lg font-semibold transition-all ${
            activeTab === 'sortie' 
              ? 'bg-red-600 text-white shadow-md' 
              : 'text-gray-600 hover:bg-gray-200'
          }`}
          onClick={() => setActiveTab('sortie')}
        >
          <div className="flex items-center gap-2">
            <TrendingDown size={18} />
            Sorties
          </div>
        </button>
      </div>

      {/* Tableau des transactions */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-16">
            <div className={`mx-auto w-16 h-16 rounded-full ${activeTab === 'entree' ? 'bg-green-100' : 'bg-red-100'} flex items-center justify-center mb-4`}>
              {activeTab === 'entree' ? <TrendingUp className="text-green-600" size={32} /> : <TrendingDown className="text-red-600" size={32} />}
            </div>
            <p className="text-gray-500 text-lg">Aucune {activeTab === 'entree' ? 'entrée' : 'sortie'} enregistrée</p>
            <button 
              onClick={() => { setIsModalOpen(true); setModalType(activeTab); }}
              className={`mt-4 ${activeTab === 'entree' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} text-white px-4 py-2 rounded-lg inline-flex items-center gap-2`}
            >
              <Plus size={18} /> Ajouter une {activeTab === 'entree' ? 'entrée' : 'sortie'}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={`${activeTab === 'entree' ? 'bg-green-50' : 'bg-red-50'}`}>
                <tr>
                  <th className="p-4 text-left text-sm font-semibold text-gray-700">
                    <div className="flex items-center gap-2"><Calendar size={16} /> Date</div>
                  </th>
                  <th className="p-4 text-left text-sm font-semibold text-gray-700">Description</th>
                  <th className="p-4 text-left text-sm font-semibold text-gray-700">
                    <div className="flex items-center gap-2"><Tag size={16} /> Catégorie</div>
                  </th>
                  <th className="p-4 text-left text-sm font-semibold text-gray-700">Source/Dest.</th>
                  <th className="p-4 text-right text-sm font-semibold text-gray-700">
                    <div className="flex items-center justify-end gap-2"><DollarSign size={16} /> Montant</div>
                  </th>
                  <th className="p-4 text-center text-sm font-semibold text-gray-700">
                    <div className="flex items-center justify-center gap-2"><FileCheck size={16} /> Pièce</div>
                  </th>
                  <th className="p-4 text-center text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((t, index) => (
                  <tr key={t.id} className={`border-b last:border-0 hover:bg-gray-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                    <td className="p-4 text-sm text-gray-600">{new Date(t.date).toLocaleDateString('fr-FR')}</td>
                    <td className="p-4">
                      <p className="font-medium text-gray-900">{t.description}</p>
                      <p className="text-xs text-gray-500">Par {t.createdByName}</p>
                    </td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${activeTab === 'entree' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {t.category}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-600">{t.sourceOrDestination || '-'}</td>
                    <td className="p-4 text-right">
                      <span className={`font-bold ${activeTab === 'entree' ? 'text-green-600' : 'text-red-600'}`}>
                        {activeTab === 'entree' ? '+' : '-'} {formatCurrency(t.amount, t.currency)}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      {t.attachment ? (
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => setPreviewAttachment(t.attachment || null)} className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors" title="Voir">
                            <Eye size={18} className="text-blue-600" />
                          </button>
                          <button onClick={() => downloadAttachment(t.attachment!, t.id)} className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors" title="Télécharger">
                            <Download size={18} className="text-green-600" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <button onClick={() => deleteTransaction(t.id)} className="p-2 hover:bg-red-100 rounded-lg transition-colors text-red-500 hover:text-red-700" title="Supprimer">
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal d'ajout de transaction */}
      <Modal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); resetForm(); }} title={modalType === 'entree' ? '💰 Nouvelle entrée' : '💸 Nouvelle sortie'}>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5"><Calendar size={14} className="inline mr-1" /> Date</label>
              <input type="date" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5"><Tag size={14} className="inline mr-1" /> Catégorie</label>
              <select className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} required>
                <option value="">Sélectionner...</option>
                {categories.map(cat => (<option key={cat} value={cat}>{cat}</option>))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
            <input type="text" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder="Description de la transaction..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5"><DollarSign size={14} className="inline mr-1" /> Montant</label>
              <input type="number" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder="0.00" value={formData.amount || ''} onChange={e => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} min="0" step="0.01" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Devise</label>
              <select className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" value={formData.currency} onChange={e => setFormData({ ...formData, currency: e.target.value as Currency })}>
                <option value="USD">🇺🇸 USD (Dollar)</option>
                <option value="CDF">🇨🇩 CDF (Franc congolais)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">{modalType === 'entree' ? 'Source' : 'Destination'}</label>
            <input type="text" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder={modalType === 'entree' ? "D'où provient l'argent..." : "À qui/quoi est destiné..."} value={formData.sourceOrDestination} onChange={e => setFormData({ ...formData, sourceOrDestination: e.target.value })} />
          </div>

          {/* Zone d'upload de fichier */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5"><FileCheck size={14} className="inline mr-1" /> Pièce justificative (PDF ou Image)</label>
            
            {formData.attachment ? (
              <div className="border-2 border-dashed border-green-300 bg-green-50 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {getFileIcon(formData.attachment)}
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{formData.attachmentName}</p>
                      <p className="text-xs text-gray-500">Fichier prêt à être enregistré</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {formData.attachment.startsWith('data:image') && (
                      <button type="button" onClick={() => setPreviewAttachment(formData.attachment)} className="p-2 hover:bg-green-200 rounded-lg transition-colors" title="Aperçu">
                        <Eye size={18} className="text-green-700" />
                      </button>
                    )}
                    <button type="button" onClick={removeAttachment} className="p-2 hover:bg-red-100 rounded-lg transition-colors" title="Supprimer">
                      <X size={18} className="text-red-500" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 hover:border-blue-400 rounded-xl p-6 text-center cursor-pointer transition-colors bg-gray-50 hover:bg-blue-50" onClick={() => fileInputRef.current?.click()}>
                <Upload className="mx-auto mb-2 text-gray-400" size={32} />
                <p className="text-gray-600 font-medium">Cliquez pour uploader</p>
                <p className="text-gray-400 text-sm mt-1">PDF, JPEG, PNG, GIF (max 5MB)</p>
              </div>
            )}
            
            <input ref={fileInputRef} type="file" accept=".pdf,image/jpeg,image/png,image/gif,image/webp" onChange={handleFileUpload} className="hidden" />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={() => { setIsModalOpen(false); resetForm(); }} className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors">Annuler</button>
            <button type="submit" className={`px-5 py-2.5 ${modalType === 'entree' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} text-white rounded-lg font-medium transition-colors flex items-center gap-2`}>
              {modalType === 'entree' ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
              Enregistrer
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal de prévisualisation */}
      <Modal isOpen={!!previewAttachment} onClose={() => setPreviewAttachment(null)} title="📎 Pièce justificative">
        <div className="max-h-[70vh] overflow-auto">
          {previewAttachment?.startsWith('data:application/pdf') ? (
            <div className="text-center py-8">
              <FileText className="mx-auto mb-4 text-red-500" size={64} />
              <p className="text-gray-600 mb-4">Fichier PDF</p>
              <a href={previewAttachment} download="piece_jointe.pdf" className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg">
                <Download size={18} /> Télécharger le PDF
              </a>
            </div>
          ) : (
            <img src={previewAttachment || ''} alt="Pièce jointe" className="max-w-full rounded-lg shadow-lg" />
          )}
        </div>
      </Modal>
    </div>
  );
}
