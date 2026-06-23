import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { POSProvider, usePOS } from './context/POSContext';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { PublicPortal } from './components/public/PublicPortal';
import { CashierDashboard } from './components/cashier/CashierDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { InvoiceModal } from './components/ui/InvoiceModal';
import { ShoppingCart, Zap, ShieldCheck } from 'lucide-react';

const POSAppContent: React.FC = () => {
  const { user } = useAuth();
  const { settings } = usePOS();
  const [managerViewMode, setManagerViewMode] = useState<'cashier' | 'admin'>('admin');

  // If user is not logged in, render the landing page / public pricing / logins
  if (!user) {
    return <PublicPortal />;
  }

  // Cashier role has access ONLY to the billing POS dashboard
  if (user.role === 'cashier') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
        <header className="navbar">
          <div className="nav-brand">
            <Zap size={20} style={{ color: 'var(--color-primary)' }} />
            <span>{settings.storeName} <strong>POS</strong></span>
          </div>
          <div className="nav-links" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span className="badge badge-primary">Cashier Terminal</span>
            <span>{user.name}</span>
          </div>
        </header>
        <div style={{ flexGrow: 1, overflow: 'hidden' }}>
          <CashierDashboard />
        </div>
        <InvoiceModal />
      </div>
    );
  }

  // Admin/Manager roles can toggle between the Cashier terminal and the Admin dashboard
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      
      {/* Admin/Manager Unified Navigation Bar */}
      <header className="navbar">
        <div className="nav-brand">
          <Zap size={20} style={{ color: 'var(--color-primary)' }} />
          <span>{settings.storeName} <strong>CONTROL</strong></span>
        </div>
        
        <div className="nav-links" style={{ gap: '10px' }}>
          <button 
            onClick={() => setManagerViewMode('admin')} 
            className={`btn btn-secondary ${managerViewMode === 'admin' ? 'active' : ''}`}
            style={{ fontSize: '12px', padding: '6px 12px', height: '32px', borderColor: managerViewMode === 'admin' ? 'var(--color-primary)' : '', background: managerViewMode === 'admin' ? 'var(--color-primary-glow)' : '' }}
          >
            <ShieldCheck size={14} /> Back Office Dashboard
          </button>
          
          <button 
            onClick={() => setManagerViewMode('cashier')} 
            className={`btn btn-secondary ${managerViewMode === 'cashier' ? 'active' : ''}`}
            style={{ fontSize: '12px', padding: '6px 12px', height: '32px', borderColor: managerViewMode === 'cashier' ? 'var(--color-success)' : '', background: managerViewMode === 'cashier' ? 'var(--color-success-glow)' : '' }}
          >
            <ShoppingCart size={14} /> Go to Register POS
          </button>
        </div>
      </header>

      {/* Renders Dashboard view or Cashier view based on Admin toggle selection */}
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {managerViewMode === 'admin' ? <AdminDashboard /> : <CashierDashboard />}
      </div>

      <InvoiceModal />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <POSProvider>
        <LanguageProvider>
          <ThemeProvider>
            <POSAppContent />
          </ThemeProvider>
        </LanguageProvider>
      </POSProvider>
    </AuthProvider>
  );
}

export default App;
