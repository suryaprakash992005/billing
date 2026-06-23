import React, { useState, useRef, useEffect } from 'react';
import { usePOS } from '../../context/POSContext';
import { formatINR, POSDatabase } from '../../services/db';
import type { Product } from '../../services/db';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { 
  Camera, Keyboard, Search, ShoppingCart, Plus, Minus, Trash2, 
  Tag, CreditCard, DollarSign, Sparkles, Layers, 
  UserPlus, Clock, LogOut, CheckCircle2, X, Home, User
} from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

export const CashierDashboard: React.FC = () => {
  const { logout } = useAuth();
  const { t } = useLanguage();
  const {
    cart, heldCarts, activeCustomer, activeShift, products, categories, onlineStatus,
    addToCart, removeFromCart, updateQuantity, updateItemDiscount, clearCart,
    holdOrder, recallOrder, applyCoupon, globalDiscountPercent,
    couponCode, startCashierShift, endCashierShift, selectCustomer, addNewCustomer,
    checkout, playScannerBeep, toggleOnline, refreshProducts, settings, refundCompletedOrder
  } = usePOS();

  // Mobile Layout state
  const [isMobileLayout, setIsMobileLayout] = useState(window.innerWidth < 1024);
  const [activeMobileTab, setActiveMobileTab] = useState<'home' | 'scan' | 'cart' | 'orders' | 'profile'>('home');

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

  // Mobile Slide-up Payment sheet state
  const [showMobilePaymentSheet, setShowMobilePaymentSheet] = useState(false);

  // Real Camera Barcode Scanner State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{ code: string; time: number } | null>(null);

  // Visual success feedback state
  const [successScanProduct, setSuccessScanProduct] = useState<Product | null>(null);

  // Product not found dialog & quick-creation form state
  const [showProductNotFoundModal, setShowProductNotFoundModal] = useState(false);
  const [scannedNotFoundBarcode, setScannedNotFoundBarcode] = useState('');
  const [quickProdName, setQuickProdName] = useState('');
  const [quickProdPrice, setQuickProdPrice] = useState('');
  const [quickProdCategory, setQuickProdCategory] = useState(categories[0]?.name || 'Grocery & Staples');
  const [quickProdStock, setQuickProdStock] = useState('50');

  // Payment method choices
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cash' | 'Credit Card' | 'Debit Card' | 'Net Banking'>('Cash');
  const [pointsRedemption, setPointsRedemption] = useState(0);

  // Viewport resize tracking
  useEffect(() => {
    const handleResize = () => {
      setIsMobileLayout(window.innerWidth < 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Stop camera when unmounted
  useEffect(() => {
    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  // Initialize ZXing/HTML5 Barcode Reader
  const startCamera = async () => {
    try {
      setScannerError(null);
      setIsCameraActive(true);
      
      // Delay slightly to allow container <div id="scanner-reader"> to render in the DOM
      setTimeout(async () => {
        try {
          const scannerId = 'scanner-reader';
          const element = document.getElementById(scannerId);
          if (!element) {
            console.error("Scanner target container element not found in DOM");
            setScannerError("Camera container not rendered.");
            setIsCameraActive(false);
            return;
          }

          const scanner = new Html5Qrcode(scannerId, {
            formatsToSupport: [
              Html5QrcodeSupportedFormats.EAN_13,
              Html5QrcodeSupportedFormats.UPC_A,
              Html5QrcodeSupportedFormats.UPC_E,
              Html5QrcodeSupportedFormats.QR_CODE,
              Html5QrcodeSupportedFormats.CODE_128
            ],
            verbose: false
          });
          scannerRef.current = scanner;

          console.log("Camera initialized - requesting permission and opening rear camera");

          await scanner.start(
            { facingMode: 'environment' },
            {
              fps: 15,
              qrbox: (width, height) => {
                const boxWidth = Math.min(width, height) * 0.85;
                const boxHeight = boxWidth * 0.55; // rectangular laser frame
                return { width: boxWidth, height: boxHeight };
              }
            },
            onBarcodeSuccess,
            onBarcodeError
          );

          console.log("Scanning started successfully");
        } catch (err: any) {
          console.error("Failed to start html5-qrcode scanner:", err);
          setScannerError(err.message || "Failed to access camera.");
          setIsCameraActive(false);
        }
      }, 150);

    } catch (err: any) {
      console.error("Camera access failed:", err);
      setIsCameraActive(false);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
      } catch (err) {
        console.error("Error stopping scanner:", err);
      }
      scannerRef.current = null;
    }
    setIsCameraActive(false);
  };

  // Barcode decoded callback
  const onBarcodeSuccess = async (decodedText: string) => {
    const textClean = decodedText.trim();
    if (!textClean || textClean.length < 4) return; // ignore short partial decodes

    const now = Date.now();
    // Ignore duplicates of the same code scanned within 2 seconds
    if (lastScanRef.current && lastScanRef.current.code === textClean && (now - lastScanRef.current.time) < 2000) {
      return;
    }

    lastScanRef.current = { code: textClean, time: now };
    console.log(`Barcode detected: ${textClean}`);

    // Query database for details
    await lookupAndAddProduct(textClean);
  };

  const onBarcodeError = () => {
    // Suppress standard debug errors thrown for each frame scanned without a barcode
  };

  // Query Supabase REST endpoints / Local fallback
  const lookupAndAddProduct = async (barcode: string) => {
    console.log(`Database query started for barcode: ${barcode}`);
    let matchingProduct: Product | null = null;

    if (settings.supabaseConnected && settings.supabaseUrl && settings.supabaseKey) {
      try {
        const response = await fetch(`${settings.supabaseUrl}/rest/v1/products?barcode=eq.${barcode}`, {
          headers: {
            'apikey': settings.supabaseKey,
            'Authorization': `Bearer ${settings.supabaseKey}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          if (data && data.length > 0) {
            matchingProduct = data[0];
            console.log(`Product found in Supabase: ${matchingProduct!.name}`);
          }
        }
      } catch (err) {
        console.error("Supabase REST query failed - falling back to local seed products:", err);
      }
    }

    // Local state fallback
    if (!matchingProduct) {
      const local = products.find(p => p.barcode === barcode);
      if (local) {
        matchingProduct = local;
        console.log(`Product found in local database: ${local.name}`);
      }
    }

    if (matchingProduct) {
      addToCart(matchingProduct);
      playScannerBeep('success');

      // Success animation overlay
      setSuccessScanProduct(matchingProduct);
      setTimeout(() => {
        setSuccessScanProduct(null);
      }, 1500);
    } else {
      playScannerBeep('error');
      console.log(`Product not found for barcode: ${barcode}`);
      
      // Open quick creation dialog
      setScannedNotFoundBarcode(barcode);
      setQuickProdName('');
      setQuickProdPrice('');
      setQuickProdStock('50');
      setShowProductNotFoundModal(true);
    }
  };

  // Quick Product Create submit
  const handleQuickProductCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickProdName || !quickProdPrice) return;

    const newProductPayload = {
      name: quickProdName,
      barcode: scannedNotFoundBarcode,
      sku: `SKU-${quickProdName.toUpperCase().slice(0, 3)}-${scannedNotFoundBarcode.slice(-4)}`,
      sellingPrice: parseFloat(quickProdPrice),
      purchasePrice: parseFloat(quickProdPrice) * 0.7, // Assume 30% margin
      taxRate: 18, // Standard 18% GST default
      discountRate: 0,
      category: quickProdCategory,
      supplierName: 'Quick Add Vendor',
      stock: parseInt(quickProdStock) || 50,
      lowStockThreshold: 5,
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200'
    };

    const saved = POSDatabase.addProduct(newProductPayload);
    
    // Update parent states
    refreshProducts();
    
    // Auto add newly created item to cart
    addToCart(saved);
    playScannerBeep('success');
    
    setShowProductNotFoundModal(false);
  };

  // Manual inputs trigger
  const handleManualBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualBarcode.trim()) return;
    
    lookupAndAddProduct(manualBarcode.trim());
    setManualBarcode('');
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
      setShowMobilePaymentSheet(false);
      // If we checked out on mobile, switch back to catalogue
      if (isMobileLayout) {
        setActiveMobileTab('home');
      }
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
      
      {/* ----------------------------------------------------
          GLOBAL CASHIER BAR: STATUS AND DRAWER TOOLS
          ---------------------------------------------------- */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'var(--color-surface)', borderBottom: '1px solid var(--color-border)', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: onlineStatus === 'online' ? 'var(--color-success)' : 'var(--color-danger)' }}></div>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
              Online Status: <span onClick={toggleOnline} style={{ textDecoration: 'underline', cursor: 'pointer', color: 'var(--color-text-primary)' }}>{onlineStatus.toUpperCase()}</span>
            </span>
          </div>
          
          <div className="hide-on-mobile" style={{ display: 'flex', alignItems: 'center', gap: '6px', borderLeft: '1px solid var(--color-border)', paddingLeft: '12px' }}>
            <Clock size={14} style={{ color: 'var(--color-primary)' }} />
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
              Shift Status: <strong>{activeShift ? `Open` : 'Closed'}</strong>
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {activeShift && (
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input 
                type="number"
                placeholder="End cash..."
                value={closingCashInput}
                onChange={(e) => setClosingCashInput(e.target.value)}
                className="form-input"
                style={{ width: '100px', height: '32px', fontSize: '12px' }}
              />
              <button onClick={handleShiftCloseSubmit} className="btn btn-warning" style={{ height: '32px', padding: '0 10px', fontSize: '12px' }}>
                Close Shift
              </button>
            </div>
          )}
          <button onClick={logout} className="btn btn-ghost" style={{ padding: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px' }}>
            <LogOut size={14} /> <span className="hide-on-mobile">Logout</span>
          </button>
        </div>
      </div>

      {/* CLOCK-IN OVERLAY MODAL */}
      {!activeShift && (
        <div className="modal-overlay" style={{ backdropFilter: 'blur(8px)', zIndex: 1100 }}>
          <div className="modal-content glass-card" style={{ maxWidth: '380px', textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'var(--color-primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
              <Clock size={28} style={{ color: 'var(--color-primary)' }} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>Register Shift Closed</h3>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '13px', marginBottom: '20px' }}>
              Open a cashier shift register and verify the initial starting cash balance in Indian Rupees (₹) to start billing.
            </p>
            <div style={{ textAlign: 'left', marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>Starting Register Cash (₹)</label>
              <input 
                type="number"
                value={startingCashInput}
                onChange={(e) => setStartingCashInput(e.target.value)}
                className="form-input input-touch"
                placeholder="₹2,000"
              />
            </div>
            <button 
              onClick={() => startCashierShift(parseFloat(startingCashInput) || 0)} 
              className="btn btn-primary btn-touch" 
              style={{ width: '100%', padding: '12px' }}
            >
              Open Shift & Start Billing
            </button>
          </div>
        </div>
      )}

      {/* SHIFT CLOSING SUMMARY REPORT MODAL */}
      {showClosingReport && closedShiftDetails && (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal-content glass-card" style={{ maxWidth: '400px' }}>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <CheckCircle2 size={40} style={{ color: 'var(--color-success)', margin: '0 auto 12px auto' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Register Closing Report</h3>
              <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Shift Summary: {closedShiftDetails.cashierName}</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', background: 'var(--color-bg-alt)', padding: '12px', borderRadius: '8px', border: '1px solid var(--color-border)', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Started Time:</span>
                <span>{new Date(closedShiftDetails.startTime).toLocaleTimeString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Ended Time:</span>
                <span>{new Date(closedShiftDetails.endTime).toLocaleTimeString()}</span>
              </div>
              <div style={{ margin: '4px 0', borderBottom: '1px solid var(--color-border)' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Opening Cash:</span>
                <span>{formatINR(closedShiftDetails.startingCash)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Expected Balance:</span>
                <span>{formatINR(closedShiftDetails.endingCash)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Actual Counted:</span>
                <span>{formatINR(closedShiftDetails.actualCash)}</span>
              </div>
              <div style={{ margin: '4px 0', borderBottom: '1px solid var(--color-border)' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                <span>Discrepancy:</span>
                <span style={{ color: closedShiftDetails.difference === 0 ? 'var(--color-success)' : closedShiftDetails.difference > 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                  {closedShiftDetails.difference >= 0 ? `+${formatINR(closedShiftDetails.difference)}` : `-${formatINR(Math.abs(closedShiftDetails.difference))}`}
                </span>
              </div>
            </div>
            <button onClick={() => setShowClosingReport(false)} className="btn btn-primary btn-touch" style={{ width: '100%' }}>
              Acknowledge & Close
            </button>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          DESKTOP SCREEN LAYOUT: THREE PANELS SPLIT GRID
          ---------------------------------------------------- */}
      {!isMobileLayout && (
        <div className="cashier-pos-grid" style={{ padding: '16px' }}>
          
          {/* DESKTOP PANEL 1: CATALOG SEARCH AND QUICK SCAN */}
          <div className="pos-panel glass-card" style={{ padding: '16px' }}>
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
              
              {/* Webcam Scanning Box */}
              <div className="scanner-container">
                {isCameraActive ? (
                  <>
                    <div id="scanner-reader" style={{ width: '100%', height: '100%', border: 'none' }}></div>
                    <div className="scanner-laser"></div>
                  </>
                ) : (
                  <div className="scanner-video-placeholder">
                    <Camera size={26} style={{ color: 'var(--color-text-muted)' }} />
                    {scannerError ? (
                      <p style={{ color: 'var(--color-danger)', fontSize: '11px' }}>{scannerError}</p>
                    ) : (
                      <p>Physical Camera Barcode scan feed is closed</p>
                    )}
                    <button 
                      onClick={startCamera} 
                      className="btn btn-secondary" 
                      style={{ padding: '4px 10px', fontSize: '11px', borderStyle: 'dashed' }}
                    >
                      Start Camera Engine
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Manual input code */}
            <form onSubmit={handleManualBarcodeSubmit} style={{ marginBottom: '12px' }}>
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

              {/* Category Pills */}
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

            {/* Desktop Products catalog scroll list */}
            <div className="pos-panel-scrollable" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {filteredProducts.map((prod) => (
                <div 
                  key={prod.id} 
                  onClick={() => addToCart(prod)}
                  className="glass-card"
                  style={{ 
                    background: 'var(--color-bg-alt)', 
                    padding: '8px', 
                    cursor: 'pointer', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    justifyContent: 'space-between',
                    gap: '4px'
                  }}
                >
                  <div style={{ position: 'relative', width: '100%', height: '70px', borderRadius: '4px', overflow: 'hidden', background: '#27272a' }}>
                    <img src={prod.image} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    {prod.stock <= prod.lowStockThreshold && (
                      <div style={{ position: 'absolute', top: '4px', left: '4px', background: 'var(--color-danger)', color: '#fff', fontSize: '9px', padding: '2px 4px', borderRadius: '2px', fontWeight: 'bold' }}>
                        LOW: {prod.stock}
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: '11px', fontWeight: 600, height: '32px', overflow: 'hidden' }}>{prod.name}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                    <strong style={{ fontSize: '12px', color: 'var(--color-primary)' }}>{formatINR(prod.sellingPrice)}</strong>
                    <span style={{ fontSize: '9px', color: 'var(--color-text-muted)' }}>{prod.sku}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* DESKTOP PANEL 2: SHOPPING CART LIST */}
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
                  <div style={{ width: '40px', height: '40px', borderRadius: '4px', overflow: 'hidden', background: '#27272a', flexShrink: 0 }}>
                    <img src={item.product.image} alt={item.product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  
                  <div style={{ flexGrow: 1, minWidth: '0' }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.product.name}</div>
                    <div style={{ display: 'flex', gap: '8px', fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                      <span>{formatINR(item.product.sellingPrice)}</span>
                      <span>GST: {item.product.taxRate}%</span>
                    </div>
                    {/* Item level discounts */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                      <Tag size={10} style={{ color: 'var(--color-danger)' }} />
                      <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>Disc %:</span>
                      <input 
                        type="number" 
                        min="0"
                        max="100"
                        value={item.itemDiscountPercent || ''}
                        onChange={(e) => updateItemDiscount(item.product.id, parseInt(e.target.value) || 0)}
                        style={{ width: '40px', height: '18px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', color: '#fff', fontSize: '10px', textAlign: 'center', borderRadius: '3px' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="btn btn-secondary" style={{ padding: '4px', height: '24px', width: '24px' }}><Minus size={11} /></button>
                    <span style={{ fontSize: '13px', fontWeight: 'bold', width: '18px', textAlign: 'center' }}>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="btn btn-secondary" style={{ padding: '4px', height: '24px', width: '24px' }}><Plus size={11} /></button>
                  </div>

                  <button onClick={() => removeFromCart(item.product.id)} className="btn btn-ghost" style={{ padding: '4px', color: 'var(--color-text-muted)' }}><Trash2 size={13} /></button>
                </div>
              ))}
              
              {cart.length === 0 && (
                <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--color-text-muted)' }}>
                  <ShoppingCart size={28} style={{ color: 'var(--color-border)', margin: '0 auto 8px auto' }} />
                  <p style={{ fontSize: '13px' }}>{t('emptyCart')}</p>
                </div>
              )}
            </div>

            {/* Held orders footer section */}
            {heldCarts.length > 0 && (
              <div style={{ marginTop: '12px', borderTop: '1px solid var(--color-border)', paddingTop: '12px' }}>
                <h4 style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '6px' }}>{t('heldOrders')}</h4>
                <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
                  {heldCarts.map(hc => (
                    <div 
                      key={hc.id} 
                      onClick={() => recallOrder(hc.id)}
                      style={{ flexShrink: 0, padding: '4px 8px', background: 'var(--color-warning-glow)', border: '1px solid var(--color-warning)', borderRadius: '4px', cursor: 'pointer', fontSize: '11px' }}
                    >
                      {hc.customer ? hc.customer.name : 'Quick Order'} ({hc.items.length} items)
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* DESKTOP PANEL 3: TOTALS AND PAYMENT CHANNELS */}
          <div className="pos-panel glass-card" style={{ padding: '16px', justifyContent: 'space-between' }}>
            <div>
              {/* Customer search details */}
              <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '12px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Customer Details</h4>
                  <button onClick={() => setShowAddCustomerModal(true)} className="btn btn-ghost" style={{ padding: '4px 6px', fontSize: '11px', height: '24px', display: 'flex', alignItems: 'center', gap: '2px', color: 'var(--color-primary)' }}>
                    <UserPlus size={12} /> New Customer
                  </button>
                </div>

                <select 
                  onChange={(e) => selectCustomer(e.target.value || null)}
                  value={activeCustomer?.id || ''}
                  className="form-input"
                  style={{ fontSize: '12px', height: '32px', padding: '0 8px', marginBottom: '8px' }}
                >
                  <option value="">-- Guest Checkout --</option>
                  <option value="cust-1">John Doe (9876543210)</option>
                  <option value="cust-2">Jane Smith (9876543211)</option>
                  <option value="cust-3">Raj Kumar (9876543212)</option>
                </select>

                {activeCustomer && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--color-primary-glow)', padding: '6px 10px', borderRadius: '4px', border: '1px solid var(--color-primary)', fontSize: '12px' }}>
                    <strong>{activeCustomer.name}</strong>
                    <span>{activeCustomer.loyaltyPoints} Points</span>
                  </div>
                )}
              </div>

              {/* Bill Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>{t('subtotal')}</span>
                  <span>{formatINR(calculateCartSubtotal())}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>{t('tax')} (GST)</span>
                  <span>+{formatINR(calculateCartTax())}</span>
                </div>
                {calculateCartDiscounts() > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-danger)' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>{t('discount')}</span>
                    <span>-{formatINR(calculateCartDiscounts())}</span>
                  </div>
                )}

                {/* Coupon applying forms */}
                <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '4px', margin: '4px 0' }}>
                  <input 
                    type="text" 
                    placeholder="Coupon code..." 
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="form-input"
                    style={{ height: '28px', fontSize: '11px' }}
                  />
                  <button type="submit" className="btn btn-secondary" style={{ height: '28px', padding: '0 8px', fontSize: '11px' }}>Apply</button>
                </form>

                {couponCode && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--color-success)' }}>
                    <span>Code active: <strong>{couponCode}</strong></span>
                    <span>-{globalDiscountPercent}%</span>
                  </div>
                )}

                {/* Points redemption */}
                {activeCustomer && activeCustomer.loyaltyPoints >= 10 && (
                  <div style={{ padding: '8px', background: 'var(--color-bg-alt)', border: '1px solid var(--color-border)', borderRadius: '4px', fontSize: '11px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span>Redeem Loyalty Points?</span>
                      <span>10 pts = ₹1.00</span>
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
                        style={{ height: '24px', width: '80px', fontSize: '10px' }}
                      />
                      {pointsRedemption > 0 && <span style={{ color: 'var(--color-danger)', fontWeight: 'bold' }}>-{formatINR(pointsRedemption / 10)} off</span>}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 800, borderTop: '1px solid var(--color-border)', paddingTop: '8px', marginTop: '4px' }}>
                  <span style={{ fontFamily: 'var(--font-display)' }}>{t('total')}</span>
                  <span style={{ color: 'var(--color-primary)' }}>{formatINR(calculateCartTotal())}</span>
                </div>
              </div>

              {/* Payment selection grid */}
              <div style={{ marginBottom: '16px' }}>
                <h4 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '6px' }}>{t('paymentMethod')}</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <button onClick={() => setPaymentMethod('Cash')} className={`btn btn-secondary ${paymentMethod === 'Cash' ? 'active' : ''}`} style={{ padding: '6px', fontSize: '11px', height: '32px' }}>
                    <DollarSign size={12} style={{ display: 'inline', marginRight: '2px' }} /> Cash
                  </button>
                  <button onClick={() => setPaymentMethod('UPI')} className={`btn btn-secondary ${paymentMethod === 'UPI' ? 'active' : ''}`} style={{ padding: '6px', fontSize: '11px', height: '32px' }}>
                    <Sparkles size={12} style={{ display: 'inline', marginRight: '2px' }} /> UPI QR Code
                  </button>
                  <button onClick={() => setPaymentMethod('Credit Card')} className={`btn btn-secondary ${paymentMethod === 'Credit Card' ? 'active' : ''}`} style={{ padding: '6px', fontSize: '11px', height: '32px' }}>
                    <CreditCard size={12} style={{ display: 'inline', marginRight: '2px' }} /> Credit Card
                  </button>
                  <button onClick={() => setPaymentMethod('Debit Card')} className={`btn btn-secondary ${paymentMethod === 'Debit Card' ? 'active' : ''}`} style={{ padding: '6px', fontSize: '11px', height: '32px' }}>
                    <CreditCard size={12} style={{ display: 'inline', marginRight: '2px' }} /> Debit Card
                  </button>
                  <button onClick={() => setPaymentMethod('Net Banking')} className={`btn btn-secondary ${paymentMethod === 'Net Banking' ? 'active' : ''}`} style={{ padding: '6px', fontSize: '11px', height: '32px' }}>
                    <Layers size={12} style={{ display: 'inline', marginRight: '2px' }} /> Net Banking
                  </button>
                </div>
                {paymentMethod === 'UPI' && (
                  <div style={{ fontSize: '10px', color: 'var(--color-success)', background: 'var(--color-success-glow)', border: '1px solid var(--color-success)', borderRadius: '4px', padding: '6px', marginTop: '6px', textAlign: 'center' }}>
                    Customer scans QR dynamically (Paytm/GooglePay/PhonePe)
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button onClick={holdOrder} className="btn btn-secondary" style={{ fontSize: '12px', padding: '10px' }} disabled={cart.length === 0}>{t('holdOrder')}</button>
                <button onClick={clearCart} className="btn btn-secondary" style={{ fontSize: '12px', padding: '10px', color: 'var(--color-danger)' }} disabled={cart.length === 0}>{t('cancelOrder')}</button>
              </div>
              <button onClick={handleCheckoutSubmit} className="btn btn-primary" style={{ padding: '12px', fontSize: '14px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }} disabled={cart.length === 0}>
                <CheckCircle2 size={16} /> {t('checkout')}
              </button>
            </div>
          </div>

        </div>
      )}

      {/* ----------------------------------------------------
          MOBILE SCREEN LAYOUT: SINGLE TABS VIEW + BOTTOM NAV
          ---------------------------------------------------- */}
      {isMobileLayout && (
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', padding: '12px', overflowY: 'auto' }}>
          
          {/* SUCCESS SCAN ANIMATION OVERLAY */}
          {successScanProduct && (
            <div style={{
              position: 'fixed',
              top: '80px',
              left: '5%',
              right: '5%',
              zIndex: 2000,
              background: 'var(--color-success)',
              color: '#ffffff',
              padding: '12px 16px',
              borderRadius: '8px',
              boxShadow: '0 8px 24px rgba(16, 185, 129, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              animation: 'fadeIn 0.2s ease-out'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={18} />
                <span style={{ fontSize: '13px', fontWeight: 'bold' }}>✓ Barcode Detected!</span>
              </div>
              <span style={{ fontSize: '13px', fontWeight: 600 }}>{successScanProduct.name} Added</span>
            </div>
          )}

          {/* TAB 1: HOME - COMPACT CATALOGUE VIEW */}
          {activeMobileTab === 'home' && (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              
              {/* Product Search */}
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  placeholder={t('searchProducts')} 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input input-touch" 
                  style={{ paddingLeft: '40px' }}
                />
                <Search size={18} style={{ position: 'absolute', left: '14px', top: '15px', color: 'var(--color-text-muted)' }} />
              </div>

              {/* Horizontal Category pills */}
              <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '6px', WebkitOverflowScrolling: 'touch' }}>
                <button 
                  onClick={() => setSelectedCategory('All')} 
                  className={`btn btn-secondary ${selectedCategory === 'All' ? 'active' : ''}`}
                  style={{ padding: '8px 16px', fontSize: '12px', height: '36px', flexShrink: 0, borderRadius: '20px' }}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button 
                    key={cat.id} 
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`btn btn-secondary ${selectedCategory === cat.name ? 'active' : ''}`}
                    style={{ padding: '8px 16px', fontSize: '12px', height: '36px', flexShrink: 0, borderRadius: '20px' }}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Blinkit/Swiggy style grid catalog */}
              <div className="mobile-products-scroll-grid">
                {filteredProducts.map((prod) => (
                  <div key={prod.id} className="mobile-product-card">
                    <div className="mobile-product-card-img">
                      <img src={prod.image} alt={prod.name} />
                      {prod.stock <= prod.lowStockThreshold && (
                        <div style={{ position: 'absolute', top: '4px', left: '4px', background: 'var(--color-danger)', color: '#fff', fontSize: '8px', padding: '1px 4px', borderRadius: '2px', fontWeight: 'bold' }}>
                          Stock: {prod.stock}
                        </div>
                      )}
                    </div>
                    <div className="mobile-product-card-title">{prod.name}</div>
                    <div className="mobile-product-card-footer">
                      <strong style={{ fontSize: '13px', color: 'var(--color-primary)' }}>{formatINR(prod.sellingPrice)}</strong>
                      <button 
                        onClick={() => addToCart(prod)} 
                        className="btn btn-primary" 
                        style={{ padding: '4px 10px', fontSize: '11px', height: '28px', borderRadius: '4px' }}
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                ))}
                {filteredProducts.length === 0 && (
                  <div style={{ gridColumn: 'span 2', textAlign: 'center', padding: '32px 0', color: 'var(--color-text-muted)', fontSize: '13px' }}>
                    No products found
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: SCAN - CAMERA BARCODE SCANNER */}
          {activeMobileTab === 'scan' && (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ textAlign: 'center' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Align Barcode in Camera Box</h3>
                <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>Use the rear camera to scan barcodes instantly</p>
              </div>

              {/* Scanner Screen Box */}
              <div style={{ width: '100%', height: '240px', background: '#000', borderRadius: '12px', overflow: 'hidden', position: 'relative', border: '2px solid var(--color-border)' }}>
                {isCameraActive ? (
                  <>
                    <div id="scanner-reader" style={{ width: '100%', height: '100%' }}></div>
                    <div className="scanner-laser"></div>
                  </>
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', color: '#fff', background: 'radial-gradient(circle, #1f1f23 30%, #000 100%)' }}>
                    <Camera size={40} style={{ color: 'var(--color-text-muted)' }} />
                    {scannerError ? (
                      <p style={{ color: 'var(--color-danger)', fontSize: '12px', padding: '0 20px', textAlign: 'center' }}>{scannerError}</p>
                    ) : (
                      <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Physical camera scanning deactivated</p>
                    )}
                    <button onClick={startCamera} className="btn btn-primary btn-touch" style={{ padding: '0 24px' }}>
                      Start Camera Scanner
                    </button>
                  </div>
                )}
              </div>

              {isCameraActive && (
                <button onClick={stopCamera} className="btn btn-danger btn-touch" style={{ width: '100%' }}>
                  Stop Camera Engine
                </button>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '8px 0' }}>
                <div style={{ flexGrow: 1, height: '1px', background: 'var(--color-border)' }}></div>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontWeight: 600 }}>OR ENTER BARCODE</span>
                <div style={{ flexGrow: 1, height: '1px', background: 'var(--color-border)' }}></div>
              </div>

              {/* Manual input form */}
              <form onSubmit={handleManualBarcodeSubmit} style={{ display: 'flex', gap: '8px' }}>
                <div style={{ position: 'relative', flexGrow: 1 }}>
                  <input 
                    type="text" 
                    placeholder="Enter SKU or Barcode..." 
                    value={manualBarcode}
                    onChange={(e) => setManualBarcode(e.target.value)}
                    className="form-input input-touch" 
                    style={{ paddingLeft: '40px' }}
                  />
                  <Keyboard size={18} style={{ position: 'absolute', left: '12px', top: '15px', color: 'var(--color-text-muted)' }} />
                </div>
                <button type="submit" className="btn btn-secondary btn-touch" style={{ padding: '0 20px' }}>
                  Add
                </button>
              </form>

            </div>
          )}

          {/* TAB 3: CART - MOBILE CHECKOUT AND DETAILS */}
          {activeMobileTab === 'cart' && (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingBottom: '160px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '10px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Billing Cart ({cart.length} items)</h3>
                {cart.length > 0 && (
                  <button onClick={clearCart} className="btn btn-ghost" style={{ padding: '4px 8px', color: 'var(--color-danger)' }}>
                    Clear All
                  </button>
                )}
              </div>

              {/* Cart Cards list */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {cart.map((item) => (
                  <div key={item.product.id} style={{ display: 'flex', alignItems: 'center', justifyItems: 'space-between', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '8px', padding: '12px', gap: '10px' }}>
                    <img src={item.product.image} alt={item.product.name} style={{ width: '48px', height: '48px', borderRadius: '4px', objectFit: 'cover', background: '#27272a' }} />
                    <div style={{ flexGrow: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.product.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--color-primary)', fontWeight: 'bold', marginTop: '2px' }}>{formatINR(item.product.sellingPrice)}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                        <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>Disc %:</span>
                        <input 
                          type="number"
                          min="0"
                          max="100"
                          value={item.itemDiscountPercent || ''}
                          onChange={(e) => updateItemDiscount(item.product.id, parseInt(e.target.value) || 0)}
                          style={{ width: '36px', height: '18px', background: 'var(--color-bg-alt)', border: '1px solid var(--color-border)', color: '#fff', fontSize: '10px', textAlign: 'center', borderRadius: '3px' }}
                        />
                      </div>
                    </div>
                    
                    {/* Compact Quantity buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="btn btn-secondary" style={{ padding: '0', width: '28px', height: '28px' }}><Minus size={12} /></button>
                      <strong style={{ fontSize: '14px', minWidth: '16px', textAlign: 'center' }}>{item.quantity}</strong>
                      <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="btn btn-secondary" style={{ padding: '0', width: '28px', height: '28px' }}><Plus size={12} /></button>
                    </div>

                    <button onClick={() => removeFromCart(item.product.id)} className="btn btn-ghost" style={{ padding: '4px', color: 'var(--color-text-muted)' }}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}

                {cart.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--color-text-muted)' }}>
                    <ShoppingCart size={36} style={{ color: 'var(--color-border)', margin: '0 auto 12px auto' }} />
                    <p style={{ fontSize: '14px' }}>{t('emptyCart')}</p>
                  </div>
                )}
              </div>

              {/* Customer and Discounts inputs on mobile */}
              {cart.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '8px', padding: '12px', marginTop: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Customer Registration</span>
                    <button onClick={() => setShowAddCustomerModal(true)} className="btn btn-ghost" style={{ padding: '4px', fontSize: '11px', color: 'var(--color-primary)' }}>+ New User</button>
                  </div>
                  
                  <select 
                    onChange={(e) => selectCustomer(e.target.value || null)}
                    value={activeCustomer?.id || ''}
                    className="form-input"
                    style={{ height: '36px', fontSize: '12px', padding: '0 8px' }}
                  >
                    <option value="">-- Guest Checkout --</option>
                    <option value="cust-1">John Doe (9876543210)</option>
                    <option value="cust-2">Jane Smith (9876543211)</option>
                    <option value="cust-3">Raj Kumar (9876543212)</option>
                  </select>

                  {activeCustomer && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', background: 'var(--color-primary-glow)', padding: '6px 10px', borderRadius: '4px', border: '1px solid var(--color-primary)' }}>
                      <span><strong>{activeCustomer.name}</strong></span>
                      <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>{activeCustomer.loyaltyPoints} Points</span>
                    </div>
                  )}

                  {/* Coupon & Points redemption forms */}
                  <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '6px', margin: '4px 0' }}>
                    <input 
                      type="text" 
                      placeholder="Coupon Code..." 
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      className="form-input"
                      style={{ height: '32px', fontSize: '11px' }}
                    />
                    <button type="submit" className="btn btn-secondary" style={{ height: '32px', padding: '0 12px', fontSize: '11px' }}>Apply</button>
                  </form>
                  {couponCode && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--color-success)' }}>
                      <span>Coupon: <strong>{couponCode}</strong></span>
                      <span>-{globalDiscountPercent}%</span>
                    </div>
                  )}
                </div>
              )}

              {/* MOBILE STICKY TOTALS FOOTER */}
              {cart.length > 0 && (
                <div className="sticky-cart-footer">
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', display: 'block' }}>TOTAL AMOUNT</span>
                    <strong style={{ fontSize: '20px', color: 'var(--color-primary)', fontFamily: 'var(--font-display)' }}>{formatINR(calculateCartTotal())}</strong>
                  </div>
                  <button 
                    onClick={() => setShowMobilePaymentSheet(true)} 
                    className="btn btn-primary btn-touch" 
                    style={{ padding: '0 24px', borderRadius: '24px' }}
                  >
                    Proceed to Payment
                  </button>
                </div>
              )}

            </div>
          )}

          {/* TAB 4: ORDERS - TRANSACTIONS HISTORY */}
          {activeMobileTab === 'orders' && (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>Recent Billings</h3>
              
              {/* Table to Cards Refactoring on Mobile */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {POSDatabase.getOrders().slice(-10).reverse().map(order => (
                  <div key={order.id} className="admin-mobile-card">
                    <div className="admin-mobile-card-header">
                      <span style={{ fontWeight: 'bold', fontSize: '13px' }}>Invoice: {order.orderNumber}</span>
                      <span className={`badge ${order.status === 'completed' ? 'badge-success' : 'badge-danger'}`}>{order.status}</span>
                    </div>
                    
                    <div className="admin-mobile-card-detail">
                      <span>Date/Time:</span>
                      <strong>{new Date(order.date).toLocaleDateString()} {new Date(order.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong>
                    </div>
                    <div className="admin-mobile-card-detail">
                      <span>Payment Method:</span>
                      <strong>{order.paymentMethod}</strong>
                    </div>
                    <div className="admin-mobile-card-detail">
                      <span>Bill Total:</span>
                      <strong style={{ color: 'var(--color-primary)' }}>{formatINR(order.total)}</strong>
                    </div>

                    <div className="admin-mobile-card-actions">
                      {order.status === 'completed' ? (
                        <button 
                          onClick={() => refundCompletedOrder(order.id)} 
                          className="btn btn-secondary btn-touch" 
                          style={{ padding: '0 16px', fontSize: '12px', height: '36px' }}
                        >
                          Refund Invoice
                        </button>
                      ) : (
                        <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Refunded</span>
                      )}
                    </div>
                  </div>
                ))}

                {POSDatabase.getOrders().length === 0 && (
                  <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--color-text-muted)', fontSize: '13px' }}>
                    No bills processed yet
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 5: PROFILE - SETTINGS AND OPERATOR PROFILE */}
          {activeMobileTab === 'profile' && (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="glass-card" style={{ padding: '16px', textAlign: 'center' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'var(--color-bg-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px auto', border: '2px solid var(--color-primary)' }}>
                  <User size={32} style={{ color: 'var(--color-primary)' }} />
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 700 }}>{t('cashier')} Panel</h3>
                <span className="badge badge-primary" style={{ marginTop: '4px' }}>Active Operator</span>
              </div>

              {/* System Drawer configurations on mobile */}
              <div className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: 700, borderBottom: '1px solid var(--color-border)', paddingBottom: '6px' }}>Billing System Variables</h4>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Local Sync Status:</span>
                  <strong style={{ color: 'var(--color-success)' }}>ONLINE</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Active Shift Register:</span>
                  <strong>{activeShift ? 'OPEN' : 'CLOSED'}</strong>
                </div>

                {activeShift && (
                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '10px', marginTop: '4px' }}>
                    <p style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '8px' }}>Log end of day counted cash drawer balance below:</p>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input 
                        type="number"
                        placeholder="Close cash amount..."
                        value={closingCashInput}
                        onChange={(e) => setClosingCashInput(e.target.value)}
                        className="form-input input-touch"
                      />
                      <button onClick={handleShiftCloseSubmit} className="btn btn-warning btn-touch" style={{ padding: '0 16px' }}>
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button onClick={logout} className="btn btn-danger btn-touch" style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                <LogOut size={16} /> Log Out from Terminal
              </button>

            </div>
          )}

        </div>
      )}

      {/* ----------------------------------------------------
          GPAY-STYLE BOTTOM CHECKOUT PAYMENT SHEET (MOBILE)
          ---------------------------------------------------- */}
      {isMobileLayout && showMobilePaymentSheet && (
        <div className="bottom-sheet-overlay" onClick={() => setShowMobilePaymentSheet(false)}>
          <div className="bottom-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="bottom-sheet-handle"></div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Choose Payment Channel</h3>
              <button 
                onClick={() => setShowMobilePaymentSheet(false)} 
                className="btn btn-ghost" 
                style={{ padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Total Indicator */}
            <div style={{ textAlign: 'center', background: 'var(--color-bg-alt)', borderRadius: '8px', padding: '16px', border: '1px solid var(--color-border)', marginBottom: '20px' }}>
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>GRAND TOTAL AMOUNT DUE</span>
              <h2 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--color-primary)', fontFamily: 'var(--font-display)', margin: '4px 0' }}>
                {formatINR(calculateCartTotal())}
              </h2>
              {paymentMethod === 'UPI' && (
                <span className="badge badge-success" style={{ fontSize: '9px' }}>UPI QR CODE DYNAMIC ACTIVE</span>
              )}
            </div>

            {/* Vertical Stack Payment Options (Google Pay style) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
              <button 
                onClick={() => setPaymentMethod('Cash')}
                className={`btn btn-secondary btn-touch ${paymentMethod === 'Cash' ? 'active' : ''}`}
                style={{ justifyContent: 'flex-start', width: '100%', borderColor: paymentMethod === 'Cash' ? 'var(--color-primary)' : '', background: paymentMethod === 'Cash' ? 'var(--color-primary-glow)' : '' }}
              >
                <DollarSign size={18} style={{ color: 'var(--color-primary)', marginRight: '6px' }} /> Cash Payment
              </button>

              <button 
                onClick={() => setPaymentMethod('UPI')}
                className={`btn btn-secondary btn-touch ${paymentMethod === 'UPI' ? 'active' : ''}`}
                style={{ justifyContent: 'flex-start', width: '100%', borderColor: paymentMethod === 'UPI' ? 'var(--color-primary)' : '', background: paymentMethod === 'UPI' ? 'var(--color-primary-glow)' : '' }}
              >
                <Sparkles size={18} style={{ color: 'var(--color-success)', marginRight: '6px' }} /> UPI Scan (PhonePe / Paytm / GPay)
              </button>

              <button 
                onClick={() => setPaymentMethod('Credit Card')}
                className={`btn btn-secondary btn-touch ${paymentMethod === 'Credit Card' ? 'active' : ''}`}
                style={{ justifyContent: 'flex-start', width: '100%', borderColor: paymentMethod === 'Credit Card' ? 'var(--color-primary)' : '', background: paymentMethod === 'Credit Card' ? 'var(--color-primary-glow)' : '' }}
              >
                <CreditCard size={18} style={{ color: 'var(--color-warning)', marginRight: '6px' }} /> Credit Card Payment
              </button>

              <button 
                onClick={() => setPaymentMethod('Debit Card')}
                className={`btn btn-secondary btn-touch ${paymentMethod === 'Debit Card' ? 'active' : ''}`}
                style={{ justifyContent: 'flex-start', width: '100%', borderColor: paymentMethod === 'Debit Card' ? 'var(--color-primary)' : '', background: paymentMethod === 'Debit Card' ? 'var(--color-primary-glow)' : '' }}
              >
                <CreditCard size={18} style={{ color: 'var(--color-warning)', marginRight: '6px' }} /> Debit Card Payment
              </button>

              <button 
                onClick={() => setPaymentMethod('Net Banking')}
                className={`btn btn-secondary btn-touch ${paymentMethod === 'Net Banking' ? 'active' : ''}`}
                style={{ justifyContent: 'flex-start', width: '100%', borderColor: paymentMethod === 'Net Banking' ? 'var(--color-primary)' : '', background: paymentMethod === 'Net Banking' ? 'var(--color-primary-glow)' : '' }}
              >
                <Layers size={18} style={{ color: 'var(--color-primary)', marginRight: '6px' }} /> Net Banking Transfer
              </button>
            </div>

            {/* Complete Payment Button */}
            <button 
              onClick={handleCheckoutSubmit}
              className="btn btn-success btn-touch" 
              style={{ width: '100%', borderRadius: '24px', display: 'flex', gap: '8px', justifyContent: 'center' }}
            >
              <CheckCircle2 size={18} /> Complete & Pay {formatINR(calculateCartTotal())}
            </button>

          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      {isMobileLayout && (
        <div className="bottom-nav">
          <button 
            onClick={() => setActiveMobileTab('home')} 
            className={`bottom-nav-item ${activeMobileTab === 'home' ? 'active' : ''}`}
          >
            <Home size={20} />
            <span>Home</span>
          </button>
          
          <button 
            onClick={() => setActiveMobileTab('scan')} 
            className={`bottom-nav-item ${activeMobileTab === 'scan' ? 'active' : ''}`}
          >
            <Camera size={20} />
            <span>Scan</span>
          </button>

          <button 
            onClick={() => setActiveMobileTab('cart')} 
            className={`bottom-nav-item ${activeMobileTab === 'cart' ? 'active' : ''}`}
            style={{ position: 'relative' }}
          >
            <ShoppingCart size={20} />
            {cart.length > 0 && (
              <span className="bottom-nav-badge">
                {cart.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            )}
            <span>Cart</span>
          </button>

          <button 
            onClick={() => setActiveMobileTab('orders')} 
            className={`bottom-nav-item ${activeMobileTab === 'orders' ? 'active' : ''}`}
          >
            <Clock size={20} />
            <span>Orders</span>
          </button>

          <button 
            onClick={() => setActiveMobileTab('profile')} 
            className={`bottom-nav-item ${activeMobileTab === 'profile' ? 'active' : ''}`}
          >
            <User size={20} />
            <span>Profile</span>
          </button>
        </div>
      )}

      {/* NEW CUSTOMER MODAL */}
      {showAddCustomerModal && (
        <div className="modal-overlay" style={{ zIndex: 1150 }}>
          <div className="modal-content glass-card" style={{ maxWidth: '380px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Create Loyalty Account</h3>
              <button onClick={() => setShowAddCustomerModal(false)} className="btn btn-ghost" style={{ padding: '4px' }}>
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleAddCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Customer Name *</label>
                <input 
                  type="text" 
                  value={newCustName} 
                  onChange={(e) => setNewCustName(e.target.value)} 
                  className="form-input input-touch" 
                  placeholder="Raj Kumar" 
                  required 
                />
              </div>
              
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Mobile Phone Number (India) *</label>
                <input 
                  type="tel" 
                  pattern="[0-9]{10}"
                  value={newCustPhone} 
                  onChange={(e) => setNewCustPhone(e.target.value)} 
                  className="form-input input-touch" 
                  placeholder="9876543210" 
                  required 
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Email Address</label>
                <input 
                  type="email" 
                  value={newCustEmail} 
                  onChange={(e) => setNewCustEmail(e.target.value)} 
                  className="form-input input-touch" 
                  placeholder="raj@example.com" 
                />
              </div>

              <button type="submit" className="btn btn-primary btn-touch" style={{ marginTop: '10px' }}>
                Register Account & Apply
              </button>
            </form>
          </div>
        </div>
      )}

      {/* QUICK PRODUCT NOT FOUND MODAL */}
      {showProductNotFoundModal && (
        <div className="modal-overlay" style={{ zIndex: 1200 }}>
          <div className="modal-content glass-card" style={{ maxWidth: '380px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-danger)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                ⚠️ Barcode Not Found
              </h3>
              <button onClick={() => setShowProductNotFoundModal(false)} className="btn btn-ghost" style={{ padding: '4px' }}>
                <X size={16} />
              </button>
            </div>
            
            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '12px' }}>
              Scanned barcode <strong>{scannedNotFoundBarcode}</strong> does not exist. Add it immediately to local inventory catalog:
            </p>

            <form onSubmit={handleQuickProductCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Product Name *</label>
                <input 
                  type="text" 
                  value={quickProdName} 
                  onChange={(e) => setQuickProdName(e.target.value)} 
                  className="form-input input-touch" 
                  placeholder="e.g. Britannia Biscuit" 
                  required 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Amount (₹) *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={quickProdPrice} 
                    onChange={(e) => setQuickProdPrice(e.target.value)} 
                    className="form-input input-touch" 
                    placeholder="₹10" 
                    required 
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Initial Stock</label>
                  <input 
                    type="number" 
                    value={quickProdStock} 
                    onChange={(e) => setQuickProdStock(e.target.value)} 
                    className="form-input input-touch" 
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Category</label>
                <select 
                  value={quickProdCategory} 
                  onChange={(e) => setQuickProdCategory(e.target.value)} 
                  className="form-input"
                  style={{ height: '36px', fontSize: '12px', padding: '0 8px' }}
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn btn-primary btn-touch" style={{ marginTop: '10px' }}>
                Save details & Add to Cart
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
