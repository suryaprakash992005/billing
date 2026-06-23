import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'en' | 'es' | 'hi';

interface TranslationMap {
  [key: string]: {
    en: string;
    es: string;
    hi: string;
  };
}

const translations: TranslationMap = {
  // Navigation / Sidebar
  dashboard: { en: 'Dashboard', es: 'Tablero', hi: 'डैशबोर्ड' },
  cashier: { en: 'Cashier POS', es: 'Terminal POS', hi: 'कैशियर पीओएस' },
  inventory: { en: 'Inventory', es: 'Inventario', hi: 'इन्वेंटरी' },
  products: { en: 'Products', es: 'Productos', hi: 'उत्पाद' },
  categories: { en: 'Categories', es: 'Categorías', hi: 'श्रेणियाँ' },
  analytics: { en: 'Analytics', es: 'Analítica', hi: 'विश्लेषण' },
  users: { en: 'Staff Management', es: 'Personal', hi: 'कर्मचारी प्रबंधन' },
  settings: { en: 'Settings', es: 'Configuración', hi: 'सेटिंग्स' },
  auditLogs: { en: 'Audit Logs', es: 'Auditoría', hi: 'ऑडिट लॉग' },
  logout: { en: 'Logout', es: 'Cerrar Sesión', hi: 'लॉगआउट' },

  // POS / Cashier
  searchProducts: { en: 'Search products by name, SKU or barcode...', es: 'Buscar productos...', hi: 'उत्पाद खोजें...' },
  barcodePlaceholder: { en: 'Enter barcode manually...', es: 'Código de barra manual...', hi: 'बारकोड मैन्युअल डालें...' },
  cameraScanner: { en: 'Camera Scanner', es: 'Escáner de Cámara', hi: 'कैमरा स्कैनर' },
  cart: { en: 'Shopping Cart', es: 'Carrito de Compras', hi: 'खरीदारी कार्ट' },
  emptyCart: { en: 'Cart is empty. Scan barcodes or select items to start billing.', es: 'El carrito está vacío.', hi: 'कार्ट खाली है। बिलिंग शुरू करने के लिए बारकोड स्कैन करें।' },
  subtotal: { en: 'Subtotal', es: 'Subtotal', hi: 'उप-योग' },
  tax: { en: 'GST Tax', es: 'Impuesto GST', hi: 'जीएसटी टैक्स' },
  discount: { en: 'Discount', es: 'Descuento', hi: 'छूट' },
  total: { en: 'Total Amount', es: 'Monto Total', hi: 'कुल राशि' },
  paymentMethod: { en: 'Payment Method', es: 'Método de Pago', hi: 'भुगतान का तरीका' },
  loyaltyPoints: { en: 'Loyalty Points', es: 'Puntos de Fidelidad', hi: 'लॉयल्टी पॉइंट्स' },
  holdOrder: { en: 'Hold Order', es: 'Retener Pedido', hi: 'ऑर्डर रोकें' },
  cancelOrder: { en: 'Cancel Order', es: 'Cancelar Pedido', hi: 'ऑर्डर रद्द करें' },
  checkout: { en: 'Complete Checkout', es: 'Completar Pago', hi: 'चेकआउट पूरा करें' },
  heldOrders: { en: 'Held Orders', es: 'Pedidos Retenidos', hi: 'रोके गए ऑर्डर' },

  // Admin / Settings
  lowStockAlert: { en: 'Low Stock Warning', es: 'Advertencia de Stock Bajo', hi: 'कम स्टॉक चेतावनी' },
  profit: { en: 'Profit Margin', es: 'Margen de Beneficio', hi: 'लाभ मार्जिन' },
  revenue: { en: 'Total Revenue', es: 'Ingresos Totales', hi: 'कुल राजस्व' },
  productsSold: { en: 'Products Sold', es: 'Productos Vendidos', hi: 'बेचे गए उत्पाद' },
  topSelling: { en: 'Top Selling Products', es: 'Productos Más Vendidos', hi: 'सबसे ज्यादा बिकने वाले उत्पाद' },
  recentActivity: { en: 'Recent Operations Log', es: 'Registro de Actividad', hi: 'हालिया संचालन लॉग' },
  storeDetails: { en: 'Store Profile Details', es: 'Detalles de la Tienda', hi: 'स्टोर प्रोफ़ाइल विवरण' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    const storedLang = localStorage.getItem('pos_language') as Language;
    if (storedLang && ['en', 'es', 'hi'].includes(storedLang)) {
      setLanguageState(storedLang);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('pos_language', lang);
  };

  const t = (key: string): string => {
    if (!translations[key]) return key;
    return translations[key][language] || translations[key]['en'] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
