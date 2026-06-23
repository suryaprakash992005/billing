// Enterprise POS Offline-First DB Service with Supabase Sync Hooks

export const formatINR = (amount: number): string => {
  const formatted = amount.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2
  });
  return `₹${formatted}`;
};

export interface Product {
  id: string;
  name: string;
  barcode: string;
  sku: string;
  sellingPrice: number;
  purchasePrice: number;
  taxRate: number; // e.g. 18 for 18% GST
  discountRate: number; // e.g. 10 for 10%
  category: string;
  supplierName: string;
  stock: number;
  lowStockThreshold: number;
  image: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string; // Lucide icon identifier
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  tax: number;
  discount: number;
  total: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  cashierId: string;
  cashierName: string;
  customerId?: string;
  customerName?: string;
  date: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: 'UPI' | 'Cash' | 'Credit Card' | 'Debit Card' | 'Net Banking';
  status: 'completed' | 'held' | 'returned';
  loyaltyPointsEarned: number;
  loyaltyPointsRedeemed: number;
  storeId: string;
  items: OrderItem[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  loyaltyPoints: number;
  purchaseCount: number;
  totalSpent: number;
}

export interface Shift {
  id: string;
  cashierId: string;
  cashierName: string;
  startTime: string;
  endTime?: string;
  startingCash: number;
  endingCash?: number;
  actualCash?: number;
  difference?: number;
  status: 'open' | 'closed';
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface StoreSettings {
  storeName: string;
  gstNumber: string;
  address: string;
  phone: string;
  email: string;
  receiptHeader: string;
  receiptFooter: string;
  currencySymbol: string;
  stateCode: string;
  offlineMode: boolean;
  supabaseConnected: boolean;
  supabaseUrl?: string;
  supabaseKey?: string;
}

// Initial Data Seeding
const SEED_CATEGORIES: Category[] = [
  { id: 'cat-1', name: 'Dairy & Eggs', slug: 'dairy', icon: 'Egg' },
  { id: 'cat-2', name: 'Bakery & Bread', slug: 'bakery', icon: 'Croissant' },
  { id: 'cat-3', name: 'Grocery & Staples', slug: 'grocery', icon: 'ShoppingBag' },
  { id: 'cat-4', name: 'Beverages', slug: 'beverages', icon: 'CupSoda' },
  { id: 'cat-5', name: 'Snacks & Sweets', slug: 'snacks', icon: 'Cookie' },
  { id: 'cat-6', name: 'Apparel & Retail', slug: 'apparel', icon: 'Shirt' },
];

const SEED_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Premium Organic Milk 1L',
    barcode: '8901234567890',
    sku: 'MILK-ORG-1L',
    sellingPrice: 60.00,
    purchasePrice: 45.00,
    taxRate: 5,
    discountRate: 0,
    category: 'Dairy & Eggs',
    supplierName: 'Pure Dairy Corp',
    stock: 45,
    lowStockThreshold: 10,
    image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=200&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-2',
    name: 'Artisanal Sourdough Bread',
    barcode: '8901234567891',
    sku: 'BREAD-SOUR-01',
    sellingPrice: 80.00,
    purchasePrice: 50.00,
    taxRate: 5,
    discountRate: 5,
    category: 'Bakery & Bread',
    supplierName: 'Rise & Bake Co.',
    stock: 12,
    lowStockThreshold: 5,
    image: 'https://images.unsplash.com/photo-1549931319-a545dcf3bc73?w=200&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-3',
    name: 'Fresh Orange Juice 1L',
    barcode: '8901234567892',
    sku: 'JUICE-ORANGE-1L',
    sellingPrice: 120.00,
    purchasePrice: 80.00,
    taxRate: 12,
    discountRate: 10,
    category: 'Beverages',
    supplierName: 'Citrus Farms Ltd',
    stock: 4, // Trigger warning!
    lowStockThreshold: 5,
    image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=200&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-4',
    name: 'Premium Cotton Polo Shirt',
    barcode: '8901234567893',
    sku: 'APP-POLO-CTN',
    sellingPrice: 899.00,
    purchasePrice: 450.00,
    taxRate: 18,
    discountRate: 15,
    category: 'Apparel & Retail',
    supplierName: 'Elite Apparels',
    stock: 35,
    lowStockThreshold: 8,
    image: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=200&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-5',
    name: 'Double Chocolate Cookies 250g',
    barcode: '8901234567894',
    sku: 'SNACK-CHOC-COOK',
    sellingPrice: 150.00,
    purchasePrice: 90.00,
    taxRate: 18,
    discountRate: 0,
    category: 'Snacks & Sweets',
    supplierName: 'Sweet Tooth Bakers',
    stock: 28,
    lowStockThreshold: 6,
    image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=200&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-6',
    name: 'Organic Basmati Rice 5kg',
    barcode: '8901234567895',
    sku: 'RICE-BASM-5KG',
    sellingPrice: 499.00,
    purchasePrice: 380.00,
    taxRate: 5,
    discountRate: 8,
    category: 'Grocery & Staples',
    supplierName: 'Himalayan Harvest',
    stock: 2, // Trigger low stock!
    lowStockThreshold: 5,
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-7',
    name: 'Gourmet Roasted Cashews 200g',
    barcode: '8901234567896',
    sku: 'NUT-CASHEW-200G',
    sellingPrice: 250.00,
    purchasePrice: 180.00,
    taxRate: 12,
    discountRate: 0,
    category: 'Grocery & Staples',
    supplierName: 'Global Nut Import',
    stock: 50,
    lowStockThreshold: 10,
    image: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=200&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-8',
    name: 'Classic Potato Chips 150g',
    barcode: '8901234567897',
    sku: 'SNACK-POT-CHIPS',
    sellingPrice: 40.00,
    purchasePrice: 20.00,
    taxRate: 18,
    discountRate: 0,
    category: 'Snacks & Sweets',
    supplierName: 'Crispy Snack Foods',
    stock: 85,
    lowStockThreshold: 15,
    image: 'https://images.unsplash.com/photo-1566478989037-eec170784d20?w=200&auto=format&fit=crop&q=60'
  }
];

const SEED_CUSTOMERS: Customer[] = [
  { id: 'cust-1', name: 'John Doe', phone: '9876543210', email: 'john@example.com', loyaltyPoints: 340, purchaseCount: 15, totalSpent: 12800.50 },
  { id: 'cust-2', name: 'Jane Smith', phone: '9876543211', email: 'jane@example.com', loyaltyPoints: 125, purchaseCount: 6, totalSpent: 6200.20 },
  { id: 'cust-3', name: 'Raj Kumar', phone: '9876543212', email: 'raj@example.com', loyaltyPoints: 890, purchaseCount: 34, totalSpent: 42400.00 },
];

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'APEX INDIAN RETAIL MART',
  gstNumber: '29ABCDE1234F1Z5',
  address: 'Plot 42, Outer Ring Road, Whitefield, Bengaluru, Karnataka - 560066',
  phone: '+91 98765 43210',
  email: 'support@apexpos.in',
  receiptHeader: 'APEX INDIAN RETAIL MART\nThank you for shopping with us!',
  receiptFooter: 'Receipt for items purchased.\nNo Return without Invoice.\nGenerated by Apex POS Software.',
  currencySymbol: '₹',
  stateCode: '29 (Karnataka)',
  offlineMode: false,
  supabaseConnected: false,
};

// Local storage helpers
const getJSON = <T>(key: string, defaultValue: T): T => {
  const val = localStorage.getItem(key);
  if (!val) return defaultValue;
  try {
    return JSON.parse(val) as T;
  } catch {
    return defaultValue;
  }
};

const setJSON = <T>(key: string, value: T): void => {
  localStorage.setItem(key, JSON.stringify(value));
};

// Database class
export class POSDatabase {
  static init() {
    if (localStorage.getItem('pos_initialized') !== 'v2') {
      setJSON('pos_categories', SEED_CATEGORIES);
      setJSON('pos_products', SEED_PRODUCTS);
      setJSON('pos_customers', SEED_CUSTOMERS);
      setJSON('pos_settings', DEFAULT_SETTINGS);
      setJSON('pos_orders', []);
      setJSON('pos_shifts', []);
      setJSON('pos_audit_logs', [
        {
          id: 'log-initial',
          userId: 'admin-id',
          userName: 'System Administrator',
          userRole: 'admin',
          action: 'SYSTEM_STARTUP',
          details: 'POS Database Seeded and initialized successfully with Indian Market parameters.',
          timestamp: new Date().toISOString()
        }
      ]);
      localStorage.setItem('pos_initialized', 'v2');
    }
  }

  // Settings
  static getSettings(): StoreSettings {
    this.init();
    return getJSON('pos_settings', DEFAULT_SETTINGS);
  }

  static saveSettings(settings: StoreSettings) {
    setJSON('pos_settings', settings);
    this.logAction('admin-id', 'System Administrator', 'admin', 'SETTINGS_UPDATE', 'Store Settings updated.');
  }

  // Categories
  static getCategories(): Category[] {
    this.init();
    return getJSON('pos_categories', []);
  }

  static saveCategories(categories: Category[]) {
    setJSON('pos_categories', categories);
  }

  static addCategory(category: Omit<Category, 'id'>): Category {
    const categories = this.getCategories();
    const newCategory = { ...category, id: `cat-${Date.now()}` };
    categories.push(newCategory);
    this.saveCategories(categories);
    return newCategory;
  }

  // Products
  static getProducts(): Product[] {
    this.init();
    return getJSON('pos_products', []);
  }

  static saveProducts(products: Product[]) {
    setJSON('pos_products', products);
  }

  static addProduct(product: Omit<Product, 'id'>): Product {
    const products = this.getProducts();
    const newProduct = { ...product, id: `prod-${Date.now()}` };
    products.push(newProduct);
    this.saveProducts(products);
    this.logAction('admin-id', 'System Admin', 'admin', 'PRODUCT_ADD', `Added product: ${newProduct.name} (SKU: ${newProduct.sku})`);
    return newProduct;
  }

  static updateProduct(product: Product) {
    const products = this.getProducts();
    const idx = products.findIndex(p => p.id === product.id);
    if (idx !== -1) {
      products[idx] = product;
      this.saveProducts(products);
      this.logAction('admin-id', 'System Admin', 'admin', 'PRODUCT_UPDATE', `Updated product: ${product.name} (SKU: ${product.sku})`);
    }
  }

  static deleteProduct(id: string) {
    const products = this.getProducts();
    const prod = products.find(p => p.id === id);
    const filtered = products.filter(p => p.id !== id);
    this.saveProducts(filtered);
    if (prod) {
      this.logAction('admin-id', 'System Admin', 'admin', 'PRODUCT_DELETE', `Deleted product: ${prod.name}`);
    }
  }

  static adjustStock(productId: string, quantity: number, type: 'sale' | 'restock' | 'adjustment', notes = '') {
    const products = this.getProducts();
    const idx = products.findIndex(p => p.id === productId);
    if (idx !== -1) {
      const oldStock = products[idx].stock;
      products[idx].stock = Math.max(0, products[idx].stock + quantity);
      this.saveProducts(products);

      // Save Stock Movement Log
      const movements = getJSON<any[]>('pos_stock_movements', []);
      movements.push({
        id: `move-${Date.now()}`,
        productId,
        productName: products[idx].name,
        quantity,
        oldStock,
        newStock: products[idx].stock,
        type,
        timestamp: new Date().toISOString(),
        notes
      });
      setJSON('pos_stock_movements', movements);
    }
  }

  static getStockMovements() {
    return getJSON<any[]>('pos_stock_movements', []);
  }

  // Customers
  static getCustomers(): Customer[] {
    this.init();
    return getJSON('pos_customers', []);
  }

  static addCustomer(customer: Omit<Customer, 'id' | 'loyaltyPoints' | 'purchaseCount' | 'totalSpent'>): Customer {
    const customers = this.getCustomers();
    const newCust = {
      ...customer,
      id: `cust-${Date.now()}`,
      loyaltyPoints: 0,
      purchaseCount: 0,
      totalSpent: 0
    };
    customers.push(newCust);
    setJSON('pos_customers', customers);
    return newCust;
  }

  static updateCustomerLoyalty(customerId: string, amountSpent: number, pointsEarned: number, pointsRedeemed: number) {
    const customers = this.getCustomers();
    const idx = customers.findIndex(c => c.id === customerId);
    if (idx !== -1) {
      customers[idx].purchaseCount += 1;
      customers[idx].totalSpent += amountSpent;
      customers[idx].loyaltyPoints = Math.max(0, customers[idx].loyaltyPoints + pointsEarned - pointsRedeemed);
      setJSON('pos_customers', customers);
    }
  }

  // Orders & Invoicing
  static getOrders(): Order[] {
    this.init();
    return getJSON('pos_orders', []);
  }

  static saveOrder(order: Omit<Order, 'id' | 'orderNumber' | 'date'>): Order {
    const orders = this.getOrders();
    const orderNumber = `INV-${new Date().getFullYear()}${(orders.length + 10001).toString().slice(1)}`;
    const newOrder: Order = {
      ...order,
      id: `ord-${Date.now()}`,
      orderNumber,
      date: new Date().toISOString()
    };
    orders.push(newOrder);
    setJSON('pos_orders', orders);

    // Deduct stock for items
    newOrder.items.forEach(item => {
      this.adjustStock(item.productId, -item.quantity, 'sale', `Sold in Order ${orderNumber}`);
    });

    // Update Customer loyalty
    if (order.customerId) {
      this.updateCustomerLoyalty(order.customerId, order.total, order.loyaltyPointsEarned, order.loyaltyPointsRedeemed);
    }

    // Log Action
    this.logAction(order.cashierId, order.cashierName, 'cashier', 'ORDER_COMPLETE', `Order ${orderNumber} placed for ${formatINR(order.total)}`);

    return newOrder;
  }

  static refundOrder(orderId: string, cashierId: string, cashierName: string) {
    const orders = this.getOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx !== -1 && orders[idx].status !== 'returned') {
      orders[idx].status = 'returned';
      setJSON('pos_orders', orders);

      // Return items back to stock
      orders[idx].items.forEach(item => {
        this.adjustStock(item.productId, item.quantity, 'adjustment', `Returned in Order Refund ${orders[idx].orderNumber}`);
      });

      // Deduct loyalty points
      if (orders[idx].customerId) {
        const customers = this.getCustomers();
        const cIdx = customers.findIndex(c => c.id === orders[idx].customerId);
        if (cIdx !== -1) {
          customers[cIdx].loyaltyPoints = Math.max(0, customers[cIdx].loyaltyPoints - orders[idx].loyaltyPointsEarned);
          setJSON('pos_customers', customers);
        }
      }

      this.logAction(cashierId, cashierName, 'cashier', 'ORDER_REFUND', `Refunded Order ${orders[idx].orderNumber}`);
    }
  }

  // Shifts
  static getShifts(): Shift[] {
    this.init();
    return getJSON('pos_shifts', []);
  }

  static getActiveShift(cashierId: string): Shift | null {
    const shifts = this.getShifts();
    const active = shifts.find(s => s.cashierId === cashierId && s.status === 'open');
    return active || null;
  }

  static startShift(cashierId: string, cashierName: string, startingCash: number): Shift {
    const shifts = this.getShifts();
    const newShift: Shift = {
      id: `shift-${Date.now()}`,
      cashierId,
      cashierName,
      startTime: new Date().toISOString(),
      startingCash,
      status: 'open'
    };
    shifts.push(newShift);
    setJSON('pos_shifts', shifts);
    this.logAction(cashierId, cashierName, 'cashier', 'SHIFT_START', `Shift started with starting cash of ${formatINR(startingCash)}`);
    return newShift;
  }

  static endShift(shiftId: string, endingCash: number, actualCash: number, difference: number): Shift | null {
    const shifts = this.getShifts();
    const idx = shifts.findIndex(s => s.id === shiftId);
    if (idx !== -1) {
      shifts[idx].endTime = new Date().toISOString();
      shifts[idx].endingCash = endingCash;
      shifts[idx].actualCash = actualCash;
      shifts[idx].difference = difference;
      shifts[idx].status = 'closed';
      setJSON('pos_shifts', shifts);
      this.logAction(shifts[idx].cashierId, shifts[idx].cashierName, 'cashier', 'SHIFT_END', `Shift closed. Actual: ${formatINR(actualCash)}, Expected: ${formatINR(endingCash)}. Diff: ${formatINR(difference)}`);
      return shifts[idx];
    }
    return null;
  }

  // Audit Logs
  static getAuditLogs(): AuditLog[] {
    this.init();
    return getJSON('pos_audit_logs', []);
  }

  static logAction(userId: string, userName: string, userRole: string, action: string, details: string) {
    const logs = this.getAuditLogs();
    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      userId,
      userName,
      userRole,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    logs.unshift(newLog);
    // Keep last 500 audit logs
    if (logs.length > 500) logs.pop();
    setJSON('pos_audit_logs', logs);
  }
}
