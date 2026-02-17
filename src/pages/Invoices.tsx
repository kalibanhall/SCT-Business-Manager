import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Invoice, InvoiceType, InvoiceStatus, InvoiceItem, Currency } from '../types';
import Modal from '../components/Modal';
import { generateInvoicePDF } from '../utils/pdfGenerator';
import { 
  Plus, Search, FileText, Eye, Download, Trash2, 
  CheckCircle, Save, X
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function Invoices() {
  const { state, dispatch, formatCurrency, generateInvoiceNumber } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [showDrafts, setShowDrafts] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    clientId: '',
    currency: 'USD' as Currency,
    type: 'normale' as InvoiceType,
    number: generateInvoiceNumber('normale'),
    items: [] as { productId: string; quantity: number; unitPrice: number }[],
    notes: '',
  });

  const resetForm = () => {
    setFormData({
      clientId: '',
      currency: 'USD',
      type: 'normale',
      number: generateInvoiceNumber('normale'),
      items: [],
      notes: '',
    });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { productId: '', quantity: 1, unitPrice: 0 }],
    });
  };

  const removeItem = (index: number) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index),
    });
  };

  const updateItem = (index: number, field: 'productId' | 'quantity' | 'unitPrice', value: string | number) => {
    const newItems = [...formData.items];
    if (field === 'productId' && typeof value === 'string') {
      const product = state.products.find(p => p.id === value);
      if (product) {
        newItems[index] = {
          ...newItems[index],
          productId: value,
          unitPrice: product.price,
          quantity: product.quantity || 1,
        };
      } else {
        newItems[index] = { ...newItems[index], productId: value };
      }
    } else {
      newItems[index] = { ...newItems[index], [field]: value };
    }
    setFormData({ ...formData, items: newItems });
  };

  const calculateSubtotal = () => {
    return formData.items.reduce((sum, item) => {
      return sum + (item.unitPrice * item.quantity);
    }, 0);
  };

  const getTaxRate = () => {
    // Les factures proforma n'ont pas de TVA
    if (formData.type === 'proforma') return 0;
    // Utiliser le taux TVA des paramètres si activé
    if (state.settings.financial.taxEnabled) {
      return state.settings.financial.taxRate;
    }
    return 0;
  };

  const calculateTax = () => {
    return calculateSubtotal() * (getTaxRate() / 100);
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax();
  };

  const handleSubmit = (e: React.FormEvent, isDraft: boolean = false) => {
    e.preventDefault();
    
    const client = state.clients.find(c => c.id === formData.clientId);
    if (!client) return;

    const invoiceItems: InvoiceItem[] = formData.items
      .filter(item => item.productId)
      .map(item => {
        const product = state.products.find(p => p.id === item.productId)!;
        return {
          productId: product.id,
          productName: product.name,
          description: product.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.unitPrice * item.quantity,
        };
      });

    const subtotal = invoiceItems.reduce((sum, item) => sum + item.total, 0);
    
    // Calculer la TVA selon le type de facture et les paramètres
    const taxRate = formData.type === 'proforma' ? 0 : 
      (state.settings.financial.taxEnabled ? state.settings.financial.taxRate : 0);
    const taxAmount = subtotal * (taxRate / 100);
    const total = subtotal + taxAmount;

    const newInvoice: Invoice = {
      id: uuidv4(),
      number: formData.number,
      clientId: client.id,
      clientName: client.name,
      type: formData.type,
      status: isDraft ? 'brouillon' : 'validee',
      items: invoiceItems,
      currency: formData.currency,
      subtotal,
      taxRate,
      tax: taxAmount,
      total,
      notes: formData.notes,
      createdBy: state.currentUser!.id,
      createdByName: state.currentUser!.fullName,
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_INVOICE', payload: newInvoice });
    setIsModalOpen(false);
    resetForm();
  };

  const handleStatusChange = (invoice: Invoice, newStatus: InvoiceStatus) => {
    dispatch({
      type: 'UPDATE_INVOICE',
      payload: { ...invoice, status: newStatus },
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) {
      dispatch({ type: 'DELETE_INVOICE', payload: id });
    }
  };

  const handleDownloadPDF = (invoice: Invoice) => {
    const client = state.clients.find(c => c.id === invoice.clientId);
    if (client) {
      generateInvoicePDF(invoice, client, state.settings);
    }
  };

  // Filtrage
  const filteredInvoices = state.invoices
    .filter(inv => !showDrafts ? inv.status !== 'brouillon' : inv.status === 'brouillon')
    .filter(inv => statusFilter === 'all' || inv.status === statusFilter)
    .filter(inv =>
      inv.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.clientName.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Grouper les factures par mois
  const invoicesByMonth = filteredInvoices.reduce((groups, invoice) => {
    const date = new Date(invoice.createdAt);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const monthLabel = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    
    if (!groups[monthKey]) {
      groups[monthKey] = { label: monthLabel, invoices: [] };
    }
    groups[monthKey].invoices.push(invoice);
    return groups;
  }, {} as Record<string, { label: string; invoices: Invoice[] }>);

  // Trier les mois du plus récent au plus ancien
  const sortedMonths = Object.keys(invoicesByMonth).sort((a, b) => b.localeCompare(a));

  const draftsCount = state.invoices.filter(inv => inv.status === 'brouillon').length;

  const getStatusBadge = (status: InvoiceStatus) => {
    const styles = {
      brouillon: 'bg-gray-100 text-gray-700',
      validee: 'bg-emerald-100 text-emerald-700',
      payee: 'bg-blue-100 text-blue-700',
    };
    const labels = {
      brouillon: 'Brouillon',
      validee: 'Validée',
      payee: 'Payée',
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Facturation</h1>
        <div className="flex gap-3">
          <button
            onClick={() => setShowDrafts(!showDrafts)}
            className={`btn-secondary ${showDrafts ? 'bg-gray-200' : ''}`}
          >
            Brouillons ({draftsCount})
          </button>
          <button onClick={() => setIsModalOpen(true)} className="btn-primary">
            <Plus size={20} />
            Nouvelle facture
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher une facture..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-12"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="select-field w-48"
        >
          <option value="all">Tous les statuts</option>
          <option value="validee">Validée</option>
          <option value="payee">Payée</option>
        </select>
        <button className="btn-secondary">
          <Download size={20} />
          Exporter
        </button>
      </div>

      {/* Invoices List */}
      {filteredInvoices.length === 0 ? (
        <div className="card text-center py-16">
          <FileText size={64} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Aucune facture</h3>
          <p className="text-gray-500 mb-6">Créez votre première facture pour commencer</p>
          <button onClick={() => setIsModalOpen(true)} className="btn-primary mx-auto">
            <Plus size={20} />
            Créer une facture
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {sortedMonths.map((monthKey) => (
            <div key={monthKey}>
              {/* En-tête du mois */}
              <div className="flex items-center gap-4 mb-4">
                <h2 className="text-lg font-semibold text-gray-800 capitalize">
                  {invoicesByMonth[monthKey].label}
                </h2>
                <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm font-medium">
                  {invoicesByMonth[monthKey].invoices.length} facture{invoicesByMonth[monthKey].invoices.length > 1 ? 's' : ''}
                </span>
                <div className="flex-1 border-t border-gray-200"></div>
              </div>
              
              {/* Grille des factures du mois */}
              <div className="grid grid-cols-2 gap-4">
                {invoicesByMonth[monthKey].invoices.map((invoice) => (
                  <div key={invoice.id} className="card animate-slideIn">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{invoice.number}</h3>
                        <p className="text-gray-500">{invoice.clientName}</p>
                        <span className="text-sm text-gray-400">{invoice.type === 'proforma' ? 'Proforma' : 'Normale'}</span>
                      </div>
                      {getStatusBadge(invoice.status)}
                    </div>

                    <div className="text-sm text-gray-600 mb-4">
                      <p>Date: {new Date(invoice.createdAt).toLocaleDateString('fr-FR')}</p>
                      <p>Montant: <span className="font-semibold">{formatCurrency(invoice.total, invoice.currency)}</span></p>
                      <p>Type: {invoice.type === 'proforma' ? 'Proforma' : 'Normale'}</p>
                    </div>

                    <div className="flex gap-2">
                      {invoice.status === 'validee' && (
                        <button
                          onClick={() => handleStatusChange(invoice, 'payee')}
                          className="flex-1 btn-success text-sm py-2"
                        >
                          <CheckCircle size={16} />
                        </button>
                      )}
                      <button 
                        onClick={() => setPreviewInvoice(invoice)}
                        className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => handleDownloadPDF(invoice)}
                        className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
                      >
                        <Download size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(invoice.id)}
                        className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title="Nouvelle facture"
        size="lg"
      >
        <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Client *</label>
              <select
                value={formData.clientId}
                onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                className="select-field"
                required
              >
                <option value="">Sélectionner un client</option>
                {state.clients.map(client => (
                  <option key={client.id} value={client.id}>{client.name}</option>
                ))}
              </select>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Type de facture *</label>
            <select
              value={formData.type}
              onChange={(e) => {
                const newType = e.target.value as InvoiceType;
                setFormData({ 
                  ...formData, 
                  type: newType,
                  number: generateInvoiceNumber(newType),
                });
              }}
              className="select-field w-1/2"
            >
              <option value="normale">Normale</option>
              <option value="proforma">Proforma</option>
            </select>
          </div>

          {/* Articles */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">Articles</label>
              <button type="button" onClick={addItem} className="btn-secondary text-sm py-1">
                <Plus size={16} />
                Ajouter un article
              </button>
            </div>

            {formData.items.map((item, index) => (
              <div key={index} className="flex flex-col gap-2 mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex gap-2">
                  <select
                    value={item.productId}
                    onChange={(e) => updateItem(index, 'productId', e.target.value)}
                    className="select-field flex-1"
                  >
                    <option value="">Sélectionner un produit</option>
                    {state.products.map(product => (
                      <option key={product.id} value={product.id}>
                        {product.name} - {formatCurrency(product.price, product.currency)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="flex gap-2 items-center">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">Prix unitaire</label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                      min="0"
                      step="0.01"
                      className="input-field w-full"
                      placeholder="Prix unitaire"
                    />
                  </div>
                  <div className="w-24">
                    <label className="block text-xs text-gray-500 mb-1">Quantité</label>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                      min="1"
                      className="input-field w-full"
                    />
                  </div>
                  <div className="w-32 text-right">
                    <label className="block text-xs text-gray-500 mb-1">Sous-total</label>
                    <p className="font-semibold text-gray-900 py-2">
                      {formatCurrency(item.unitPrice * item.quantity, formData.currency)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Numéro de facture *</label>
            <input
              type="text"
              value={formData.number}
              onChange={(e) => setFormData({ ...formData, number: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Notes additionnelles..."
              className="input-field resize-none"
              rows={3}
            />
          </div>

          <div className="border-t pt-4 space-y-2">
            <p className="text-right text-sm text-gray-600">
              Sous-total: {formatCurrency(calculateSubtotal(), formData.currency)}
            </p>
            {formData.type !== 'proforma' && state.settings.financial.taxEnabled && (
              <p className="text-right text-sm text-gray-600">
                TVA ({state.settings.financial.taxRate}%): {formatCurrency(calculateTax(), formData.currency)}
              </p>
            )}
            {formData.type === 'proforma' && (
              <p className="text-right text-xs text-amber-600 italic">
                Les factures proforma sont émises sans TVA
              </p>
            )}
            <p className="text-right text-2xl font-bold text-gray-900">
              Total: {formatCurrency(calculateTotal(), formData.currency)}
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={(e) => handleSubmit(e as any, true)}
              className="btn-secondary"
            >
              <Save size={16} />
              Sauvegarder comme brouillon
            </button>
            <button type="submit" className="btn-primary">
              Créer la facture
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-t-2xl">
              <div>
                <h2 className="text-xl font-bold">Facture {previewInvoice.number}</h2>
                <p className="text-purple-100 text-sm">{previewInvoice.type === 'proforma' ? 'Facture Proforma' : 'Facture Normale'}</p>
              </div>
              <button 
                onClick={() => setPreviewInvoice(null)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Company & Client Info */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Entreprise</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="font-medium text-gray-900">{state.settings.company.name}</p>
                    <p>{state.settings.company.address}, {state.settings.company.city}</p>
                    <p>{state.settings.company.phone}</p>
                    <p>{state.settings.company.email}</p>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Client</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="font-medium text-gray-900">{previewInvoice.clientName}</p>
                    {(() => {
                      const client = state.clients.find(c => c.id === previewInvoice.clientId);
                      return client ? (
                        <>
                          <p>{client.address}</p>
                          <p>{client.phone}</p>
                          <p>{client.email}</p>
                        </>
                      ) : null;
                    })()}
                  </div>
                </div>
              </div>

              {/* Invoice Details */}
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Date d'émission</span>
                    <p className="font-medium">{new Date(previewInvoice.createdAt).toLocaleDateString('fr-FR')}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Statut</span>
                    <p className="font-medium capitalize">{previewInvoice.status}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Devise</span>
                    <p className="font-medium">{previewInvoice.currency}</p>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Articles</h3>
                <div className="border rounded-xl overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left p-3 text-sm font-medium text-gray-600">Description</th>
                        <th className="text-center p-3 text-sm font-medium text-gray-600">Qté</th>
                        <th className="text-right p-3 text-sm font-medium text-gray-600">Prix unit.</th>
                        <th className="text-right p-3 text-sm font-medium text-gray-600">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {previewInvoice.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-3 text-sm">{item.description}</td>
                          <td className="p-3 text-sm text-center">{item.quantity}</td>
                          <td className="p-3 text-sm text-right">{formatCurrency(item.unitPrice, previewInvoice.currency)}</td>
                          <td className="p-3 text-sm text-right font-medium">{formatCurrency(item.total, previewInvoice.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-50">
                      {previewInvoice.taxRate > 0 && (
                        <>
                          <tr>
                            <td colSpan={3} className="p-3 text-right text-sm text-gray-600">Sous-total</td>
                            <td className="p-3 text-right text-sm font-medium">
                              {formatCurrency(previewInvoice.subtotal, previewInvoice.currency)}
                            </td>
                          </tr>
                          <tr>
                            <td colSpan={3} className="p-3 text-right text-sm text-gray-600">TVA ({previewInvoice.taxRate}%)</td>
                            <td className="p-3 text-right text-sm font-medium">
                              {formatCurrency(previewInvoice.tax, previewInvoice.currency)}
                            </td>
                          </tr>
                        </>
                      )}
                      <tr>
                        <td colSpan={3} className="p-3 text-right font-semibold">Total</td>
                        <td className="p-3 text-right text-lg font-bold text-purple-600">
                          {formatCurrency(previewInvoice.total, previewInvoice.currency)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Notes */}
              {previewInvoice.notes && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Notes</h3>
                  <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-4">{previewInvoice.notes}</p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 p-6 border-t bg-gray-50 rounded-b-2xl">
              <button
                onClick={() => setPreviewInvoice(null)}
                className="btn-secondary"
              >
                Fermer
              </button>
              <button
                onClick={() => {
                  handleDownloadPDF(previewInvoice);
                  setPreviewInvoice(null);
                }}
                className="btn-primary"
              >
                <Download size={16} />
                Télécharger PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
