import React, { createContext, useContext, useState, useEffect } from 'react';
import { POSDatabase } from '../services/db';
import type { Product, Order, OrderItem, Customer, Shift, StoreSettings } from '../services/db';
import { useAuth } from './AuthContext';

export interface CartItem {
  product: Product;
  quantity: number;
  itemDiscountPercent: number; // e.g. 10 for 10%
}

export interface HeldCart {
  id: string;
  customer?: Customer;
  items: CartItem[];
  date: string;
}

interface POSContextType {
  cart: CartItem[];
  heldCarts: HeldCart[];
  activeCustomer: Customer | null;
  activeShift: Shift | null;
  settings: StoreSettings;
  products: Product[];
  categories: any[];
  onlineStatus: 'online' | 'offline';
  lastOrder: Order | null;
  invoiceModalOpen: boolean;
  
  // Cart Actions
  addToCart: (barcodeOrProduct: string | Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, qty: number) => void;
  updateItemDiscount: (productId: string, discount: number) => void;
  clearCart: () => void;
  holdOrder: () => void;
  recallOrder: (heldId: string) => void;
  applyCoupon: (code: string) => boolean;
  globalDiscountPercent: number;
  setGlobalDiscountPercent: (percent: number) => void;
  couponCode: string;

  // Shift Actions
  startCashierShift: (startingCash: number) => void;
  endCashierShift: (actualCash: number) => Shift | null;

  // Customer Actions
  selectCustomer: (id: string | null) => void;
  addNewCustomer: (name: string, phone: string, email: string) => Customer;

  // General Actions
  refreshProducts: () => void;
  toggleOnline: () => void;
  checkout: (paymentMethod: Order['paymentMethod'], pointsToRedeem?: number) => Order | null;
  setInvoiceModalOpen: (open: boolean) => void;
  closeInvoiceModal: () => void;
  refundCompletedOrder: (orderId: string) => void;
  playScannerBeep: (type: 'success' | 'error') => void;
}

const POSContext = createContext<POSContextType | undefined>(undefined);

export const POSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [heldCarts, setHeldCarts] = useState<HeldCart[]>([]);
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(POSDatabase.getSettings());
  const [products, setProducts] = useState<Product[]>(POSDatabase.getProducts());
  const [categories, setCategories] = useState<any[]>(POSDatabase.getCategories());
  const [onlineStatus, setOnlineStatus] = useState<'online' | 'offline'>('online');
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [globalDiscountPercent, setGlobalDiscountPercent] = useState<number>(0);
  const [couponCode, setCouponCode] = useState<string>('');

  // Fetch shifts & sync status
  useEffect(() => {
    if (user) {
      const active = POSDatabase.getActiveShift(user.id);
      setActiveShift(active);
    } else {
      setActiveShift(null);
      setCart([]);
      setActiveCustomer(null);
    }
  }, [user]);

  // Keep track of products list
  const refreshProducts = () => {
    setProducts(POSDatabase.getProducts());
    setCategories(POSDatabase.getCategories());
    setSettings(POSDatabase.getSettings());
  };

  // Sound generator
  const playScannerBeep = (type: 'success' | 'error') => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      if (type === 'success') {
        osc.frequency.setValueAtTime(1200, audioCtx.currentTime); // high crisp ping
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.15);
      } else {
        osc.frequency.setValueAtTime(220, audioCtx.currentTime); // low buzz
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.4);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.4);
      }
    } catch (e) {
      console.warn("AudioContext failed to trigger sound:", e);
    }
  };

  // Cart actions
  const addToCart = (barcodeOrProduct: string | Product) => {
    let targetProduct: Product | undefined;
    
    if (typeof barcodeOrProduct === 'string') {
      const barcodeClean = barcodeOrProduct.trim();
      targetProduct = products.find(p => p.barcode === barcodeClean || p.sku.toLowerCase() === barcodeClean.toLowerCase());
    } else {
      targetProduct = barcodeOrProduct;
    }

    if (!targetProduct) {
      playScannerBeep('error');
      return;
    }

    // Check inventory stock safety
    if (targetProduct.stock <= 0) {
      playScannerBeep('error');
      alert(`Warning: ${targetProduct.name} is currently out of stock!`);
      // Add anyway but issue prompt
    }

    setCart(prev => {
      const existing = prev.find(item => item.product.id === targetProduct!.id);
      if (existing) {
        playScannerBeep('success');
        return prev.map(item => 
          item.product.id === targetProduct!.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      playScannerBeep('success');
      return [...prev, { product: targetProduct!, quantity: 1, itemDiscountPercent: 0 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev => prev.map(item => 
      item.product.id === productId ? { ...item, quantity: qty } : item
    ));
  };

  const updateItemDiscount = (productId: string, discount: number) => {
    const boundDiscount = Math.max(0, Math.min(100, discount));
    setCart(prev => prev.map(item => 
      item.product.id === productId ? { ...item, itemDiscountPercent: boundDiscount } : item
    ));
  };

  const clearCart = () => {
    setCart([]);
    setActiveCustomer(null);
    setGlobalDiscountPercent(0);
    setCouponCode('');
  };

  // Hold / Recall orders
  const holdOrder = () => {
    if (cart.length === 0) return;
    const newHeld: HeldCart = {
      id: `held-${Date.now()}`,
      items: [...cart],
      customer: activeCustomer || undefined,
      date: new Date().toISOString()
    };
    setHeldCarts(prev => [newHeld, ...prev]);
    
    if (user) {
      POSDatabase.logAction(user.id, user.name, user.role, 'CART_HOLD', `Order put on hold with ${cart.length} items.`);
    }
    
    clearCart();
  };

  const recallOrder = (heldId: string) => {
    const matched = heldCarts.find(h => h.id === heldId);
    if (matched) {
      setCart(matched.items);
      setActiveCustomer(matched.customer || null);
      setHeldCarts(prev => prev.filter(h => h.id !== heldId));
      if (user) {
        POSDatabase.logAction(user.id, user.name, user.role, 'CART_RECALL', `Recalled held order containing ${matched.items.length} items.`);
      }
    }
  };

  // Coupon handling
  const applyCoupon = (code: string): boolean => {
    const cleanCode = code.toUpperCase().trim();
    if (cleanCode === 'APEX10') {
      setGlobalDiscountPercent(10);
      setCouponCode('APEX10');
      return true;
    } else if (cleanCode === 'SUPER20') {
      setGlobalDiscountPercent(20);
      setCouponCode('SUPER20');
      return true;
    } else if (cleanCode === 'FREESHIP') {
      setGlobalDiscountPercent(5);
      setCouponCode('FREESHIP');
      return true;
    }
    return false;
  };

  // Shift actions
  const startCashierShift = (startingCash: number) => {
    if (!user) return;
    const shift = POSDatabase.startShift(user.id, user.name, startingCash);
    setActiveShift(shift);
  };

  const endCashierShift = (actualCash: number): Shift | null => {
    if (!activeShift || !user) return null;
    
    // Calculate expected end cash
    // starting cash + cash payments since shift start
    const orders = POSDatabase.getOrders();
    const shiftStartTime = new Date(activeShift.startTime).getTime();
    
    const cashPayments = orders
      .filter(o => o.cashierId === user.id && o.paymentMethod === 'Cash' && new Date(o.date).getTime() >= shiftStartTime && o.status === 'completed')
      .reduce((sum, o) => sum + o.total, 0);

    const refunds = orders
      .filter(o => o.cashierId === user.id && o.paymentMethod === 'Cash' && new Date(o.date).getTime() >= shiftStartTime && o.status === 'returned')
      .reduce((sum, o) => sum + o.total, 0);

    const expectedEndingCash = activeShift.startingCash + cashPayments - refunds;
    const difference = actualCash - expectedEndingCash;
    
    const closedShift = POSDatabase.endShift(activeShift.id, expectedEndingCash, actualCash, difference);
    setActiveShift(null);
    return closedShift;
  };

  // Customer actions
  const selectCustomer = (id: string | null) => {
    if (!id) {
      setActiveCustomer(null);
      return;
    }
    const list = POSDatabase.getCustomers();
    const matched = list.find(c => c.id === id || c.phone === id);
    if (matched) {
      setActiveCustomer(matched);
    }
  };

  const addNewCustomer = (name: string, phone: string, email: string): Customer => {
    const newCust = POSDatabase.addCustomer({ name, phone, email });
    setActiveCustomer(newCust);
    return newCust;
  };

  // Offline/Online simulation toggle
  const toggleOnline = () => {
    setOnlineStatus(prev => {
      const next = prev === 'online' ? 'offline' : 'online';
      if (user) {
        POSDatabase.logAction(user.id, user.name, user.role, 'NETWORK_TOGGLE', `Manually toggled device network state to ${next.toUpperCase()}`);
      }
      return next;
    });
  };

  // Complete Payment & Save order
  const checkout = (paymentMethod: Order['paymentMethod'], pointsToRedeem = 0): Order | null => {
    if (cart.length === 0 || !user) return null;

    // Calculate totals
    let subtotal = 0;
    let totalTax = 0;
    let totalDiscount = 0;

    const orderItems: OrderItem[] = cart.map((item, index) => {
      const originalItemTotal = item.product.sellingPrice * item.quantity;
      // Discount calculations: item specific + global coupon
      const totalItemDiscountPercent = Math.min(100, item.itemDiscountPercent + globalDiscountPercent);
      const discountVal = originalItemTotal * (totalItemDiscountPercent / 100);
      const sellingAfterDiscount = originalItemTotal - discountVal;
      
      const taxRateFract = item.product.taxRate / 100;
      // In POS, prices usually include tax, let's calculate backward or calculate forward.
      // Let's assume prices are pre-tax and tax is added.
      const taxVal = sellingAfterDiscount * taxRateFract;
      const totalVal = sellingAfterDiscount + taxVal;

      subtotal += originalItemTotal;
      totalDiscount += discountVal;
      totalTax += taxVal;

      return {
        id: `item-${index}-${Date.now()}`,
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        price: item.product.sellingPrice,
        tax: taxVal,
        discount: discountVal,
        total: totalVal
      };
    });

    let finalTotal = subtotal - totalDiscount + totalTax;

    // Loyalty points deduction simulation
    let redeemedValue = 0;
    if (pointsToRedeem > 0 && activeCustomer) {
      // 10 points = $1 discount
      redeemedValue = Math.min(pointsToRedeem / 10, finalTotal);
      finalTotal -= redeemedValue;
    }

    // Loyalty points earned: 1 point per $10 spent
    const loyaltyPointsEarned = Math.floor(finalTotal / 10);

    const pendingOrder: Omit<Order, 'id' | 'orderNumber' | 'date'> = {
      cashierId: user.id,
      cashierName: user.name,
      customerId: activeCustomer?.id,
      customerName: activeCustomer?.name,
      subtotal,
      tax: totalTax,
      discount: totalDiscount + redeemedValue,
      total: finalTotal,
      paymentMethod,
      status: 'completed',
      loyaltyPointsEarned,
      loyaltyPointsRedeemed: pointsToRedeem,
      storeId: user.storeId,
      items: orderItems
    };

    const savedOrder = POSDatabase.saveOrder(pendingOrder);
    setLastOrder(savedOrder);
    setInvoiceModalOpen(true);
    
    // Clear and reload products list to reflect deducted stock
    clearCart();
    refreshProducts();
    
    return savedOrder;
  };

  const closeInvoiceModal = () => {
    setInvoiceModalOpen(false);
    setLastOrder(null);
  };

  const refundCompletedOrder = (orderId: string) => {
    if (user) {
      POSDatabase.refundOrder(orderId, user.id, user.name);
      refreshProducts();
    }
  };

  return (
    <POSContext.Provider value={{
      cart,
      heldCarts,
      activeCustomer,
      activeShift,
      settings,
      products,
      categories,
      onlineStatus,
      lastOrder,
      invoiceModalOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
      updateItemDiscount,
      clearCart,
      holdOrder,
      recallOrder,
      applyCoupon,
      globalDiscountPercent,
      setGlobalDiscountPercent,
      couponCode,
      startCashierShift,
      endCashierShift,
      selectCustomer,
      addNewCustomer,
      refreshProducts,
      toggleOnline,
      checkout,
      setInvoiceModalOpen,
      closeInvoiceModal,
      refundCompletedOrder,
      playScannerBeep
    }}>
      {children}
    </POSContext.Provider>
  );
};

export const usePOS = () => {
  const context = useContext(POSContext);
  if (context === undefined) {
    throw new Error('usePOS must be used within a POSProvider');
  }
  return context;
};
