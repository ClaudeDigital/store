import React, { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { api } from './api.js';
import Layout from './components/Layout.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Categories from './pages/Categories.jsx';
import POS from './pages/POS.jsx';
import Sales from './pages/Sales.jsx';
import Stock from './pages/Stock.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';

// Global context
export const AppContext = createContext(null);
export function useApp() { return useContext(AppContext); }

// Toast
function ToastContainer({ toasts }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-80">
      {toasts.map(t => (
        <div key={t.id} className={`toast flex items-start gap-3 p-3 rounded-lg shadow-xl border text-sm ${
          t.type === 'success' ? 'bg-emerald-800 border-emerald-600 text-emerald-100' :
          t.type === 'error' ? 'bg-red-800 border-red-600 text-red-100' :
          'bg-slate-700 border-slate-600 text-slate-100'
        }`}>
          <span className="text-lg">{t.type === 'success' ? '✓' : t.type === 'error' ? '✗' : 'ℹ'}</span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [setupDone, setSetupDone] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('store_token');
    setUser(null);
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const status = await api.setupStatus();
        setSetupDone(status.done);
        if (status.done && localStorage.getItem('store_token')) {
          const me = await api.me().catch(() => null);
          if (me) setUser(me);
        }
      } catch {}
      setLoading(false);
    }
    init();
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-400">Duke ngarkuar...</p>
      </div>
    </div>
  );

  return (
    <AppContext.Provider value={{ user, setUser, setupDone, setSetupDone, toast, logout }}>
      {children}
      <ToastContainer toasts={toasts} />
    </AppContext.Provider>
  );
}

function AuthGuard({ children }) {
  const { user, setupDone } = useApp();
  const location = useLocation();
  if (!setupDone) return <Navigate to="/setup" replace />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route path="/setup" element={<SetupGuard><Onboarding /></SetupGuard>} />
          <Route path="/login" element={<LoginGuard><Login /></LoginGuard>} />
          <Route path="/" element={<AuthGuard><Layout /></AuthGuard>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="pos" element={<POS />} />
            <Route path="products" element={<Products />} />
            <Route path="categories" element={<Categories />} />
            <Route path="sales" element={<Sales />} />
            <Route path="stock" element={<Stock />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AppProvider>
    </BrowserRouter>
  );
}

function SetupGuard({ children }) {
  const { setupDone, user } = useApp();
  if (setupDone && user) return <Navigate to="/dashboard" replace />;
  if (setupDone && !user) return <Navigate to="/login" replace />;
  return children;
}

function LoginGuard({ children }) {
  const { user, setupDone } = useApp();
  if (!setupDone) return <Navigate to="/setup" replace />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}
