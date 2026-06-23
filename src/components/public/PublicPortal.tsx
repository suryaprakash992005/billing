import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../context/AuthContext';
import { ShieldCheck, Zap, HardDriveDownload, Sparkles, CheckCircle2, ChevronRight, LogIn } from 'lucide-react';

export const PublicPortal: React.FC = () => {
  const { login } = useAuth();
  
  const [activeSection, setActiveSection] = useState<'landing' | 'about' | 'pricing' | 'login'>('landing');
  
  // Login Form states
  const [loginRole, setLoginRole] = useState<UserRole>('cashier');
  const [emailInput, setEmailInput] = useState('cashier@apex.io');
  const [passwordInput, setPasswordInput] = useState('cashier123');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRoleChange = (role: UserRole) => {
    setLoginRole(role);
    setEmailInput(`${role}@apex.io`);
    setPasswordInput(`${role}123`);
    setLoginError('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);
    
    // Slight artificial timeout to simulate cloud JWT authentication
    setTimeout(async () => {
      const success = await login(emailInput, passwordInput, loginRole);
      setLoading(false);
      if (!success) {
        setLoginError('Invalid login details or wrong role selection.');
      }
    }, 800);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'radial-gradient(circle at top right, rgba(99,102,241,0.08), transparent 40%), var(--color-bg)' }}>
      
      {/* Public Header Navbar */}
      <header className="navbar">
        <div className="nav-brand" style={{ cursor: 'pointer' }} onClick={() => setActiveSection('landing')}>
          <Zap size={22} style={{ color: 'var(--color-primary)' }} />
          <span>APEX POS</span>
        </div>
        <nav className="nav-links">
          <button 
            onClick={() => setActiveSection('landing')} 
            className={`btn btn-ghost`} 
            style={{ fontSize: '13px', color: activeSection === 'landing' ? 'var(--color-primary)' : '' }}
          >
            Home
          </button>
          <button 
            onClick={() => setActiveSection('about')} 
            className={`btn btn-ghost`} 
            style={{ fontSize: '13px', color: activeSection === 'about' ? 'var(--color-primary)' : '' }}
          >
            About
          </button>
          <button 
            onClick={() => setActiveSection('pricing')} 
            className={`btn btn-ghost`} 
            style={{ fontSize: '13px', color: activeSection === 'pricing' ? 'var(--color-primary)' : '' }}
          >
            Pricing
          </button>
          <button 
            onClick={() => setActiveSection('login')} 
            className="btn btn-primary" 
            style={{ fontSize: '13px', padding: '8px 16px' }}
          >
            Terminal Login
          </button>
        </nav>
      </header>

      {/* ====================================================
          LANDING PAGE SECTION
          ==================================================== */}
      {activeSection === 'landing' && (
        <main style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 20px', maxWidth: '1200px', margin: '0 auto' }}>
          
          {/* Hero Section */}
          <div style={{ textAlign: 'center', maxWidth: '800px', marginBottom: '60px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'var(--color-primary-glow)', border: '1px solid var(--color-primary)', padding: '6px 14px', borderRadius: '99px', fontSize: '12px', fontWeight: 600, color: 'var(--color-primary)', marginBottom: '24px' }}>
              <Sparkles size={13} /> Introducing Apex Enterprise POS v2.0
            </div>
            
            <h1 style={{ fontSize: '48px', fontWeight: 800, fontFamily: 'var(--font-display)', lineHeight: '1.1', marginBottom: '16px', letterSpacing: '-0.03em' }}>
              The Billion-Dollar POS System for Modern Checkout Counters
            </h1>
            
            <p style={{ fontSize: '16px', color: 'var(--color-text-secondary)', lineHeight: '1.6', marginBottom: '32px' }}>
              Run hyper-fast barcode scanning, invoice prints, shift drawer balancing, customer loyalty programs, and visual analytics. Fully resilient with automated offline database synchronization.
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button onClick={() => setActiveSection('login')} className="btn btn-primary" style={{ padding: '12px 24px', fontSize: '15px' }}>
                Open Register Terminal <ChevronRight size={16} />
              </button>
              <button onClick={() => setActiveSection('about')} className="btn btn-secondary" style={{ padding: '12px 24px', fontSize: '15px' }}>
                Learn More
              </button>
            </div>
          </div>

          {/* Features Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', width: '100%' }}>
            
            <div className="glass-card" style={{ padding: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--color-primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', color: 'var(--color-primary)' }}>
                <Zap size={20} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Sub-Second Barcode Scanning</h3>
              <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: '1.5' }}>
                Leverages hardware-accelerated cameras or direct laser scanners to immediately resolve items, apply promotional discounts, and push to shopping carts.
              </p>
            </div>

            <div className="glass-card" style={{ padding: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--color-success-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', color: 'var(--color-success)' }}>
                <HardDriveDownload size={20} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>100% Offline Resilience</h3>
              <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: '1.5' }}>
                Never halt operations during ISP drops. Register shifts, client profiles, and receipts are cached locally and committed to Supabase tables upon reconnection.
              </p>
            </div>

            <div className="glass-card" style={{ padding: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--color-warning-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', color: 'var(--color-warning)' }}>
                <ShieldCheck size={20} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Multi-Role Security & Audits</h3>
              <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', lineHeight: '1.5' }}>
                Separate cashier clock-ins, managers inventory reconciliations, and admin settings overlays. Each critical change logs directly to system security audit trails.
              </p>
            </div>

          </div>

        </main>
      )}

      {/* ====================================================
          ABOUT SOFTWARE SECTION
          ==================================================== */}
      {activeSection === 'about' && (
        <main style={{ flexGrow: 1, padding: '60px 20px', maxWidth: '800px', margin: '0 auto', textAlign: 'left' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: '16px' }}>Enterprise-Grade Checkout Architectural Details</h2>
          
          <p style={{ fontSize: '15px', color: 'var(--color-text-secondary)', lineHeight: '1.7', marginBottom: '20px' }}>
            Apex POS is a premium SaaS solution built for retail spaces, supermarkets, pharmacies, and bakeries. It addresses the fundamental flaw of cloud-only systems: network latency. By caching products, users, categories, and receipts client-side in the browser's sandbox using IndexedDB/LocalStorage, barcode checkouts operate instantly.
          </p>

          <h3 style={{ fontSize: '20px', fontWeight: 700, marginTop: '28px', marginBottom: '12px' }}>Operational Specifications</h3>
          <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--color-text-secondary)', fontSize: '14px' }}>
            <li><strong>Thermal Printer Integration</strong>: Invoices styled exactly for 80mm/58mm rolls utilizing custom browser media styling parameters.</li>
            <li><strong>Loyalty Engine</strong>: Auto-computes customer check-ins, tracks spending, registers loyalty points, and supports coupon redemptions.</li>
            <li><strong>Stripe-Style Admin Controls</strong>: Fully responsive control panels tracking product SKUs, supplier deliveries, hourly analytics, and drawer discrepancies.</li>
          </ul>
        </main>
      )}

      {/* ====================================================
          PRICING GRID SECTION
          ==================================================== */}
      {activeSection === 'pricing' && (
        <main style={{ flexGrow: 1, padding: '60px 20px', maxWidth: '1000px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Transparent Scale Pricing Plans</h2>
          <p style={{ fontSize: '15px', color: 'var(--color-text-secondary)', marginBottom: '40px' }}>Select the ideal setup scale for your store counters</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', width: '100%' }}>
            
            <div className="glass-card" style={{ padding: '32px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ fontSize: '14px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Single Terminal</h4>
                <h2 style={{ fontSize: '36px', fontWeight: 800, margin: '16px 0' }}>$19<span style={{ fontSize: '14px', fontWeight: 'normal', color: 'var(--color-text-secondary)' }}>/mo</span></h2>
                <ul style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--color-text-secondary)', listStyle: 'none', margin: '20px 0' }}>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> 1 Active Cashier register terminal</li>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> Offline storage cache sync</li>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> Basic receipt layout print</li>
                </ul>
              </div>
              <button onClick={() => setActiveSection('login')} className="btn btn-secondary" style={{ width: '100%' }}>Get Starter Terminal</button>
            </div>

            <div className="glass-card" style={{ padding: '32px 24px', borderColor: 'var(--color-primary)', boxShadow: 'var(--shadow-glow)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span className="badge badge-primary" style={{ marginBottom: '8px' }}>Recommended</span>
                <h4 style={{ fontSize: '14px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Store Pack</h4>
                <h2 style={{ fontSize: '36px', fontWeight: 800, margin: '16px 0' }}>$49<span style={{ fontSize: '14px', fontWeight: 'normal', color: 'var(--color-text-secondary)' }}>/mo</span></h2>
                <ul style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--color-text-secondary)', listStyle: 'none', margin: '20px 0' }}>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> Up to 5 Active registers</li>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> Real-time Supabase Database Sync</li>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> Low stock push alerts</li>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> Custom Receipt styling</li>
                </ul>
              </div>
              <button onClick={() => setActiveSection('login')} className="btn btn-primary" style={{ width: '100%' }}>Get Store Pack</button>
            </div>

            <div className="glass-card" style={{ padding: '32px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h4 style={{ fontSize: '14px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Multi-Branch Enterprise</h4>
                <h2 style={{ fontSize: '36px', fontWeight: 800, margin: '16px 0' }}>$149<span style={{ fontSize: '14px', fontWeight: 'normal', color: 'var(--color-text-secondary)' }}>/mo</span></h2>
                <ul style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--color-text-secondary)', listStyle: 'none', margin: '20px 0' }}>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> Unlimited Multi-store terminals</li>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> Dedicated Supabase cloud instance</li>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> Audit trails exporter</li>
                  <li><CheckCircle2 size={13} style={{ color: 'var(--color-success)', marginRight: '6px', display: 'inline' }} /> 24/7 Telephone SLA support</li>
                </ul>
              </div>
              <button onClick={() => setActiveSection('login')} className="btn btn-secondary" style={{ width: '100%' }}>Contact Sales</button>
            </div>

          </div>
        </main>
      )}

      {/* ====================================================
          UNIFIED LOGIN PAGE SECTION
          ==================================================== */}
      {activeSection === 'login' && (
        <main style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
          
          <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '30px' }}>
            
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--color-primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px auto', color: 'var(--color-primary)' }}>
                <LogIn size={24} />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: 700 }}>Apex Register Portal</h3>
              <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Select role and log in to verify dashboard layouts</p>
            </div>

            {/* Quick role selection tabs */}
            <div style={{ display: 'flex', gap: '6px', background: 'var(--color-bg-alt)', padding: '4px', borderRadius: '6px', marginBottom: '20px' }}>
              {(['cashier', 'manager', 'admin'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleRoleChange(role)}
                  style={{ 
                    flexGrow: 1, 
                    padding: '6px', 
                    fontSize: '12px', 
                    borderRadius: '4px', 
                    border: 'none', 
                    cursor: 'pointer',
                    background: loginRole === role ? 'var(--color-surface-active)' : 'transparent',
                    color: loginRole === role ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                    fontWeight: loginRole === role ? 600 : 500,
                    textTransform: 'capitalize'
                  }}
                >
                  {role}
                </button>
              ))}
            </div>

            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Terminal Account Email</label>
                <input 
                  type="email" 
                  value={emailInput} 
                  onChange={(e) => setEmailInput(e.target.value)} 
                  className="form-input" 
                  required 
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Security Password Key</label>
                <input 
                  type="password" 
                  value={passwordInput} 
                  onChange={(e) => setPasswordInput(e.target.value)} 
                  className="form-input" 
                  required 
                />
              </div>

              {loginError && (
                <div style={{ color: 'var(--color-danger)', fontSize: '12px', fontWeight: 600, textAlign: 'center' }}>
                  {loginError}
                </div>
              )}

              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ width: '100%', padding: '12px', marginTop: '6px' }}
                disabled={loading}
              >
                {loading ? 'Verifying Session JWT...' : 'Synchronize Drawer Login'}
              </button>

            </form>

            {/* Helper Quick Credentials Overlay */}
            <div style={{ marginTop: '24px', background: 'var(--color-bg-alt)', border: '1px solid var(--color-border)', borderRadius: '6px', padding: '12px', fontSize: '11px' }}>
              <div style={{ fontWeight: 'bold', color: 'var(--color-text-secondary)', marginBottom: '6px', textTransform: 'uppercase' }}>Quick Login Sandbox Helpers:</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>
                <div>• Cashier: cashier@apex.io / cashier123</div>
                <div>• Manager: manager@apex.io / manager123</div>
                <div>• Admin: admin@apex.io / admin123</div>
              </div>
            </div>

          </div>

        </main>
      )}

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--color-border)', padding: '24px 20px', textAlign: 'center', fontSize: '12px', color: 'var(--color-text-muted)', background: 'var(--color-surface)' }}>
        © {new Date().getFullYear()} Apex POS Systems. All rights reserved. Designed to specifications for Google & Microsoft standards.
      </footer>

    </div>
  );
};
