import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { 
  AppState, User, Client, Product, Invoice, Transaction, Settings, WidgetConfig,
  Currency
} from '../types';
import { v4 as uuidv4 } from 'uuid';

// État initial
const getInitialState = (): AppState => {
  const savedState = localStorage.getItem('sct-app-state');
  if (savedState) {
    return JSON.parse(savedState);
  }
  
  return {
    currentUser: null,
    users: [],
    clients: [],
    products: [],
    invoices: [],
    transactions: [],
    settings: {
      company: {
        name: 'Source Creative',
        rccm: 'CD/KIN/RCCM/23-B-001',
        idNational: '01-93-N12345',
        address: 'Avenue Kanyama, 123',
        city: 'Lubumbashi, RD Congo',
        phone: '+243 123 456 789',
        email: 'contact@sourcecreative.cd',
        website: 'www.sourcecreative.cd',
        bankAccounts: [
          {
            id: uuidv4(),
            accountNumber: '00018000240003181120022',
            accountName: 'SOURCE CREATIVE TRAINING SARLU',
            bankName: 'Equity BCDC S.A.R.L',
            currency: 'USD',
          },
          {
            id: uuidv4(),
            accountNumber: '05100 25101 01195436001 55',
            accountName: 'STE SOURCE CREATIVE TRAINING',
            bankName: 'RAWBANK',
            currency: 'USD',
          }
        ],
      },
      financial: {
        exchangeRate: 2850,
        exchangeRateUpdatedAt: new Date().toISOString(),
        defaultCurrency: 'USD',
        taxRate: 16,
        taxEnabled: true,
      },
    },
    widgetConfig: {
      summaryCards: true,
      revenueExpenseChart: true,
      expensesByCategory: true,
      salesByClient: false,
      salesByCategory: false,
      expensesList: true,
    },
  };
};

// Actions
type Action =
  | { type: 'LOGIN'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'DELETE_USER'; payload: string }
  | { type: 'ADD_CLIENT'; payload: Client }
  | { type: 'UPDATE_CLIENT'; payload: Client }
  | { type: 'DELETE_CLIENT'; payload: string }
  | { type: 'ADD_PRODUCT'; payload: Product }
  | { type: 'UPDATE_PRODUCT'; payload: Product }
  | { type: 'DELETE_PRODUCT'; payload: string }
  | { type: 'ADD_INVOICE'; payload: Invoice }
  | { type: 'UPDATE_INVOICE'; payload: Invoice }
  | { type: 'DELETE_INVOICE'; payload: string }
  | { type: 'ADD_TRANSACTION'; payload: Transaction }
  | { type: 'UPDATE_TRANSACTION'; payload: Transaction }
  | { type: 'DELETE_TRANSACTION'; payload: string }
  | { type: 'UPDATE_SETTINGS'; payload: Settings }
  | { type: 'UPDATE_WIDGET_CONFIG'; payload: WidgetConfig }
  | { type: 'IMPORT_DATA'; payload: Partial<AppState> }
  | { type: 'RESET_INVOICES' };

// Reducer
function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOGIN':
      return { ...state, currentUser: action.payload };
    case 'LOGOUT':
      return { ...state, currentUser: null };
    case 'ADD_USER':
      return { ...state, users: [...state.users, action.payload] };
    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map(u => u.id === action.payload.id ? action.payload : u),
        currentUser: state.currentUser?.id === action.payload.id ? action.payload : state.currentUser,
      };
    case 'DELETE_USER':
      return { ...state, users: state.users.filter(u => u.id !== action.payload) };
    case 'ADD_CLIENT':
      return { ...state, clients: [...state.clients, action.payload] };
    case 'UPDATE_CLIENT':
      return { ...state, clients: state.clients.map(c => c.id === action.payload.id ? action.payload : c) };
    case 'DELETE_CLIENT':
      return { ...state, clients: state.clients.filter(c => c.id !== action.payload) };
    case 'ADD_PRODUCT':
      return { ...state, products: [...state.products, action.payload] };
    case 'UPDATE_PRODUCT':
      return { ...state, products: state.products.map(p => p.id === action.payload.id ? action.payload : p) };
    case 'DELETE_PRODUCT':
      return { ...state, products: state.products.filter(p => p.id !== action.payload) };
    case 'ADD_INVOICE':
      return { ...state, invoices: [...state.invoices, action.payload] };
    case 'UPDATE_INVOICE':
      return { ...state, invoices: state.invoices.map(i => i.id === action.payload.id ? action.payload : i) };
    case 'DELETE_INVOICE':
      return { ...state, invoices: state.invoices.filter(i => i.id !== action.payload) };
    case 'ADD_TRANSACTION':
      return { ...state, transactions: [...state.transactions, action.payload] };
    case 'UPDATE_TRANSACTION':
      return { ...state, transactions: state.transactions.map(t => t.id === action.payload.id ? action.payload : t) };
    case 'DELETE_TRANSACTION':
      return { ...state, transactions: state.transactions.filter(t => t.id !== action.payload) };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: action.payload };
    case 'UPDATE_WIDGET_CONFIG':
      return { ...state, widgetConfig: action.payload };
    case 'IMPORT_DATA':
      return {
        ...state,
        users: action.payload.users || state.users,
        clients: action.payload.clients || state.clients,
        products: action.payload.products || state.products,
        invoices: action.payload.invoices || state.invoices,
        transactions: action.payload.transactions || state.transactions,
        settings: action.payload.settings || state.settings,
      };
    case 'RESET_INVOICES':
      return { ...state, invoices: [] };
    default:
      return state;
  }
}

// Context
interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  // Helpers
  login: (username: string, password: string) => User | null;
  logout: () => void;
  formatCurrency: (amount: number, currency?: Currency) => string;
  convertCurrency: (amount: number, from: Currency, to: Currency) => number;
  generateInvoiceNumber: (type: 'normale' | 'proforma') => string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, getInitialState());

  // Sauvegarder dans localStorage à chaque changement
  useEffect(() => {
    localStorage.setItem('sct-app-state', JSON.stringify(state));
  }, [state]);

  // Helper functions
  const login = (usernameOrEmail: string, password: string): User | null => {
    // Permettre la connexion avec username OU email
    const user = state.users.find(
      u => (u.username === usernameOrEmail || u.email === usernameOrEmail) && 
           u.password === password && 
           u.isActive
    );
    if (user) {
      const updatedUser = { ...user, lastLogin: new Date().toISOString() };
      dispatch({ type: 'UPDATE_USER', payload: updatedUser });
      dispatch({ type: 'LOGIN', payload: updatedUser });
      return updatedUser;
    }
    return null;
  };

  const logout = () => {
    dispatch({ type: 'LOGOUT' });
  };

  const formatCurrency = (amount: number, currency: Currency = 'USD'): string => {
    if (currency === 'USD') {
      // Affichage français : 1 000,50
      return `${amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;
    }
    // Pour CDF, on garde 0 décimale mais séparateur français
    return `${amount.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} CDF`;
  };

  const convertCurrency = (amount: number, from: Currency, to: Currency): number => {
    const rate = state.settings.financial.exchangeRate;
    if (from === to) return amount;
    if (from === 'USD' && to === 'CDF') return amount * rate;
    if (from === 'CDF' && to === 'USD') return amount / rate;
    return amount;
  };

  const generateInvoiceNumber = (type: 'normale' | 'proforma'): string => {
    const prefix = type === 'proforma' ? 'PRO' : 'SC';
    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    const dateStr = `${day}${month}${year}`;
    
    // Filtrer les factures du même type pour le même mois
    const currentMonth = date.getMonth();
    const currentYear = date.getFullYear();
    
    const invoicesThisMonth = state.invoices.filter(i => {
      const invoiceDate = new Date(i.createdAt);
      return i.type === type && 
             invoiceDate.getMonth() === currentMonth &&
             invoiceDate.getFullYear() === currentYear;
    });
    
    // Le compteur reprend à 01 chaque nouveau mois
    const count = invoicesThisMonth.length + 1;
    
    return `${prefix}${dateStr}-${String(count).padStart(2, '0')}`;
  };

  const value: AppContextType = {
    state,
    dispatch,
    login,
    logout,
    formatCurrency,
    convertCurrency,
    generateInvoiceNumber,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
