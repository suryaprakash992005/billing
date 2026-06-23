import React, { useState } from 'react';
import { usePOS } from '../../context/POSContext';
import { formatINR, POSDatabase } from '../../services/db';
import { Printer, Download, Share2, X, Check, MessageSquare, Mail } from 'lucide-react';

export const InvoiceModal: React.FC = () => {
  const { lastOrder, invoiceModalOpen, closeInvoiceModal, settings } = usePOS();
  const [shareStatus, setShareStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [shareType, setShareType] = useState<'whatsapp' | 'sms' | 'email'>('whatsapp');
  const [shareDestination, setShareDestination] = useState('');

  if (!invoiceModalOpen || !lastOrder) return null;

  const customerPhone = lastOrder.customerId 
    ? (POSDatabase.getCustomers().find(c => c.id === lastOrder.customerId)?.phone || '')
    : '';

  const handlePrint = () => {
    // Temporarily add a printing class to overlay, trigger print, then clean up
    const overlay = document.querySelector('.modal-overlay');
    const content = document.querySelector('.modal-content');
    if (overlay && content) {
      overlay.classList.add('print-visible');
      content.classList.add('print-content');
      window.print();
      overlay.classList.remove('print-visible');
      content.classList.remove('print-content');
    }
  };

  const handleDownloadPDF = () => {
    // Simulate PDF generation and download
    const element = document.createElement("a");
    const file = new Blob([
      `INVOICE SUMMARY\n`,
      `---------------------------------\n`,
      `Store: ${settings.storeName}\n`,
      `GSTIN: ${settings.gstNumber}\n`,
      `State Code: ${settings.stateCode}\n`,
      `Invoice #: ${lastOrder.orderNumber}\n`,
      `Date: ${new Date(lastOrder.date).toLocaleString()}\n`,
      `---------------------------------\n`,
      lastOrder.items.map(item => `${item.productName} x ${item.quantity} - ${formatINR(item.total)}`).join('\n'),
      `\n---------------------------------\n`,
      `Subtotal: ${formatINR(lastOrder.subtotal)}\n`,
      `CGST: ${formatINR(lastOrder.tax / 2)}\n`,
      `SGST: ${formatINR(lastOrder.tax / 2)}\n`,
      `Discount: -${formatINR(lastOrder.discount)}\n`,
      `Total Paid: ${formatINR(lastOrder.total)}\n`,
      `Payment Method: ${lastOrder.paymentMethod}\n`,
      `---------------------------------\n`,
      `Thank you for shopping with us!`
    ], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `Invoice_${lastOrder.orderNumber}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleShare = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareDestination) return;
    setShareStatus('sending');
    setTimeout(() => {
      setShareStatus('sent');
      setTimeout(() => {
        setShareStatus('idle');
        setShareDestination('');
      }, 2000);
    }, 1500);
  };

  // Render a mock SVG QR Code representing order verification data
  const renderQRCodeSVG = () => {
    const dataStr = `https://apexpos.io/verify/${lastOrder.id}`;
    // Simple mock QR matrix grid representation
    return (
      <svg width="100" height="100" viewBox="0 0 29 29" shapeRendering="crispEdges" style={{ background: '#fff', padding: '6px', borderRadius: '4px' }}>
        <title>{dataStr}</title>
        <path d="M0 0h7v7H0zM22 0h7v7h-7zM0 22h7v7H0z" fill="#000" />
        <path d="M2 2h3v3H2zM24 2h3v3h-3zM2 24h3v3H2z" fill="#fff" />
        <path d="M9 1h1v3H9zM12 0h3v1h-3zM18 1h2v1h-2zM9 5h3v1H9zM14 4h2v2h-2zM19 4h2v3h-2z" fill="#000" />
        <path d="M9 8h1v5H9zM12 9h4v1h-4zM18 8h1v3h-1zM20 10h3v1h-3zM25 9h2v1h-2z" fill="#000" />
        <path d="M1 9h5v1H1zM3 11h2v3H3zM0 15h3v2H0zM6 16h2v2H6zM11 15h4v1h-4zM18 13h2v2h-2z" fill="#000" />
        <path d="M9 19h2v1H9zM12 21h2v3h-2zM15 18h4v1h-4zM22 14h3v2h-3zM27 12h2v4h-2z" fill="#000" />
        <path d="M21 21h3v2h-3zM25 18h2v5h-2zM17 25h4v1h-4zM23 26h5v2h-5z" fill="#000" />
      </svg>
    );
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-card" style={{ maxWidth: '480px', padding: '0', display: 'flex', flexDirection: 'column' }}>
        
        {/* Actions bar (hidden in print) */}
        <div className="hide-on-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--color-border)' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Invoice Created</h3>
          <button onClick={closeInvoiceModal} className="btn btn-ghost" style={{ padding: '6px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Printable Area */}
        <div style={{ flexGrow: 1, padding: '24px', overflowY: 'auto' }}>
          
          <div className="thermal-receipt" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: 'monospace', color: 'var(--color-text-primary)' }}>
            
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '16px', width: '100%' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 800, fontFamily: 'var(--font-display)', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '1px' }}>
                {settings.storeName}
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', whiteSpace: 'pre-line', lineHeight: '1.4' }}>
                {settings.receiptHeader}
              </p>
              <div style={{ margin: '12px 0 6px 0', borderBottom: '1px dashed var(--color-border)' }}></div>
            </div>

            {/* Meta Details */}
            <div style={{ width: '100%', fontSize: '12px', lineHeight: '1.5', color: 'var(--color-text-secondary)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', marginBottom: '12px' }}>
              <div>Invoice: <strong>{lastOrder.orderNumber}</strong></div>
              <div style={{ textAlign: 'right' }}>Date: {new Date(lastOrder.date).toLocaleDateString()}</div>
              <div>GSTIN: <strong>{settings.gstNumber}</strong></div>
              <div style={{ textAlign: 'right' }}>State Code: <strong>{settings.stateCode}</strong></div>
              <div>Cashier: {lastOrder.cashierName}</div>
              {lastOrder.customerName && <div style={{ textAlign: 'right' }}>Cust: {lastOrder.customerName}</div>}
              {customerPhone && <div style={{ gridColumn: 'span 2' }}>Cust Mobile: <strong>{customerPhone}</strong></div>}
            </div>

            <div style={{ width: '100%', borderBottom: '1px dashed var(--color-border)', marginBottom: '12px' }}></div>

            {/* Product items table */}
            <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse', marginBottom: '12px' }}>
              <thead>
                <tr style={{ borderBottom: '1px dashed var(--color-border)', color: 'var(--color-text-secondary)' }}>
                  <th style={{ textAlign: 'left', paddingBottom: '6px' }}>Item Desc</th>
                  <th style={{ textAlign: 'center', paddingBottom: '6px', width: '50px' }}>Qty</th>
                  <th style={{ textAlign: 'right', paddingBottom: '6px', width: '80px' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {lastOrder.items.map((item) => (
                  <tr key={item.id}>
                    <td style={{ paddingTop: '6px', paddingBottom: '6px', verticalAlign: 'top' }}>
                      <div>{item.productName}</div>
                      {item.discount > 0 && <span style={{ fontSize: '10px', color: 'var(--color-danger)' }}>Disc: -{formatINR(item.discount)}</span>}
                    </td>
                    <td style={{ textAlign: 'center', paddingTop: '6px', paddingBottom: '6px', verticalAlign: 'top' }}>
                      {item.quantity}
                    </td>
                    <td style={{ textAlign: 'right', paddingTop: '6px', paddingBottom: '6px', verticalAlign: 'top' }}>
                      {formatINR(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ width: '100%', borderBottom: '1px dashed var(--color-border)', marginBottom: '12px' }}></div>

            {/* Calculations Summary */}
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal:</span>
                <span>{formatINR(lastOrder.subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>CGST Split:</span>
                <span>{formatINR(lastOrder.tax / 2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>SGST Split:</span>
                <span>{formatINR(lastOrder.tax / 2)}</span>
              </div>
              {lastOrder.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-danger)' }}>
                  <span>Discounts Applied:</span>
                  <span>-{formatINR(lastOrder.discount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: 'bold', marginTop: '4px', paddingTop: '4px', borderTop: '1px dashed var(--color-border)' }}>
                <span>Grand Total:</span>
                <span>{formatINR(lastOrder.total)}</span>
              </div>
            </div>

            <div style={{ width: '100%', borderBottom: '1px dashed var(--color-border)', marginBottom: '16px' }}></div>

            {/* Bottom details */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', fontSize: '11px', color: 'var(--color-text-secondary)', width: '100%' }}>
              <p style={{ textTransform: 'uppercase', fontWeight: 600, marginBottom: '6px' }}>Paid via: {lastOrder.paymentMethod}</p>
              {lastOrder.loyaltyPointsEarned > 0 && (
                <p style={{ color: 'var(--color-success)', fontWeight: 'bold', marginBottom: '12px' }}>
                  Loyalty Points Earned: +{lastOrder.loyaltyPointsEarned} pts
                </p>
              )}
              
              <div style={{ margin: '8px 0' }}>
                {renderQRCodeSVG()}
              </div>
              
              <p style={{ fontSize: '10px', marginTop: '6px' }}>Scan code to verify invoice authenticity</p>
              <p style={{ whiteSpace: 'pre-line', fontSize: '10px', marginTop: '12px', lineHeight: '1.4' }}>{settings.receiptFooter}</p>
            </div>

          </div>
        </div>

        {/* Action Controls Panel (hidden in print) */}
        <div className="hide-on-print" style={{ padding: '16px 20px', borderTop: '1px solid var(--color-border)', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', background: 'var(--color-bg-alt)' }}>
          <button onClick={handlePrint} className="btn btn-primary" style={{ fontSize: '12px' }}>
            <Printer size={15} /> Print Bill
          </button>
          <button onClick={handleDownloadPDF} className="btn btn-secondary" style={{ fontSize: '12px' }}>
            <Download size={15} /> Download
          </button>
          <button onClick={closeInvoiceModal} className="btn btn-secondary" style={{ fontSize: '12px' }}>
            New Order
          </button>
        </div>

        {/* WhatsApp/SMS notification simulator */}
        <div className="hide-on-print" style={{ padding: '16px 20px', borderTop: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
            <button 
              type="button"
              onClick={() => { setShareType('whatsapp'); setShareDestination(''); }}
              className={`btn btn-secondary ${shareType === 'whatsapp' ? 'active' : ''}`}
              style={{ flexGrow: 1, padding: '6px', fontSize: '11px', borderColor: shareType === 'whatsapp' ? 'var(--color-success)' : '' }}
            >
              <MessageSquare size={13} style={{ marginRight: '4px', display: 'inline' }} /> WhatsApp
            </button>
            <button 
              type="button"
              onClick={() => { setShareType('sms'); setShareDestination(''); }}
              className={`btn btn-secondary ${shareType === 'sms' ? 'active' : ''}`}
              style={{ flexGrow: 1, padding: '6px', fontSize: '11px', borderColor: shareType === 'sms' ? 'var(--color-primary)' : '' }}
            >
              <Share2 size={13} style={{ marginRight: '4px', display: 'inline' }} /> SMS
            </button>
            <button 
              type="button"
              onClick={() => { setShareType('email'); setShareDestination(''); }}
              className={`btn btn-secondary ${shareType === 'email' ? 'active' : ''}`}
              style={{ flexGrow: 1, padding: '6px', fontSize: '11px', borderColor: shareType === 'email' ? 'var(--color-warning)' : '' }}
            >
              <Mail size={13} style={{ marginRight: '4px', display: 'inline' }} /> Email
            </button>
          </div>
          
          <form onSubmit={handleShare} style={{ display: 'flex', gap: '8px' }}>
            <input 
              type={shareType === 'email' ? 'email' : 'tel'} 
              value={shareDestination}
              onChange={(e) => setShareDestination(e.target.value)}
              placeholder={shareType === 'email' ? 'customer@example.com' : 'Enter mobile number...'}
              className="form-input"
              style={{ height: '36px', fontSize: '12px' }}
              required
            />
            <button 
              type="submit" 
              className={`btn ${shareType === 'whatsapp' ? 'btn-success' : 'btn-primary'}`} 
              style={{ height: '36px', padding: '0 14px', fontSize: '12px' }}
              disabled={shareStatus === 'sending'}
            >
              {shareStatus === 'sending' ? 'Sending...' : shareStatus === 'sent' ? <Check size={14} /> : 'Send'}
            </button>
          </form>

          {shareStatus === 'sent' && (
            <div style={{ color: shareType === 'whatsapp' ? 'var(--color-success)' : 'var(--color-primary)', fontSize: '11px', marginTop: '6px', textAlign: 'center', fontWeight: 'bold' }}>
              Invoice URL shared successfully via {shareType === 'whatsapp' ? 'WhatsApp Notification API' : shareType === 'sms' ? 'SMS Gateway' : 'SMTP Server'}!
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
