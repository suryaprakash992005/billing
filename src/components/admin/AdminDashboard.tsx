import React, { useState, useEffect } from 'react';
import { POSDatabase, formatINR } from '../../services/db';
import type { Product } from '../../services/db';
import { usePOS } from '../../context/POSContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { 
  TrendingUp, ShoppingBag, AlertTriangle, Users, BarChart3, 
  Settings, Database, Plus, Edit, Trash2, ShieldAlert,
  ArrowUpRight, Globe, Layers, X
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user, usersList, addUser } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { products, categories, settings, refreshProducts, refundCompletedOrder } = usePOS();
  
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'inventory' | 'categories' | 'staff' | 'audit' | 'settings'>('overview');

  // Viewport resize tracking for mobile responsiveness
  const [isMobileLayout, setIsMobileLayout] = useState(window.innerWidth < 1024);
  useEffect(() => {
    const handleResize = () => {
      setIsMobileLayout(window.innerWidth < 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Product CRUD forms state
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  const [prodName, setProdName] = useState('');
  const [prodBarcode, setProdBarcode] = useState('');
  const [prodSKU, setProdSKU] = useState('');
  const [prodSelling, setProdSelling] = useState('');
  const [prodPurchase, setProdPurchase] = useState('');
  const [prodTax, setProdTax] = useState('18');
  const [prodDiscount, setProdDiscount] = useState('0');
  const [prodCategory, setProdCategory] = useState(categories[0]?.name || 'Grocery & Staples');
  const [prodSupplier, setProdSupplier] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodThreshold, setProdThreshold] = useState('5');
  const [prodImage, setProdImage] = useState('https://images.unsplash.com/photo-1542838132-92c53300491e?w=200');

  // Category Form
  const [catName, setCatName] = useState('');

  // Staff Form
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<'manager' | 'cashier'>('cashier');

  // Stock adjustments
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustNote, setAdjustNote] = useState('');

  // Settings Forms
  const [storeName, setStoreName] = useState(settings.storeName);
  const [gstNumber, setGstNumber] = useState(settings.gstNumber);
  const [storeAddress, setStoreAddress] = useState(settings.address);
  const [storePhone, setStorePhone] = useState(settings.phone);
  const [storeEmail, setStoreEmail] = useState(settings.email);
  const [receiptHeader, setReceiptHeader] = useState(settings.receiptHeader);
  const [receiptFooter, setReceiptFooter] = useState(settings.receiptFooter);
  const [supabaseConnected, setSupabaseConnected] = useState(settings.supabaseConnected);
  const [supabaseUrl, setSupabaseUrl] = useState(settings.supabaseUrl || '');
  const [supabaseKey, setSupabaseKey] = useState(settings.supabaseKey || '');
  const [stateCode, setStateCode] = useState(settings.stateCode || '29 (Karnataka)');

  // Analytics Metrics computation
  const orders = POSDatabase.getOrders();
  const logs = POSDatabase.getAuditLogs();
  const shifts = POSDatabase.getShifts();

  const totalSalesRevenue = orders
    .filter(o => o.status === 'completed')
    .reduce((sum, o) => sum + o.total, 0);

  const totalRefundedRevenue = orders
    .filter(o => o.status === 'returned')
    .reduce((sum, o) => sum + o.total, 0);

  const totalProfit = orders
    .filter(o => o.status === 'completed')
    .reduce((sum, o) => {
      const orderPurchaseCost = o.items.reduce((pSum, item) => {
        const matchingProd = products.find(p => p.id === item.productId);
        const purchase = matchingProd ? matchingProd.purchasePrice : (item.price * 0.6);
        return pSum + (purchase * item.quantity);
      }, 0);
      return sum + (o.total - orderPurchaseCost);
    }, 0);

  const lowStockProducts = products.filter(p => p.stock <= p.lowStockThreshold);

  // Generate SKU & Barcode automatically
  const handleAutoGenerateBarcode = () => {
    const generated = `${Math.floor(Math.random() * 900000000000) + 100000000000}`;
    setProdBarcode(generated);
    if (!prodSKU) {
      setProdSKU(`SKU-${prodName.toUpperCase().slice(0, 3)}-${generated.slice(-4)}`);
    }
  };

  // Product actions handler
  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    setProdName('');
    setProdBarcode('');
    setProdSKU('');
    setProdSelling('');
    setProdPurchase('');
    setProdTax('18');
    setProdDiscount('0');
    setProdCategory(categories[0]?.name || 'Grocery & Staples');
    setProdSupplier('');
    setProdStock('10');
    setProdThreshold('5');
    setProdImage('https://images.unsplash.com/photo-1542838132-92c53300491e?w=200');
    setShowProductModal(true);
  };

  const handleOpenEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setProdName(prod.name);
    setProdBarcode(prod.barcode);
    setProdSKU(prod.sku);
    setProdSelling(prod.sellingPrice.toString());
    setProdPurchase(prod.purchasePrice.toString());
    setProdTax(prod.taxRate.toString());
    setProdDiscount(prod.discountRate.toString());
    setProdCategory(prod.category);
    setProdSupplier(prod.supplierName);
    setProdStock(prod.stock.toString());
    setProdThreshold(prod.lowStockThreshold.toString());
    setProdImage(prod.image);
    setShowProductModal(true);
  };

  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName || !prodBarcode || !prodSKU || !prodSelling || !prodPurchase) {
      alert("Please fill all required fields");
      return;
    }

    const itemPayload = {
      name: prodName,
      barcode: prodBarcode,
      sku: prodSKU.toUpperCase(),
      sellingPrice: parseFloat(prodSelling),
      purchasePrice: parseFloat(prodPurchase),
      taxRate: parseFloat(prodTax),
      discountRate: parseFloat(prodDiscount),
      category: prodCategory,
      supplierName: prodSupplier || 'Default Vendor',
      stock: parseInt(prodStock) || 0,
      lowStockThreshold: parseInt(prodThreshold) || 5,
      image: prodImage || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
    };

    if (editingProduct) {
      POSDatabase.updateProduct({ ...itemPayload, id: editingProduct.id });
    } else {
      POSDatabase.addProduct(itemPayload);
    }
    
    setShowProductModal(false);
    refreshProducts();
  };

  const handleDeleteProduct = (id: string) => {
    if (confirm("Are you sure you want to delete this product?")) {
      POSDatabase.deleteProduct(id);
      refreshProducts();
    }
  };

  // Stock Adjustment Submit
  const handleStockAdjustmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct || !adjustQty) return;
    
    const qty = parseInt(adjustQty);
    if (isNaN(qty)) return;
    
    POSDatabase.adjustStock(adjustingProduct.id, qty, 'adjustment', adjustNote || 'Manual adjustment from Admin Dashboard');
    setAdjustingProduct(null);
    setAdjustQty('');
    setAdjustNote('');
    refreshProducts();
  };

  // Category Submit
  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    POSDatabase.addCategory({ name: catName, slug: catName.toLowerCase().replace(/\s+/g, '-'), icon: 'ShoppingBag' });
    setCatName('');
    refreshProducts();
  };

  // Staff Submit
  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName || !staffEmail) return;
    addUser(staffName, staffEmail, staffRole);
    alert(`Staff account created successfully! Login password is: ${staffRole}123`);
    setStaffName('');
    setStaffEmail('');
  };

  // Save Settings
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    POSDatabase.saveSettings({
      storeName,
      gstNumber,
      address: storeAddress,
      phone: storePhone,
      email: storeEmail,
      receiptHeader,
      receiptFooter,
      currencySymbol: '₹',
      stateCode,
      offlineMode: false,
      supabaseConnected,
      supabaseUrl: supabaseConnected ? supabaseUrl : undefined,
      supabaseKey: supabaseConnected ? supabaseKey : undefined,
    });
    alert("Settings updated and synchronized with local cache successfully!");
    refreshProducts();
  };

  return (
    <div className="app-container" style={{ minHeight: 'calc(100vh - 64px)' }}>
      
      {/* Admin Sidebar Navigation (Hidden on screens < 1024px) */}
      <div className="sidebar">
        <div className="sidebar-nav">
          <div style={{ padding: '0 10px 16px 10px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--color-border)', marginBottom: '12px' }}>
            <img src={user?.avatar} alt={user?.name} style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--color-bg-alt)' }} />
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>{user?.name}</div>
              <span className="badge badge-primary" style={{ fontSize: '9px', padding: '1px 5px' }}>{user?.role}</span>
            </div>
          </div>

          <button onClick={() => setActiveTab('overview')} className={`sidebar-link ${activeTab === 'overview' ? 'active' : ''}`}>
            <BarChart3 size={16} /> Overview Summary
          </button>
          <button onClick={() => setActiveTab('products')} className={`sidebar-link ${activeTab === 'products' ? 'active' : ''}`}>
            <ShoppingBag size={16} /> Products CRUD
          </button>
          <button onClick={() => setActiveTab('inventory')} className={`sidebar-link ${activeTab === 'inventory' ? 'active' : ''}`}>
            <AlertTriangle size={16} /> Stock & Low Alerts
          </button>
          <button onClick={() => setActiveTab('categories')} className={`sidebar-link ${activeTab === 'categories' ? 'active' : ''}`}>
            <Layers size={16} /> Categories
          </button>
          <button onClick={() => setActiveTab('staff')} className={`sidebar-link ${activeTab === 'staff' ? 'active' : ''}`}>
            <Users size={16} /> Staff Members
          </button>
          <button onClick={() => setActiveTab('audit')} className={`sidebar-link ${activeTab === 'audit' ? 'active' : ''}`}>
            <ShieldAlert size={16} /> Activity Log
          </button>
          <button onClick={() => setActiveTab('settings')} className={`sidebar-link ${activeTab === 'settings' ? 'active' : ''}`}>
            <Settings size={16} /> Store Config
          </button>
        </div>

        {/* Global settings at bottom of sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Dark Mode</span>
            <button onClick={toggleTheme} className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: '11px' }}>
              {theme === 'dark' ? 'Disable' : 'Enable'}
            </button>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Globe size={12} /> Language
            </span>
            <select 
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="form-input"
              style={{ width: '80px', height: '24px', padding: '0 4px', fontSize: '10px' }}
            >
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="hi">हिंदी</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Workspace Panel */}
      <div className="main-content">
        
        {/* Mobile-first dropdown selector for navigation when sidebar is hidden */}
        {isMobileLayout && (
          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>
              Dashboard View Mode
            </label>
            <select 
              value={activeTab} 
              onChange={(e) => setActiveTab(e.target.value as any)} 
              className="form-input input-touch"
            >
              <option value="overview">Overview Summary</option>
              <option value="products">Products CRUD</option>
              <option value="inventory">Stock & Low Alerts</option>
              <option value="categories">Categories</option>
              <option value="staff">Staff Members</option>
              <option value="audit">Activity Log</option>
              <option value="settings">Store Config</option>
            </select>
          </div>
        )}

        {/* TAB 1: OVERVIEW SUMMARY */}
        {activeTab === 'overview' && (
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '16px', fontFamily: 'var(--font-display)' }}>Stripe-Style Metrics Control</h2>
            
            {/* Responsive Metrics Cards */}
            <div className="metrics-grid">
              <div className="metric-card glass-card">
                <div className="metric-card-header">
                  <span>Gross Sales Volume</span>
                  <TrendingUp size={16} style={{ color: 'var(--color-success)' }} />
                </div>
                <div className="metric-card-value">{formatINR(totalSalesRevenue)}</div>
                <div className="metric-card-subtext" style={{ color: 'var(--color-success)' }}>
                  <ArrowUpRight size={12} /> +12.4% vs last week
                </div>
              </div>

              <div className="metric-card glass-card">
                <div className="metric-card-header">
                  <span>Calculated Net Margin</span>
                  <TrendingUp size={16} style={{ color: 'var(--color-primary)' }} />
                </div>
                <div className="metric-card-value">{formatINR(totalProfit)}</div>
                <div className="metric-card-subtext" style={{ color: 'var(--color-primary)' }}>
                  ~{(totalSalesRevenue > 0 ? (totalProfit / totalSalesRevenue) * 100 : 0).toFixed(1)}% margin (includes {formatINR(totalRefundedRevenue)} refunded)
                </div>
              </div>

              <div className="metric-card glass-card" style={{ borderColor: lowStockProducts.length > 0 ? 'var(--color-danger)' : '' }}>
                <div className="metric-card-header">
                  <span>Low Stock Warnings</span>
                  <AlertTriangle size={16} style={{ color: lowStockProducts.length > 0 ? 'var(--color-danger)' : 'var(--color-text-muted)' }} />
                </div>
                <div className="metric-card-value" style={{ color: lowStockProducts.length > 0 ? 'var(--color-danger)' : '' }}>
                  {lowStockProducts.length}
                </div>
                <div className="metric-card-subtext">
                  Items requiring restock actions
                </div>
              </div>

              <div className="metric-card glass-card">
                <div className="metric-card-header">
                  <span>Total Staff Shifts</span>
                  <Users size={16} />
                </div>
                <div className="metric-card-value">{shifts.length}</div>
                <div className="metric-card-subtext">
                  Logged register openings
                </div>
              </div>
            </div>

            {/* Custom Responsive SVG Chart of Sales Revenue */}
            <div className="glass-card" style={{ padding: '16px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Daily Transaction Volume</h3>
                  <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Aggregated gross billing activity graph</p>
                </div>
                <span className="badge badge-success">Live Updates</span>
              </div>

              <div style={{ position: 'relative', width: '100%', height: '180px' }}>
                <svg width="100%" height="100%" viewBox="0 0 500 150" preserveAspectRatio="none">
                  {/* Grid Lines */}
                  <line x1="0" y1="30" x2="500" y2="30" stroke="var(--color-border)" strokeWidth="0.5" />
                  <line x1="0" y1="75" x2="500" y2="75" stroke="var(--color-border)" strokeWidth="0.5" />
                  <line x1="0" y1="120" x2="500" y2="120" stroke="var(--color-border)" strokeWidth="0.5" />
                  
                  {/* Sales Curve Line path */}
                  <path 
                    d="M0 120 C 50 110, 100 130, 150 90 C 200 50, 250 80, 300 40 C 350 10, 400 120, 450 70 C 480 50, 500 20, 500 20" 
                    fill="none" 
                    stroke="var(--color-primary)" 
                    strokeWidth="3.5" 
                    strokeLinecap="round"
                  />
                  {/* Fill area beneath curve */}
                  <path 
                    d="M0 120 C 50 110, 100 130, 150 90 C 200 50, 250 80, 300 40 C 350 10, 400 120, 450 70 C 480 50, 500 20, 500 20 L 500 150 L 0 150 Z" 
                    fill="var(--color-primary-glow)" 
                  />
                </svg>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--color-text-secondary)', marginTop: '8px', overflowX: 'hidden' }}>
                  <span>08:00 AM</span>
                  <span>11:00 AM</span>
                  <span>02:00 PM</span>
                  <span>05:00 PM</span>
                  <span>08:00 PM</span>
                  <span>10:00 PM</span>
                </div>
              </div>
            </div>

            {/* Invoices List / Refund support */}
            <div className="glass-card" style={{ padding: '16px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>Recent Store Billings</h3>
              
              {isMobileLayout ? (
                // Mobile Card list replacement
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {orders.slice(-6).reverse().map((order) => (
                    <div key={order.id} className="admin-mobile-card">
                      <div className="admin-mobile-card-header">
                        <span className="admin-mobile-card-title">{order.orderNumber}</span>
                        <span className={`badge ${order.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{order.status}</span>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Date:</span>
                        <strong>{new Date(order.date).toLocaleString()}</strong>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Operator:</span>
                        <strong>{order.cashierName}</strong>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Channel:</span>
                        <strong className="badge badge-primary">{order.paymentMethod}</strong>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Grand Total:</span>
                        <strong style={{ color: 'var(--color-primary)' }}>{formatINR(order.total)}</strong>
                      </div>

                      <div className="admin-mobile-card-actions">
                        {order.status === 'completed' ? (
                          <button 
                            onClick={() => refundCompletedOrder(order.id)} 
                            className="btn btn-secondary btn-touch" 
                            style={{ padding: '0 12px', height: '36px', fontSize: '12px' }}
                          >
                            Refund
                          </button>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Refunded</span>
                        )}
                      </div>
                    </div>
                  ))}
                  {orders.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '16px', color: 'var(--color-text-secondary)', fontSize: '13px' }}>
                      No transactions processed yet.
                    </div>
                  )}
                </div>
              ) : (
                // Desktop traditional table
                <div className="pos-table-container">
                  <table className="pos-table">
                    <thead>
                      <tr>
                        <th>Invoice ID</th>
                        <th>Date/Time</th>
                        <th>Cashier</th>
                        <th>Payment</th>
                        <th>Loyalty Earned</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Refund Control</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(-6).reverse().map((order) => (
                        <tr key={order.id}>
                          <td style={{ fontWeight: 'bold' }}>{order.orderNumber}</td>
                          <td>{new Date(order.date).toLocaleString()}</td>
                          <td>{order.cashierName}</td>
                          <td><span className="badge badge-primary">{order.paymentMethod}</span></td>
                          <td>+{order.loyaltyPointsEarned} pts</td>
                          <td style={{ fontWeight: 'bold' }}>{formatINR(order.total)}</td>
                          <td>
                            <span className={`badge ${order.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>
                              {order.status}
                            </span>
                          </td>
                          <td>
                            {order.status === 'completed' ? (
                              <button 
                                onClick={() => refundCompletedOrder(order.id)} 
                                className="btn btn-secondary" 
                                style={{ padding: '2px 8px', fontSize: '11px', height: '24px' }}
                              >
                                Refund
                              </button>
                            ) : (
                              <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Refunded</span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {orders.length === 0 && (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '16px', color: 'var(--color-text-secondary)' }}>No transactions processed yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 2: PRODUCTS CRUD */}
        {activeTab === 'products' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h2 style={{ fontSize: '22px', fontWeight: 800, fontFamily: 'var(--font-display)' }}>Product Inventory Master</h2>
                <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Add, delete, update pricing details</p>
              </div>
              <button onClick={handleOpenCreateModal} className="btn btn-primary btn-touch" style={{ borderRadius: '24px' }}>
                <Plus size={16} /> Add Product Card
              </button>
            </div>

            <div className="glass-card" style={{ padding: '16px' }}>
              {isMobileLayout ? (
                // Mobile stacked cards list
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {products.map((prod) => (
                    <div key={prod.id} className="admin-mobile-card">
                      <div className="admin-mobile-card-header" style={{ border: 'none', marginBottom: '0' }}>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <img src={prod.image} alt={prod.name} style={{ width: '40px', height: '40px', borderRadius: '4px', objectFit: 'cover', background: '#27272a' }} />
                          <div>
                            <span className="admin-mobile-card-title">{prod.name}</span>
                            <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>{prod.category}</div>
                          </div>
                        </div>
                        <span className={`badge ${prod.stock <= prod.lowStockThreshold ? 'badge-danger' : 'badge-success'}`}>
                          {prod.stock} units
                        </span>
                      </div>
                      
                      <div style={{ margin: '4px 0', borderBottom: '1px solid var(--color-border)' }}></div>
                      
                      <div className="admin-mobile-card-detail">
                        <span>SKU:</span>
                        <strong style={{ fontFamily: 'monospace' }}>{prod.sku}</strong>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Barcode:</span>
                        <strong style={{ fontFamily: 'monospace' }}>{prod.barcode}</strong>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Purchase Price:</span>
                        <strong>{formatINR(prod.purchasePrice)}</strong>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Selling Price:</span>
                        <strong style={{ color: 'var(--color-primary)' }}>{formatINR(prod.sellingPrice)}</strong>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Tax Rate (GST):</span>
                        <strong>{prod.taxRate}%</strong>
                      </div>

                      <div className="admin-mobile-card-actions">
                        <button onClick={() => handleOpenEditModal(prod)} className="btn btn-secondary btn-touch" style={{ padding: '0 16px', height: '36px' }}>
                          Edit
                        </button>
                        <button onClick={() => handleDeleteProduct(prod.id)} className="btn btn-secondary btn-touch" style={{ padding: '0 16px', height: '36px', color: 'var(--color-danger)' }}>
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Desktop full details table
                <div className="pos-table-container">
                  <table className="pos-table">
                    <thead>
                      <tr>
                        <th>Image</th>
                        <th>Product Name</th>
                        <th>SKU</th>
                        <th>Barcode</th>
                        <th>Category</th>
                        <th>Purchase Price</th>
                        <th>Selling Price</th>
                        <th>Tax %</th>
                        <th>Stock</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((prod) => (
                        <tr key={prod.id}>
                          <td>
                            <div style={{ width: '40px', height: '40px', borderRadius: '4px', overflow: 'hidden', background: '#27272a' }}>
                              <img src={prod.image} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{prod.name}</div>
                            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Supplier: {prod.supplierName}</span>
                          </td>
                          <td style={{ fontFamily: 'monospace' }}>{prod.sku}</td>
                          <td style={{ fontFamily: 'monospace' }}>{prod.barcode}</td>
                          <td>{prod.category}</td>
                          <td>{formatINR(prod.purchasePrice)}</td>
                          <td style={{ fontWeight: 'bold', color: 'var(--color-primary)' }}>{formatINR(prod.sellingPrice)}</td>
                          <td>{prod.taxRate}%</td>
                          <td>
                            <span className={`badge ${prod.stock <= prod.lowStockThreshold ? 'badge-danger' : 'badge-success'}`}>
                              {prod.stock} units
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button onClick={() => handleOpenEditModal(prod)} className="btn btn-ghost" style={{ padding: '4px' }}>
                                <Edit size={14} />
                              </button>
                              <button onClick={() => handleDeleteProduct(prod.id)} className="btn btn-ghost" style={{ padding: '4px', color: 'var(--color-danger)' }}>
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Product CRUD Modal */}
            {showProductModal && (
              <div className="modal-overlay">
                <div className="modal-content glass-card" style={{ maxWidth: '520px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{editingProduct ? 'Edit Product Card' : 'Add New Product Card'}</h3>
                    <button onClick={() => setShowProductModal(false)} className="btn btn-ghost" style={{ padding: '4px' }}>
                      <X size={18} />
                    </button>
                  </div>

                  <form onSubmit={handleProductSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Product Name *</label>
                        <input type="text" value={prodName} onChange={(e) => setProdName(e.target.value)} className="form-input input-touch" placeholder="e.g. Britannia Biscuit" required />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Category</label>
                        <select value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} className="form-input" style={{ height: isMobileLayout ? '48px' : '38px' }}>
                          {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Barcode ID *</label>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <input type="text" value={prodBarcode} onChange={(e) => setProdBarcode(e.target.value)} className="form-input input-touch" placeholder="UPC / EAN" required />
                          <button type="button" onClick={handleAutoGenerateBarcode} className="btn btn-secondary btn-touch" style={{ padding: '0 12px' }}>Auto</button>
                        </div>
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>SKU Number *</label>
                        <input type="text" value={prodSKU} onChange={(e) => setProdSKU(e.target.value)} className="form-input input-touch" placeholder="e.g. BIS-BRIT-01" required />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Purchase Amount (₹) *</label>
                        <input type="number" step="0.01" value={prodPurchase} onChange={(e) => setProdPurchase(e.target.value)} className="form-input input-touch" placeholder="0.00" required />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Selling Amount (₹) *</label>
                        <input type="number" step="0.01" value={prodSelling} onChange={(e) => setProdSelling(e.target.value)} className="form-input input-touch" placeholder="0.00" required />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Tax Rate (GST %)</label>
                        <select value={prodTax} onChange={(e) => setProdTax(e.target.value)} className="form-input" style={{ height: isMobileLayout ? '48px' : '38px' }}>
                          <option value="0">0% (exempt)</option>
                          <option value="5">5% (Dairy/Produce)</option>
                          <option value="12">12% (Beverages)</option>
                          <option value="18">18% (Groceries/Retail)</option>
                          <option value="28">28% (Luxury goods)</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Default Discount (%)</label>
                        <input type="number" value={prodDiscount} onChange={(e) => setProdDiscount(e.target.value)} className="form-input input-touch" placeholder="0" />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Stock In Hand</label>
                        <input type="number" value={prodStock} onChange={(e) => setProdStock(e.target.value)} className="form-input input-touch" placeholder="10" disabled={!!editingProduct} />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Low Stock Threshold</label>
                        <input type="number" value={prodThreshold} onChange={(e) => setProdThreshold(e.target.value)} className="form-input input-touch" placeholder="5" />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Supplier / Vendor</label>
                        <input type="text" value={prodSupplier} onChange={(e) => setProdSupplier(e.target.value)} className="form-input input-touch" placeholder="Pure Farms Ltd" />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Product Image URL</label>
                        <input type="text" value={prodImage} onChange={(e) => setProdImage(e.target.value)} className="form-input input-touch" placeholder="http://domain.com/img.jpg" />
                      </div>
                    </div>

                    <button type="submit" className="btn btn-primary btn-touch" style={{ marginTop: '8px' }}>
                      Save Product details
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: INVENTORY STOCK CONTROL & ADJUSTMENTS */}
        {activeTab === 'inventory' && (
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '16px', fontFamily: 'var(--font-display)' }}>Stock Balance & Control</h2>
            
            {/* Low stock indicators banner */}
            {lowStockProducts.length > 0 && (
              <div style={{ background: 'var(--color-danger-glow)', border: '1px solid var(--color-danger)', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-danger)', fontWeight: 'bold', fontSize: '14px' }}>
                  <ShieldAlert size={18} />
                  <span>CRITICAL LOW STOCK WARNING</span>
                </div>
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>The following items are below their trigger thresholds and require immediate purchase orders:</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {lowStockProducts.map(p => (
                    <span key={p.id} className="badge badge-danger" style={{ padding: '4px 10px', fontSize: '10px' }}>
                      {p.name} (Stock: {p.stock} / Min: {p.lowStockThreshold})
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="glass-card" style={{ padding: '16px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>Inventory stock adjustments</h3>
              
              {isMobileLayout ? (
                // Mobile stacked list cards
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {products.map((prod) => (
                    <div key={prod.id} className="admin-mobile-card">
                      <div className="admin-mobile-card-header">
                        <span className="admin-mobile-card-title">{prod.name}</span>
                        <span style={{ fontWeight: 'bold', color: prod.stock <= prod.lowStockThreshold ? 'var(--color-danger)' : 'var(--color-success)' }}>
                          {prod.stock} units
                        </span>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>SKU:</span>
                        <strong style={{ fontFamily: 'monospace' }}>{prod.sku}</strong>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Min Threshold:</span>
                        <strong>{prod.lowStockThreshold} units</strong>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Supplier Name:</span>
                        <strong>{prod.supplierName}</strong>
                      </div>
                      <div className="admin-mobile-card-actions">
                        <button 
                          onClick={() => setAdjustingProduct(prod)} 
                          className="btn btn-secondary btn-touch" 
                          style={{ padding: '0 16px', height: '36px', fontSize: '12px' }}
                        >
                          Adjust Balance
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Desktop inventory table
                <div className="pos-table-container">
                  <table className="pos-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Current Balance</th>
                        <th>Min Threshold</th>
                        <th>Supplier Name</th>
                        <th>Stock Adjustments</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((prod) => (
                        <tr key={prod.id}>
                          <td style={{ fontWeight: 600 }}>{prod.name}</td>
                          <td style={{ fontFamily: 'monospace' }}>{prod.sku}</td>
                          <td>
                            <span style={{ fontWeight: 'bold', color: prod.stock <= prod.lowStockThreshold ? 'var(--color-danger)' : 'var(--color-success)' }}>
                              {prod.stock} units
                            </span>
                          </td>
                          <td>{prod.lowStockThreshold} units</td>
                          <td>{prod.supplierName}</td>
                          <td>
                            <button 
                              onClick={() => setAdjustingProduct(prod)} 
                              className="btn btn-secondary" 
                              style={{ padding: '4px 10px', fontSize: '11px', height: '26px' }}
                            >
                              Adjust Balance
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Adjust stock modal */}
            {adjustingProduct && (
              <div className="modal-overlay">
                <div className="modal-content glass-card" style={{ maxWidth: '400px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Adjust Stock: {adjustingProduct.name}</h3>
                    <button onClick={() => setAdjustingProduct(null)} className="btn btn-ghost" style={{ padding: '4px' }}>
                      <X size={18} />
                    </button>
                  </div>
                  
                  <form onSubmit={handleStockAdjustmentSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '8px' }}>
                        Current balance: <strong>{adjustingProduct.stock} units</strong>
                      </p>
                      <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>
                        Add or Subtract Quantity (use negative numbers to reduce)
                      </label>
                      <input 
                        type="number" 
                        value={adjustQty} 
                        onChange={(e) => setAdjustQty(e.target.value)} 
                        className="form-input input-touch" 
                        placeholder="e.g. 50 or -10" 
                        required 
                      />
                    </div>
                    
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>
                        Adjustment Notes
                      </label>
                      <input 
                        type="text" 
                        value={adjustNote} 
                        onChange={(e) => setAdjustNote(e.target.value)} 
                        className="form-input input-touch" 
                        placeholder="e.g. Restocked shelf items / Defective write-off" 
                      />
                    </div>

                    <button type="submit" className="btn btn-primary btn-touch" style={{ marginTop: '6px' }}>
                      Acknowledge Stock Adjustment
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CATEGORIES */}
        {activeTab === 'categories' && (
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '16px', fontFamily: 'var(--font-display)' }}>Categories Management</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 2fr', gap: '20px' }}>
              <div className="glass-card" style={{ padding: '16px', height: 'fit-content' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>Create Category</h3>
                <form onSubmit={handleCategorySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Category Name</label>
                    <input type="text" value={catName} onChange={(e) => setCatName(e.target.value)} className="form-input input-touch" placeholder="e.g. Bakery / Produce" required />
                  </div>
                  <button type="submit" className="btn btn-primary btn-touch">Add Category</button>
                </form>
              </div>

              <div className="glass-card" style={{ padding: '16px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>Categories List</h3>
                
                {isMobileLayout ? (
                  // Mobile categories cards
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {categories.map(c => {
                      const linkedProds = products.filter(p => p.category === c.name).length;
                      return (
                        <div key={c.id} className="admin-mobile-card">
                          <div className="admin-mobile-card-header">
                            <span className="admin-mobile-card-title">{c.name}</span>
                            <span className="badge badge-primary">{linkedProds} products</span>
                          </div>
                          <div className="admin-mobile-card-detail">
                            <span>Category ID:</span>
                            <strong>{c.id}</strong>
                          </div>
                          <div className="admin-mobile-card-detail">
                            <span>URL Slug:</span>
                            <strong style={{ fontFamily: 'monospace' }}>{c.slug}</strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  // Desktop categories list table
                  <div className="pos-table-container">
                    <table className="pos-table">
                      <thead>
                        <tr>
                          <th>Category ID</th>
                          <th>Name</th>
                          <th>URL Slug</th>
                          <th>Products Linked</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categories.map(c => {
                          const linkedProds = products.filter(p => p.category === c.name).length;
                          return (
                            <tr key={c.id}>
                              <td style={{ fontWeight: 'bold' }}>{c.id}</td>
                              <td>{c.name}</td>
                              <td style={{ fontFamily: 'monospace' }}>{c.slug}</td>
                              <td>
                                <span className="badge badge-primary">{linkedProds} products</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: STAFF MANAGEMENT */}
        {activeTab === 'staff' && (
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '16px', fontFamily: 'var(--font-display)' }}>Staff & Cashiers Register</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 2fr', gap: '20px' }}>
              <div className="glass-card" style={{ padding: '16px', height: 'fit-content' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>Register New User</h3>
                <form onSubmit={handleStaffSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Full Name</label>
                    <input type="text" value={staffName} onChange={(e) => setStaffName(e.target.value)} className="form-input input-touch" placeholder="Sarah Connor" required />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Email Address</label>
                    <input type="email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} className="form-input input-touch" placeholder="sarah@apexpos.io" required />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>System Role</label>
                    <select value={staffRole} onChange={(e) => setStaffRole(e.target.value as any)} className="form-input" style={{ height: isMobileLayout ? '48px' : '38px' }}>
                      <option value="cashier">Cashier (POS Register terminals)</option>
                      <option value="manager">Manager (Inventory + Metrics reports)</option>
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary btn-touch">Generate Credentials</button>
                </form>
              </div>

              <div className="glass-card" style={{ padding: '16px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>System Operators List</h3>
                
                {isMobileLayout ? (
                  // Mobile staff cards list
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {usersList.map((u) => (
                      <div key={u.id} className="admin-mobile-card">
                        <div className="admin-mobile-card-header">
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <img src={u.avatar} alt={u.name} style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--color-bg-alt)' }} />
                            <span className="admin-mobile-card-title">{u.name}</span>
                          </div>
                          <span className={`badge ${u.role === 'admin' ? 'badge-danger' : u.role === 'manager' ? 'badge-warning' : 'badge-primary'}`}>
                            {u.role}
                          </span>
                        </div>
                        <div className="admin-mobile-card-detail">
                          <span>Email:</span>
                          <strong>{u.email}</strong>
                        </div>
                        <div className="admin-mobile-card-detail">
                          <span>Store Location:</span>
                          <strong>{u.storeId}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  // Desktop operators table
                  <div className="pos-table-container">
                    <table className="pos-table">
                      <thead>
                        <tr>
                          <th>Avatar</th>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role Assigned</th>
                          <th>Store Location</th>
                        </tr>
                      </thead>
                      <tbody>
                        {usersList.map(u => (
                          <tr key={u.id}>
                            <td>
                              <img src={u.avatar} alt={u.name} style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--color-bg-alt)' }} />
                            </td>
                            <td style={{ fontWeight: 600 }}>{u.name}</td>
                            <td>{u.email}</td>
                            <td>
                              <span className={`badge ${u.role === 'admin' ? 'badge-danger' : u.role === 'manager' ? 'badge-warning' : 'badge-primary'}`}>
                                {u.role}
                              </span>
                            </td>
                            <td>{u.storeId}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: AUDIT TRAIL */}
        {activeTab === 'audit' && (
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '16px', fontFamily: 'var(--font-display)' }}>System Security Audit Trail</h2>
            <div className="glass-card" style={{ padding: '16px' }}>
              
              {isMobileLayout ? (
                // Mobile audit trail cards timeline
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {logs.map((log) => (
                    <div key={log.id} className="admin-mobile-card">
                      <div className="admin-mobile-card-header">
                        <span className="admin-mobile-card-title" style={{ fontFamily: 'monospace', fontSize: '12px' }}>{log.action}</span>
                        <span className={`badge ${log.userRole === 'admin' ? 'badge-danger' : log.userRole === 'manager' ? 'badge-warning' : 'badge-primary'}`} style={{ fontSize: '9px' }}>
                          {log.userRole}
                        </span>
                      </div>
                      <div className="admin-mobile-card-detail">
                        <span>Operator:</span>
                        <strong>{log.userName}</strong>
                      </div>
                      <div className="admin-mobile-card-detail" style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                        <span>Timestamp:</span>
                        <strong>{new Date(log.timestamp).toLocaleString()}</strong>
                      </div>
                      <div style={{ margin: '4px 0', borderBottom: '1px solid var(--color-border)' }}></div>
                      <div style={{ fontSize: '12.5px', color: 'var(--color-text-primary)' }}>
                        {log.details}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Desktop audit log table
                <div className="pos-table-container">
                  <table className="pos-table" style={{ fontSize: '13px' }}>
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Operator</th>
                        <th>Role</th>
                        <th>Action Triggered</th>
                        <th>Action Log details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map(log => (
                        <tr key={log.id}>
                          <td style={{ fontFamily: 'monospace', color: 'var(--color-text-secondary)' }}>{new Date(log.timestamp).toLocaleString()}</td>
                          <td style={{ fontWeight: 600 }}>{log.userName}</td>
                          <td>
                            <span className={`badge ${log.userRole === 'admin' ? 'badge-danger' : log.userRole === 'manager' ? 'badge-warning' : 'badge-primary'}`} style={{ fontSize: '9px' }}>
                              {log.userRole}
                            </span>
                          </td>
                          <td style={{ fontWeight: 'bold', fontFamily: 'monospace' }}>{log.action}</td>
                          <td>{log.details}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: SETTINGS & CONFIG */}
        {activeTab === 'settings' && (
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '16px', fontFamily: 'var(--font-display)' }}>System Configurations</h2>
            
            <form onSubmit={handleSaveSettings} style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 1fr', gap: '20px' }}>
              
              {/* Store profile settings */}
              <div className="glass-card" style={{ padding: '16px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Store Profile</h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Company / Store Name</label>
                    <input type="text" value={storeName} onChange={(e) => setStoreName(e.target.value)} className="form-input input-touch" required />
                  </div>

                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>GSTIN Registration Number</label>
                    <input type="text" value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} className="form-input input-touch" required />
                  </div>

                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>State Code (GST India)</label>
                    <select 
                      value={stateCode} 
                      onChange={(e) => setStateCode(e.target.value)} 
                      className="form-input" 
                      style={{ height: '48px', fontSize: '15px' }}
                      required
                    >
                      <option value="29 (Karnataka)">29 (Karnataka)</option>
                      <option value="27 (Maharashtra)">27 (Maharashtra)</option>
                      <option value="33 (Tamil Nadu)">33 (Tamil Nadu)</option>
                      <option value="09 (Uttar Pradesh)">09 (Uttar Pradesh)</option>
                      <option value="19 (West Bengal)">19 (West Bengal)</option>
                      <option value="36 (Telangana)">36 (Telangana)</option>
                      <option value="07 (Delhi)">07 (Delhi)</option>
                      <option value="24 (Gujarat)">24 (Gujarat)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Store Address Location</label>
                    <textarea value={storeAddress} onChange={(e) => setStoreAddress(e.target.value)} className="form-input" rows={2} style={{ height: 'auto', minHeight: '60px' }} required></textarea>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: isMobileLayout ? '1fr' : '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Store Phone</label>
                      <input type="text" value={storePhone} onChange={(e) => setStorePhone(e.target.value)} className="form-input input-touch" required />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Store Email</label>
                      <input type="email" value={storeEmail} onChange={(e) => setStoreEmail(e.target.value)} className="form-input input-touch" required />
                    </div>
                  </div>
                </div>
              </div>

              {/* Receipt custom layout & Supabase configurations */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                
                <div className="glass-card" style={{ padding: '16px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>Thermal Invoice Receipt Styling</h3>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Receipt Header Text</label>
                      <textarea value={receiptHeader} onChange={(e) => setReceiptHeader(e.target.value)} className="form-input" rows={2} style={{ height: 'auto', fontFamily: 'monospace', minHeight: '50px' }}></textarea>
                    </div>
                    
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Receipt Footer Terms</label>
                      <textarea value={receiptFooter} onChange={(e) => setReceiptFooter(e.target.value)} className="form-input" rows={2} style={{ height: 'auto', fontFamily: 'monospace', minHeight: '50px' }}></textarea>
                    </div>
                  </div>
                </div>

                <div className="glass-card" style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Database size={16} style={{ color: 'var(--color-primary)' }} />
                      <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Supabase Sync Module</h3>
                    </div>
                    <label className="switch">
                      <input 
                        type="checkbox" 
                        checked={supabaseConnected}
                        onChange={(e) => setSupabaseConnected(e.target.checked)}
                      />
                      <span className="slider"></span>
                    </label>
                  </div>

                  {supabaseConnected && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px' }} className="fade-in">
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Supabase API EndPoint URL</label>
                        <input type="text" value={supabaseUrl} onChange={(e) => setSupabaseUrl(e.target.value)} className="form-input input-touch" placeholder="https://xxx.supabase.co" required />
                      </div>
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Supabase Client Anon Key</label>
                        <input type="password" value={supabaseKey} onChange={(e) => setSupabaseKey(e.target.value)} className="form-input input-touch" placeholder="eyJhbGciOi..." required />
                      </div>
                    </div>
                  )}
                  <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '8px' }}>
                    * Synchronizes local IndexedDB orders cache automatically with live DB tables when online state returns.
                  </p>
                </div>

                <button type="submit" className="btn btn-primary btn-touch" style={{ padding: '12px', borderRadius: '24px' }}>
                  Acknowledge Settings Configs
                </button>

              </div>

            </form>
          </div>
        )}

      </div>

    </div>
  );
};
