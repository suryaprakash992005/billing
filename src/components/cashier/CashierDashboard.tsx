import React, { useState, useRef, useEffect } from 'react';
import { usePOS } from '../../context/POSContext';
import { formatINR } from '../../services/db';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { 
  Camera, Keyboard, Search, ShoppingCart, Plus, Minus, Trash2, 
  Tag, CreditCard, DollarSign, Sparkles, Layers, 
  UserPlus, Clock, LogOut, CheckCircle2, X
} from 'lucide-react';

export const CashierDashboard: React.FC = () => {
  const { logout } = useAuth();
  const { t } = useLanguage();
  const {
    cart, heldCarts, activeCustomer, activeShift, products, categories, onlineStatus,
    addToCart, removeFromCart, updateQuantity, updateItemDiscount, clearCart,
    holdOrder, recallOrder, applyCoupon, globalDiscountPercent,
    couponCode, startCashierShift, endCashierShift, selectCustomer, addNewCustomer,
    checkout, playScannerBeep, toggleOnline
  } = usePOS();

  // Search and Manual Inputs
  const [searchTerm, setSearchTerm] = useState('');
  const [manualBarcode, setManualBarcode] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Coupon, customer, shift forms
  const [couponInput, setCouponInput] = useState('');
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  
  const [startingCashInput, setStartingCashInput] = useState('100');
  const [closingCashInput, setClosingCashInput] = useState('');
  const [showClosingReport, setShowClosingReport] = useState(false);
  const [closedShiftDetails, setClosedShiftDetails] = useState<any>(null);

  // Camera Barcode Scanning Mock & Live Feed
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Apply payment method choice
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cash' | 'Credit Card' | 'Debit Card' | 'Net Banking'>('Cash');
  const [pointsRedemption, setPointsRedemption] = useState(0);

  // Stop camera stream when unmounted
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 300, height: 180 }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn("Camera hardware access denied/unavailable, falling back to simulator visual.", err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const simulateBarcodeScan = () => {
    // Select a random product barcode to simulate a successful hardware scan
    const validBarcodes = ['8901234567890', '8901234567891', '8901234567892', '8901234567893', '8901234567894', '8901234567895'];
    const randomBarcode = validBarcodes[Math.floor(Math.random() * validBarcodes.length)];
    
    addToCart(randomBarcode);
  };

  // Manual inputs trigger
  const handleManualBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualBarcode.trim()) return;
    
    const prod = products.find(p => p.barcode === manualBarcode.trim() || p.sku.toLowerCase() === manualBarcode.trim().toLowerCase());
    if (prod) {
      addToCart(prod);
      setManualBarcode('');
    } else {
      playScannerBeep('error');
      alert(`Product with barcode "${manualBarcode}" not found.`);
    }
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput) return;
    const success = applyCoupon(couponInput);
    if (success) {
      alert(`Coupon "${couponInput}" applied successfully!`);
    } else {
      alert(`Invalid Coupon Code`);
    }
    setCouponInput('');
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName || !newCustPhone) return;
    addNewCustomer(newCustName, newCustPhone, newCustEmail);
    setShowAddCustomerModal(false);
    setNewCustName('');
    setNewCustPhone('');
    setNewCustEmail('');
  };

  const handleCheckoutSubmit = () => {
    if (cart.length === 0) {
      alert("Cart is empty");
      return;
    }
    const order = checkout(paymentMethod, pointsRedemption);
    if (order) {
      setPointsRedemption(0);
    }
  };

  const handleShiftCloseSubmit = () => {
    const val = parseFloat(closingCashInput);
    if (isNaN(val)) return;
    
    const closed = endCashierShift(val);
    if (closed) {
      setClosedShiftDetails(closed);
      setShowClosingReport(true);
      setClosingCashInput('');
    }
  };

  // Calculations
  const calculateCartSubtotal = () => {
    return cart.reduce((sum, item) => sum + (item.product.sellingPrice * item.quantity), 0);
  };

  const calculateCartDiscounts = () => {
    return cart.reduce((sum, item) => {
      const original = item.product.sellingPrice * item.quantity;
      const combinedPercent = Math.min(100, item.itemDiscountPercent + globalDiscountPercent);
      return sum + (original * (combinedPercent / 100));
    }, 0);
  };

  const calculateCartTax = () => {
    return cart.reduce((sum, item) => {
      const original = item.product.sellingPrice * item.quantity;
      const combinedPercent = Math.min(100, item.itemDiscountPercent + globalDiscountPercent);
      const afterDiscount = original - (original * (combinedPercent / 100));
      return sum + (afterDiscount * (item.product.taxRate / 100));
    }, 0);
  };

  const calculateCartTotal = () => {
    const sub = calculateCartSubtotal();
    const disc = calculateCartDiscounts();
    const tx = calculateCartTax();
    let tot = sub - disc + tx;
    if (activeCustomer && pointsRedemption > 0) {
      tot = Math.max(0, tot - (pointsRedemption / 10));
    }
    return tot;
  };

  // Filters
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.barcode.includes(searchTerm);
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="main-content" style={{ padding: '0', display: 'flex', flexDirection: 'column', height: '100%' }}>
      
      {/* Cashier Status / Shift Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: onlineStatus === 'online' ? 'var(--color-success)' : 'var(--color-danger)' }}></div>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
              Device Status: <span onClick={toggleOnline} style={{ textDecoration: 'underline', cursor: 'pointer', color: 'var(--color-text-primary)' }}>{onlineStatus.toUpperCase()}</span>
            </span>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderLeft: '1px solid var(--color-border)', paddingLeft: '16px' }}>
            <Clock size={15} style={{ color: 'var(--color-primary)' }} />
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
              Shift Status: <strong>{activeShift ? `Open (Started: ${new Date(activeShift.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})` : 'Closed'}</strong>
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {activeShift && (
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input 
                type="number"
                placeholder="End cash amount..."
                value={closingCashInput}
                onChange={(e) => setClosingCashInput(e.target.value)}
                className="form-input"
                style={{ width: '140px', height: '32px', fontSize: '12px' }}
              />
              <button onClick={handleShiftCloseSubmit} className="btn btn-warning" style={{ height: '32px', padding: '0 12px', fontSize: '12px' }}>
                Close Register
              </button>
            </div>
          )}
          <button onClick={logout} className="btn btn-ghost" style={{ padding: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px' }}>
            <LogOut size={15} /> Logout
          </button>
        </div>
      </div>

      {/* Clock-In overlay modal if register shift is closed */}
      {!activeShift && (
        <div className="modal-overlay" style={{ backdropFilter: 'blur(8px)' }}>
          <div className="modal-content glass-card" style={{ maxWidth: '400px', textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'var(--color-primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
              <Clock size={28} style={{ color: 'var(--color-primary)' }} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>Cash Drawer Closed</h3>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '13px', marginBottom: '20px' }}>
              You must open a register shift and log the starting drawer cash to begin scanning items and generating sales invoices.
            </p>
            <div style={{ textAlign: 'left', marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Starting Drawer Cash (₹)</label>
              <input 
                type="number"
                value={startingCashInput}
                onChange={(e) => setStartingCashInput(e.target.value)}
                className="form-input"
                placeholder="e.g. 2000"
              />
            </div>
            <button 
              onClick={() => startCashierShift(parseFloat(startingCashInput) || 0)} 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '12px' }}
            >
              Open Shift & Start Billing
            </button>
          </div>
        </div>
      )}

      {/* Shift Closing Summary Modal */}
      {showClosingReport && closedShiftDetails && (
        <div className="modal-overlay">
          <div className="modal-content glass-card" style={{ maxWidth: '440px' }}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <CheckCircle2 size={44} style={{ color: 'var(--color-success)', margin: '0 auto 12px auto' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Daily Cashier Closing Report</h3>
              <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Shift Summary for {closedShiftDetails.cashierName}</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', background: 'var(--color-bg-alt)', padding: '16px', borderRadius: '8px', border: '1px solid var(--color-border)', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Shift Started:</span>
                <span>{new Date(closedShiftDetails.startTime).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Shift Closed:</span>
                <span>{new Date(closedShiftDetails.endTime).toLocaleString()}</span>
              </div>
              <div style={{ margin: '6px 0', borderBottom: '1px solid var(--color-border)' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Starting Cash:</span>
                <span>{formatINR(closedShiftDetails.startingCash)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Expected Drawer Cash:</span>
                <span>{formatINR(closedShiftDetails.endingCash)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Actual Drawer Cash:</span>
                <span>{formatINR(closedShiftDetails.actualCash)}</span>
              </div>
              <div style={{ margin: '6px 0', borderBottom: '1px solid var(--color-border)' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                <span>Variance (Difference):</span>
                <span style={{ color: closedShiftDetails.difference === 0 ? 'var(--color-success)' : closedShiftDetails.difference > 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                  {closedShiftDetails.difference >= 0 ? `+${formatINR(closedShiftDetails.difference)}` : `-${formatINR(Math.abs(closedShiftDetails.difference))}`}
                </span>
              </div>
            </div>
            <button onClick={() => setShowClosingReport(false)} className="btn btn-primary" style={{ width: '100%' }}>
              Acknowledge & Exit
            </button>
          </div>
        </div>
      )}

      {/* Main Billing Grid */}
      <div className="cashier-pos-grid" style={{ padding: '16px' }}>
        
        {/* ====================================================
            LEFT PANEL: CAMERA, BARCODE & PRODUCT SEARCH
            ==================================================== */}
        <div className="pos-panel glass-card" style={{ padding: '16px' }}>
          
          {/* Section: Barcode Scanner */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ fontSize: '13px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--color-text-secondary)' }}>
                {t('cameraScanner')}
              </h4>
              <button 
                onClick={isCameraActive ? stopCamera : startCamera} 
                className={`btn ${isCameraActive ? 'btn-danger' : 'btn-secondary'}`}
                style={{ padding: '4px 10px', fontSize: '11px', height: '26px' }}
              >
                <Camera size={12} /> {isCameraActive ? 'Disable' : 'Enable'}
              </button>
            </div>
            
            <div className="scanner-container">
              {isCameraActive ? (
                <>
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  ></video>
                  <div className="scanner-laser"></div>
                  <div style={{ position: 'absolute', bottom: '6px', left: '0', right: '0', textAlign: 'center' }}>
                    <button 
                      onClick={simulateBarcodeScan} 
                      className="btn btn-primary" 
                      style={{ padding: '2px 8px', fontSize: '10px', height: '20px', borderRadius: '4px' }}
                    >
                      Simulate Scan Chime
                    </button>
                  </div>
                </>
              ) : (
                <div className="scanner-video-placeholder">
                  <Camera size={26} style={{ color: 'var(--color-text-muted)' }} />
                  <p>Webcam Barcode Scan Feed inactive</p>
                  <button 
                    onClick={simulateBarcodeScan} 
                    className="btn btn-secondary" 
                    style={{ padding: '4px 8px', fontSize: '11px', height: '26px', borderStyle: 'dashed' }}
                  >
                    Simulate Quick Scan Chime
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Section: Manual Barcode Entry */}
          <form onSubmit={handleManualBarcodeSubmit} style={{ marginBottom: '16px' }}>
            <div style={{ position: 'relative' }}>
              <input 
                type="text" 
                placeholder={t('barcodePlaceholder')} 
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value)}
                className="form-input" 
                style={{ paddingLeft: '36px' }}
              />
              <Keyboard size={15} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--color-text-muted)' }} />
            </div>
          </form>

          {/* Section: Product Search & Filters */}
          <div style={{ marginBottom: '12px' }}>
            <div style={{ position: 'relative', marginBottom: '8px' }}>
              <input 
                type="text" 
                placeholder={t('searchProducts')} 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input" 
                style={{ paddingLeft: '36px' }}
              />
              <Search size={15} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--color-text-muted)' }} />
            </div>

            {/* Quick Category tabs */}
            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
              <button 
                onClick={() => setSelectedCategory('All')} 
                className={`btn btn-secondary ${selectedCategory === 'All' ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '11px', height: '26px', background: selectedCategory === 'All' ? 'var(--color-primary-glow)' : '', borderColor: selectedCategory === 'All' ? 'var(--color-primary)' : '' }}
              >
                All
              </button>
              {categories.map((cat) => (
                <button 
                  key={cat.id} 
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`btn btn-secondary ${selectedCategory === cat.name ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '11px', height: '26px', background: selectedCategory === cat.name ? 'var(--color-primary-glow)' : '', borderColor: selectedCategory === cat.name ? 'var(--color-primary)' : '' }}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Section: Scrollable Products Quick Selection List */}
          <div className="pos-panel-scrollable" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {filteredProducts.map((prod) => (
              <div 
                key={prod.id} 
                onClick={() => addToCart(prod)}
                style={{ 
                  background: 'var(--color-bg-alt)', 
                  border: '1px solid var(--color-border)', 
                  borderRadius: 'var(--radius-sm)', 
                  padding: '8px', 
                  cursor: 'pointer', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  justifyContent: 'space-between',
                  gap: '4px',
                  transition: 'transform var(--transition-fast), border-color var(--transition-fast)'
                }}
                className="product-grid-card"
              >
                <div style={{ position: 'relative', width: '100%', height: '70px', borderRadius: '4px', overflow: 'hidden', background: '#27272a' }}>
                  <img src={prod.image} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  {prod.stock <= prod.lowStockThreshold && (
                    <div style={{ position: 'absolute', top: '4px', left: '4px', background: 'var(--color-danger)', color: '#fff', fontSize: '9px', padding: '2px 4px', borderRadius: '2px', fontWeight: 'bold' }}>
                      LOW STOCK: {prod.stock}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: '11px', fontWeight: 600, lineClamp: '2', display: '-webkit-box', WebkitLineClamp: '2', WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '32px' }}>
                  {prod.name}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--color-primary)' }}>{formatINR(prod.sellingPrice)}</span>
                  <span style={{ fontSize: '9px', color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>{prod.sku}</span>
                </div>
              </div>
            ))}
            {filteredProducts.length === 0 && (
              <div style={{ gridColumn: 'span 2', textAlign: 'center', padding: '24px 0', color: 'var(--color-text-muted)', fontSize: '13px' }}>
                No products match criteria
              </div>
            )}
          </div>

        </div>

        {/* ====================================================
            CENTER PANEL: SHOPPING CART SECTION
            ==================================================== */}
        <div className="pos-panel glass-card" style={{ padding: '16px' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid var(--color-border)', paddingBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingCart size={18} style={{ color: 'var(--color-primary)' }} />
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{t('cart')} ({cart.reduce((sum, i) => sum + i.quantity, 0)})</h3>
            </div>
            {cart.length > 0 && (
              <button onClick={clearCart} className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger)', fontSize: '12px' }}>
                <Trash2 size={13} /> Clear
              </button>
            )}
          </div>

          <div className="pos-panel-scrollable" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {cart.map((item) => (
              <div 
                key={item.product.id} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  background: 'var(--color-bg-alt)', 
                  border: '1px solid var(--color-border)', 
                  borderRadius: 'var(--radius-sm)', 
                  padding: '10px',
                  gap: '12px'
                }}
              >
                {/* Item Thumbnail */}
                <div style={{ width: '44px', height: '44px', borderRadius: '4px', overflow: 'hidden', background: '#27272a', flexShrink: 0 }}>
                  <img src={item.product.image} alt={item.product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>

                {/* Desc & Price */}
                <div style={{ flexGrow: 1, minWidth: '0' }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.product.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                      {formatINR(item.product.sellingPrice)}
                    </span>
                    {item.product.taxRate > 0 && (
                      <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                        GST: {item.product.taxRate}%
                      </span>
                    )}
                  </div>
                  
                  {/* Item Discount Controls */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                    <Tag size={10} style={{ color: 'var(--color-danger)' }} />
                    <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>Discount:</span>
                    <input 
                      type="number"
                      min="0"
                      max="100"
                      value={item.itemDiscountPercent || ''}
                      onChange={(e) => updateItemDiscount(item.product.id, parseInt(e.target.value) || 0)}
                      style={{ width: '45px', height: '18px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: '3px', fontSize: '10px', padding: '0 2px', color: '#fff', textAlign: 'center' }}
                    />
                    <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>%</span>
                  </div>
                </div>

                {/* Quantity adjustments */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  <button 
                    onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                    className="btn btn-secondary" 
                    style={{ padding: '4px', borderRadius: '4px', height: '24px', width: '24px' }}
                  >
                    <Minus size={12} />
                  </button>
                  <span style={{ width: '24px', textAlign: 'center', fontSize: '13px', fontWeight: 'bold' }}>
                    {item.quantity}
                  </span>
                  <button 
                    onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                    className="btn btn-secondary" 
                    style={{ padding: '4px', borderRadius: '4px', height: '24px', width: '24px' }}
                  >
                    <Plus size={12} />
                  </button>
                </div>

                {/* Trash */}
                <button 
                  onClick={() => removeFromCart(item.product.id)}
                  className="btn btn-ghost" 
                  style={{ padding: '6px', color: 'var(--color-text-muted)', flexShrink: 0 }}
                >
                  <Trash2 size={14} />
                </button>

              </div>
            ))}

            {cart.length === 0 && (
              <div style={{ textAlign: 'center', padding: '64px 20px', color: 'var(--color-text-muted)' }}>
                <ShoppingCart size={32} style={{ color: 'var(--color-border)', margin: '0 auto 12px auto' }} />
                <p style={{ fontSize: '13px' }}>{t('emptyCart')}</p>
              </div>
            )}
          </div>

          {/* Held Carts quick access bottom drawer */}
          {heldCarts.length > 0 && (
            <div style={{ marginTop: '12px', borderTop: '1px solid var(--color-border)', paddingTop: '12px' }}>
              <h4 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '8px' }}>
                {t('heldOrders')} ({heldCarts.length})
              </h4>
              <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
                {heldCarts.map(hc => (
                  <div 
                    key={hc.id}
                    onClick={() => recallOrder(hc.id)}
                    style={{ 
                      flexShrink: 0, 
                      padding: '6px 10px', 
                      background: 'var(--color-warning-glow)', 
                      border: '1px solid var(--color-warning)', 
                      borderRadius: '4px', 
                      cursor: 'pointer',
                      fontSize: '11px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <span>{hc.customer ? hc.customer.name : 'Quick Order'}</span>
                    <strong style={{ color: 'var(--color-warning)' }}>{hc.items.length} items</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* ====================================================
            RIGHT PANEL: LIVE CHECKOUT SUMMARY & PAYMENTS
            ==================================================== */}
        <div className="pos-panel glass-card" style={{ padding: '16px', justifyContent: 'space-between' }}>
          
          <div>
            {/* Customer loyalty points section */}
            <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '12px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                  Customer Details
                </h4>
                <button 
                  onClick={() => setShowAddCustomerModal(true)} 
                  className="btn btn-ghost" 
                  style={{ padding: '4px 6px', fontSize: '11px', height: '24px', display: 'flex', alignItems: 'center', gap: '2px', color: 'var(--color-primary)' }}
                >
                  <UserPlus size={12} /> New Customer
                </button>
              </div>

              <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                <select 
                  onChange={(e) => selectCustomer(e.target.value || null)}
                  value={activeCustomer?.id || ''}
                  className="form-input"
                  style={{ fontSize: '12px', height: '32px', padding: '0 8px' }}
                >
                  <option value="">-- Guest Checkout --</option>
                  {/* Simulating fetch from DB */}
                  <option value="cust-1">John Doe (9876543210)</option>
                  <option value="cust-2">Jane Smith (9876543211)</option>
                  <option value="cust-3">Raj Kumar (9876543212)</option>
                </select>
              </div>

              {activeCustomer && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--color-primary-glow)', padding: '6px 10px', borderRadius: '4px', border: '1px solid var(--color-primary)' }}>
                  <div style={{ fontSize: '12px' }}>
                    <strong>{activeCustomer.name}</strong> ({activeCustomer.phone})
                  </div>
                  <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-primary)' }}>
                    {activeCustomer.loyaltyPoints} Points
                  </div>
                </div>
              )}
            </div>

            {/* Billing calculations panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>{t('subtotal')}</span>
                <span>{formatINR(calculateCartSubtotal())}</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-success)' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>{t('tax')} (GST)</span>
                <span>+{formatINR(calculateCartTax())}</span>
              </div>

              {calculateCartDiscounts() > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-danger)' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>{t('discount')}</span>
                  <span>-{formatINR(calculateCartDiscounts())}</span>
                </div>
              )}

              {/* Coupon inputs */}
              <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '4px', margin: '4px 0' }}>
                <input 
                  type="text" 
                  placeholder="Coupon: APEX10, SUPER20..."
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  className="form-input"
                  style={{ height: '28px', fontSize: '11px' }}
                />
                <button type="submit" className="btn btn-secondary" style={{ height: '28px', padding: '0 8px', fontSize: '11px' }}>
                  Apply
                </button>
              </form>

              {couponCode && (
                <div style={{ fontSize: '11px', color: 'var(--color-success)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Code Active: <strong>{couponCode}</strong></span>
                  <span>-{globalDiscountPercent}%</span>
                </div>
              )}

              {/* Loyalty Redemption calculation */}
              {activeCustomer && activeCustomer.loyaltyPoints >= 10 && (
                <div style={{ margin: '4px 0', padding: '8px', background: 'var(--color-bg-alt)', borderRadius: '4px', border: '1px solid var(--color-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600 }}>Redeem Points?</span>
                    <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>10 pts = ₹1.00</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input 
                      type="number"
                      min="0"
                      max={activeCustomer.loyaltyPoints}
                      step="10"
                      value={pointsRedemption || ''}
                      onChange={(e) => setPointsRedemption(Math.min(activeCustomer.loyaltyPoints, parseInt(e.target.value) || 0))}
                      className="form-input"
                      style={{ height: '24px', fontSize: '11px', width: '90px' }}
                      placeholder="Pts (e.g. 50)"
                    />
                    {pointsRedemption > 0 && (
                      <span style={{ fontSize: '11px', color: 'var(--color-danger)', fontWeight: 'bold' }}>
                        -{formatINR(pointsRedemption / 10)} off
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 800, borderTop: '1px solid var(--color-border)', paddingTop: '10px', marginTop: '4px' }}>
                <span style={{ fontFamily: 'var(--font-display)' }}>{t('total')}</span>
                <span style={{ color: 'var(--color-primary)' }}>{formatINR(calculateCartTotal())}</span>
              </div>
            </div>

            {/* Payment Channels Grid */}
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '8px' }}>
                {t('paymentMethod')}
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <button 
                  onClick={() => setPaymentMethod('Cash')}
                  className={`btn btn-secondary ${paymentMethod === 'Cash' ? 'active' : ''}`}
                  style={{ padding: '8px', fontSize: '12px', height: '36px', borderColor: paymentMethod === 'Cash' ? 'var(--color-primary)' : '' }}
                >
                  <DollarSign size={13} style={{ marginRight: '4px', display: 'inline' }} /> Cash
                </button>
                <button 
                  onClick={() => setPaymentMethod('UPI')}
                  className={`btn btn-secondary ${paymentMethod === 'UPI' ? 'active' : ''}`}
                  style={{ padding: '8px', fontSize: '12px', height: '36px', borderColor: paymentMethod === 'UPI' ? 'var(--color-primary)' : '' }}
                >
                  <Sparkles size={13} style={{ marginRight: '4px', display: 'inline' }} /> UPI QR (Paytm/GPay)
                </button>
                <button 
                  onClick={() => setPaymentMethod('Credit Card')}
                  className={`btn btn-secondary ${paymentMethod === 'Credit Card' ? 'active' : ''}`}
                  style={{ padding: '8px', fontSize: '12px', height: '36px', borderColor: paymentMethod === 'Credit Card' ? 'var(--color-primary)' : '' }}
                >
                  <CreditCard size={13} style={{ marginRight: '4px', display: 'inline' }} /> Credit Card
                </button>
                <button 
                  onClick={() => setPaymentMethod('Debit Card')}
                  className={`btn btn-secondary ${paymentMethod === 'Debit Card' ? 'active' : ''}`}
                  style={{ padding: '8px', fontSize: '12px', height: '36px', borderColor: paymentMethod === 'Debit Card' ? 'var(--color-primary)' : '' }}
                >
                  <CreditCard size={13} style={{ marginRight: '4px', display: 'inline' }} /> Debit Card
                </button>
                <button 
                  onClick={() => setPaymentMethod('Net Banking')}
                  className={`btn btn-secondary ${paymentMethod === 'Net Banking' ? 'active' : ''}`}
                  style={{ padding: '8px', fontSize: '12px', height: '36px', borderColor: paymentMethod === 'Net Banking' ? 'var(--color-primary)' : '' }}
                >
                  <Layers size={13} style={{ marginRight: '4px', display: 'inline' }} /> Net Banking
                </button>
              </div>
              
              {paymentMethod === 'UPI' && (
                <div style={{ color: 'var(--color-success)', fontSize: '11px', marginTop: '8px', padding: '6px 10px', background: 'var(--color-success-glow)', border: '1px solid var(--color-success)', borderRadius: '4px', fontWeight: '500', textAlign: 'center' }}>
                  Scan UPI QR on customer screen (Paytm, GPay, PhonePe, BHIM UPI)
                </div>
              )}
            </div>
          </div>

          {/* Action buttons (Hold, cancel, checkout) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button 
                onClick={holdOrder} 
                className="btn btn-secondary" 
                style={{ fontSize: '12px', padding: '10px' }}
                disabled={cart.length === 0}
              >
                {t('holdOrder')}
              </button>
              <button 
                onClick={clearCart} 
                className="btn btn-secondary" 
                style={{ fontSize: '12px', padding: '10px', color: 'var(--color-danger)' }}
                disabled={cart.length === 0}
              >
                {t('cancelOrder')}
              </button>
            </div>
            
            <button 
              onClick={handleCheckoutSubmit} 
              className="btn btn-primary" 
              style={{ fontSize: '14px', padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              disabled={cart.length === 0}
            >
              <CheckCircle2 size={16} /> {t('checkout')}
            </button>
          </div>

        </div>

      </div>

      {/* NEW CUSTOMER MODAL */}
      {showAddCustomerModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-card" style={{ maxWidth: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Create Loyalty Account</h3>
              <button onClick={() => setShowAddCustomerModal(false)} className="btn btn-ghost" style={{ padding: '4px' }}>
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleAddCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Name</label>
                <input 
                  type="text" 
                  value={newCustName} 
                  onChange={(e) => setNewCustName(e.target.value)} 
                  className="form-input" 
                  placeholder="John Doe" 
                  required 
                />
              </div>
              
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Phone Number</label>
                <input 
                  type="tel" 
                  value={newCustPhone} 
                  onChange={(e) => setNewCustPhone(e.target.value)} 
                  className="form-input" 
                  placeholder="9876543210" 
                  required 
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '4px' }}>Email Address</label>
                <input 
                  type="email" 
                  value={newCustEmail} 
                  onChange={(e) => setNewCustEmail(e.target.value)} 
                  className="form-input" 
                  placeholder="customer@domain.com" 
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }}>
                Register Account & Apply
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
