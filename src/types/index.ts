// Types pour l'application SCT Business Manager

export type UserRole = 'admin' | 'caissier';

export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string;
  password: string;
  secretQuestion: string;
  secretAnswer: string;
  role: UserRole;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

export type ClientType = 'particulier' | 'entreprise';

export interface Client {
  id: string;
  type: ClientType;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  createdAt: string;
}

export type ProductType = 'service' | 'produit';
export type Currency = 'USD' | 'CDF';

export interface Product {
  id: string;
  type: ProductType;
  name: string;
  category: string;
  description?: string;
  price: number;
  currency: Currency;
  quantity?: number; // Ajouté pour permettre la gestion de la quantité
  createdAt: string;
}

export type InvoiceType = 'normale' | 'proforma';
export type InvoiceStatus = 'brouillon' | 'validee' | 'payee';

export interface InvoiceItem {
  productId: string;
  productName: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  clientName: string;
  type: InvoiceType;
  status: InvoiceStatus;
  items: InvoiceItem[];
  currency: Currency;
  subtotal: number;
  taxRate: number;    // Taux TVA appliqué (ex: 16)
  tax: number;        // Montant TVA calculé
  total: number;
  notes?: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export type TransactionType = 'entree' | 'sortie';

export interface Transaction {
  id: string;
  type: TransactionType;
  date: string;
  description: string;
  amount: number;
  currency: Currency;
  category: string;
  sourceOrDestination: string;
  attachment?: string; // chemin ou base64 de la pièce jointe
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface BankAccount {
  id: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  currency: Currency;
}

export interface CompanySettings {
  name: string;
  rccm: string;
  idNational: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  bankAccounts: BankAccount[];
}

export interface FinancialSettings {
  exchangeRate: number;
  exchangeRateUpdatedAt: string;
  defaultCurrency: Currency;
  taxRate: number;       // Taux de TVA en pourcentage (ex: 16 = 16%)
  taxEnabled: boolean;   // Activer/désactiver la TVA
}

export interface Settings {
  company: CompanySettings;
  financial: FinancialSettings;
}

export interface WidgetConfig {
  summaryCards: boolean;
  revenueExpenseChart: boolean;
  expensesByCategory: boolean;
  salesByClient: boolean;
  salesByCategory: boolean;
  expensesList: boolean;
}

export interface AppState {
  currentUser: User | null;
  users: User[];
  clients: Client[];
  products: Product[];
  invoices: Invoice[];
  transactions: Transaction[];
  settings: Settings;
  widgetConfig: WidgetConfig;
}

// Categories prédéfinies
export const EXPENSE_CATEGORIES = [
  'Fournitures',
  'Transport',
  'Loyer',
  'Salaires',
  'Services',
  'Marketing',
  'Équipement',
  'Autres'
];

export const INCOME_CATEGORIES = [
  'Vente',
  'Service',
  'Paiement facture',
  'Subvention',
  'Autres'
];

export const PRODUCT_CATEGORIES = [
  'Formation',
  'Consultation',
  'Matériel',
  'Logiciel',
  'Maintenance',
  'Autres'
];
