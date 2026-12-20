import { useEffect, useRef, useState } from 'react';
import '../styles/header.css';
import '../styles/payment.css';

import { render } from '../lib/render';
import { postJson } from '../lib/api';
import { compressedDataUrl } from '../lib/images';
import { clearCart, getCart } from '../lib/cart';
import { buildClientABAKHQR } from '../lib/khqr';
import { goBack } from '../lib/navigation';
import KhqrPoster from '../components/KhqrPoster';
import { PageHeader, PageNav } from '../components/SubPageChrome';

const PENDING_KEY = 'jj_pending_checkout';
const EMPTY_QR = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='270' height='270'></svg>";

// The order handed over by checkout, or one built from the cart if visited directly.
function loadPendingOrder() {
  let order = null;
  try {
    order = JSON.parse(sessionStorage.getItem(PENDING_KEY) || localStorage.getItem(PENDING_KEY));
  } catch (e) {
    console.warn('Could not parse saved checkout:', e);
  }
  if (order && Number(order.total) > 0) return order;

  const cart = getCart();
  if (cart.length === 0) return null;
  const subtotal = cart
    .reduce((sum, item) => sum + (parseFloat(item.price) || 0) * (parseInt(item.quantity, 10) || 1), 0)
    .toFixed(2);
  return {
    userid: localStorage.getItem('jj_userId') || 'GUEST',
    name: localStorage.getItem('jj_username') || 'Valued Customer',
    phone: 'Provided upon delivery',
    address: 'Phnom Penh, Cambodia',
    note: 'None',
    subtotal,
    promo_code: null,
    discount_amount: '0.00',
    total: subtotal,
    items: cart,
  };
}

function download(href, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = href;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function useKhqr(amount) {
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (amount <= 0) return undefined;
    let cancelled = false;
    setLoading(true);
    (async () => {
      let qr;
      try {
        const data = await (await postJson('/api/qr', {
          amount,
          currency: 'USD',
          bill_number: `JJ-${Date.now().toString().slice(-6)}`,
        })).json();
        if (data.error) throw new Error(data.error);
        qr = data.aba.image;
      } catch (err) {
        console.warn('Backend /api/qr unreachable, generating dynamic KHQR with exact price:', err);
        const payload = buildClientABAKHQR(amount, 'USD');
        qr = `https://api.qrserver.com/v1/create-qr-code/?size=480x480&margin=2&ecc=H&data=${encodeURIComponent(payload)}`;
      }
      if (cancelled) return;
      setImage(qr);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [amount]);

  return { image, loading };
}

function SuccessModal({ orderId }) {
  return (
    <div id="order-success-modal" style={{ display: 'flex', position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(8px)', zIndex: 9999, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ background: '#ffffff', borderRadius: 24, padding: '36px 28px', maxWidth: 440, width: '100%', textAlign: 'center', boxShadow: '0 25px 60px rgba(0,0,0,0.25)', animation: 'popIn 0.3s ease' }}>
        <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#dcfce7', color: '#16a34a', fontSize: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>🎉</div>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>Order Placed Successfully!</h2>
        <p style={{ fontSize: 13.5, color: '#64748b', lineHeight: 1.5, marginBottom: 18 }}>
          Thank you for your purchase. We have received your order details and payment screenshot.
        </p>
        <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: 12, padding: 12, marginBottom: 20 }}>
          <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Order Reference ID</div>
          <div id="success-order-id" style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', fontFamily: "'JetBrains Mono', monospace", marginTop: 4 }}>{orderId}</div>
        </div>
        <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 24 }}>Our store team will verify your receipt and dispatch your package promptly.</p>
        <button type="button" className="btn-confirm-order" onClick={() => { window.location.href = '/index.html'; }}>
          Done &amp; Continue Shopping
        </button>
      </div>
    </div>
  );
}

function PaymentPage() {
  const [order] = useState(loadPendingOrder);
  const [receipt, setReceipt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [exporting, setExporting] = useState(false);
  const posterRef = useRef(null);
  const fileRef = useRef(null);
  const redirected = useRef(false);
  const latestPick = useRef(0);

  const total = parseFloat(order?.total) || 0;
  const qr = useKhqr(total);

  useEffect(() => {
    if (order || redirected.current) return;
    redirected.current = true;
    alert('No pending order or items in cart. Returning to shop.');
    window.location.href = '/index.html';
  }, [order]);

  useEffect(() => {
    if (orderId) document.body.style.overflow = 'hidden';
  }, [orderId]);

  const pickReceipt = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('Receipt image exceeds 5MB limit. Please upload a smaller file.');
      e.target.value = '';
      return;
    }
    const pick = ++latestPick.current;
    compressedDataUrl(file).then((url) => {
      if (pick === latestPick.current) setReceipt(url);
    });
  };

  const removeReceipt = (e) => {
    e.stopPropagation();
    latestPick.current += 1;
    fileRef.current.value = '';
    setReceipt('');
  };

  const downloadPoster = async () => {
    setExporting(true);
    try {
      await document.fonts?.ready;
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(posterRef.current, {
        scale: 3, useCORS: true, allowTaint: true, backgroundColor: null, logging: false,
      });
      download(canvas.toDataURL('image/png'), 'JingJangStore-ABA-Standee.png');
    } catch (err) {
      console.warn('html2canvas standee download issue:', err);
      if (qr.image) download(qr.image, 'JingJangStore-ABA-KHQR.png');
      else alert('QR code image is not loaded yet. Please wait a moment.');
    } finally {
      setExporting(false);
    }
  };

  const confirmOrder = async () => {
    if (!receipt) {
      alert('Please upload your payment receipt screenshot before confirming your order.');
      document.getElementById('receipt-upload-box').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSubmitting(true);
    try {
      const response = await postJson('/order', {
        userid: order.userid || localStorage.getItem('jj_userId') || 'GUEST',
        name: order.name || '',
        Phone: order.phone || '',
        Address: order.address || '',
        Note: order.note || 'None',
        Total: order.total || '0.00',
        subtotal: order.subtotal || order.total || '0.00',
        promo_code: order.promo_code || null,
        discount_amount: order.discount_amount || '0.00',
        bank_method: 'ABA Bank',
        Items: JSON.stringify(order.items || []),
        Receipt: receipt,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Failed to submit order');

      clearCart();
      sessionStorage.removeItem(PENDING_KEY);
      localStorage.removeItem(PENDING_KEY);
      setOrderId(result.orderId || 'JJ-' + Math.floor(100000 + Math.random() * 900000));
    } catch (err) {
      console.error('Order error:', err);
      alert('Could not submit order: ' + err.message + '. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!order) return null;

  return (
    <>
      <PageHeader />

      <main className="payment-page-container">
        <div className="payment-step-bar">
          <div className="step-item completed">
            <span className="step-circle">✓</span>
            <span>1. Shipping Details</span>
          </div>
          <div className="step-line" />
          <div className="step-item active">
            <span className="step-circle">2</span>
            <span>2. KHQR Payment</span>
          </div>
        </div>

        <div className="payment-top-row">
          <a href="/checkout.html" className="back-to-checkout-btn" onClick={(e) => { e.preventDefault(); goBack('/checkout.html'); }}>
            <span>← Edit Shipping Information</span>
          </a>
          <div className="secure-badge">
            <span>🔒 Secure KHQR Payment • Official Beneficiary</span>
          </div>
        </div>

        <div className="payment-grid">
          <section className="standee-wrapper">
            <div id="poster-aba-wrapper" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
              <KhqrPoster ref={posterRef} amount={total} qrImage={qr.image || EMPTY_QR} loading={qr.loading} />
              <div className="download-actions-group">
                <button type="button" className="btn-download-standee primary" id="btn-dl-standee-aba" onClick={downloadPoster}>
                  <span>{exporting ? '⏳ Generating Exact Standee PNG...' : '⬇️ Download ABA Standee (PNG)'}</span>
                </button>
              </div>
            </div>
          </section>

          <section className="payment-details-panel">
            <div className="panel-card" id="receipt-upload-box">
              <div className="panel-title">
                <h3><span>📸 Upload Payment Screenshot</span></h3>
                <span style={{ fontSize: 11, color: '#ef4444', fontWeight: 700 }}>* Required</span>
              </div>

              <div className="payment-total-highlight" style={{ marginBottom: 16 }}>
                <div className="total-left-label">Total to Pay:</div>
                <div className="total-right-price" id="pay-summary-total">${total.toFixed(2)}</div>
              </div>
              <p style={{ fontSize: 12, color: '#64748b', marginBottom: 12, lineHeight: 1.4 }}>
                After scanning the KHQR code and completing transfer on your mobile banking app, upload the transaction receipt screenshot below:
              </p>

              <input ref={fileRef} type="file" id="receipt-upload" accept="image/*" onChange={pickReceipt} style={{ display: 'none' }} />

              <div className="receipt-dropzone" onClick={() => fileRef.current.click()}>
                {receipt ? (
                  <div className="receipt-preview-wrap" id="receipt-preview-wrap" style={{ display: 'flex' }}>
                    <img id="receipt-preview" className="receipt-preview-img" alt="Payment Receipt Preview" src={receipt} />
                    <button type="button" className="receipt-remove-btn" onClick={removeReceipt}>✕ Change Receipt</button>
                  </div>
                ) : (
                  <div className="receipt-placeholder" id="receipt-placeholder">
                    <div className="receipt-icon-circle">📷</div>
                    <div className="receipt-main-text">Tap or drop transaction screenshot here</div>
                    <div className="receipt-sub-text">PNG, JPG, WebP accepted (Max 5MB)</div>
                  </div>
                )}
              </div>

              <button type="button" className="btn-confirm-order" id="btn-confirm-order" onClick={confirmOrder} disabled={submitting}>
                {submitting && (
                  <span id="confirm-btn-spinner" className="standee-spinner" style={{ width: 20, height: 20, borderWidth: 2.5, borderTopColor: '#fff', display: 'inline-block' }} />
                )}
                <span id="confirm-btn-text">{submitting ? 'Submitting Order...' : 'Confirm Order & Submit Receipt'}</span>
              </button>
            </div>
          </section>
        </div>
      </main>

      {orderId && <SuccessModal orderId={orderId} />}
      <PageNav />
    </>
  );
}

render(<PaymentPage />);
