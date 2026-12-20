// Shipping form, promo code and order summary, shared by the store modal and checkout.html.
import { useCallback, useState } from 'react';
import { cartCount, cartTotal, getCart, useCart } from '../lib/cart';
import { postJson } from '../lib/api';

const round = (n) => Math.round(n * 100) / 100;

function discountFor(promo, subtotal) {
  if (!promo) return 0;
  if (promo.discountType === 'percentage') {
    const discount = (subtotal * promo.discountValue) / 100;
    return round(promo.maxDiscount ? Math.min(discount, promo.maxDiscount) : discount);
  }
  return round(Math.min(promo.discountValue, subtotal));
}

export function useCheckout() {
  const cart = useCart();
  const [fields, setFields] = useState({ name: '', phone: '', address: '', note: '' });
  const [code, setCode] = useState('');
  const [promo, setPromo] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [checking, setChecking] = useState(false);
  const [gps, setGps] = useState('idle');

  const subtotal = cartTotal(cart);
  const discount = discountFor(promo, subtotal);
  const total = Math.max(0, round(subtotal - discount));

  const setField = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  // Auto pre-fill customer name if logged in
  const prefill = useCallback(() => {
    const saved = localStorage.getItem('jj_username');
    if (saved) setFields((f) => (f.name ? f : { ...f, name: saved }));
  }, []);

  const applyPromo = async () => {
    if (!code.trim()) return setFeedback({ type: 'error', text: 'Please enter a coupon code.' });
    if (subtotal <= 0) return setFeedback({ type: 'error', text: 'Your cart is empty.' });

    setChecking(true);
    try {
      const response = await postJson('/promotion/validate', { code: code.trim().toUpperCase(), subtotal });
      const data = await response.json();
      if (response.ok && data.valid) {
        setPromo(data);
        setFeedback({ type: 'success', text: data.message || 'Promo code applied successfully!' });
      } else {
        setFeedback({ type: 'error', text: data.message || 'Invalid promotion code.' });
      }
    } catch (err) {
      console.error('Promo validation error:', err);
      setFeedback({ type: 'error', text: 'Could not validate promo code. Check connection.' });
    } finally {
      setChecking(false);
    }
  };

  const removePromo = () => {
    setPromo(null);
    setCode('');
    setFeedback(null);
  };

  const detectLocation = () => {
    if (!navigator.geolocation) return alert('Your browser does not support Geolocation.');
    setGps('detecting');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const gpsLine = `📍 GPS: https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`;
        setFields((f) => ({ ...f, address: f.address ? `${f.address}\n${gpsLine}` : gpsLine }));
        setGps('found');
      },
      () => {
        alert('Location access denied or unavailable. Please type your address manually.');
        setGps('idle');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Step 1 -> Step 2: hand the order over to the payment page.
  const proceed = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (getCart().length === 0) {
      return alert('Your cart is empty! Please add products before checking out.');
    }
    const required = [
      ['name', 'cus-name', 'Please enter your full name.'],
      ['phone', 'cus-phone', 'Please enter your phone number.'],
      ['address', 'cus-address', 'Please enter your delivery address.'],
    ];
    for (const [key, id, message] of required) {
      if (!fields[key].trim()) {
        alert(message);
        document.getElementById(id)?.focus();
        return undefined;
      }
    }

    const pending = JSON.stringify({
      userid: localStorage.getItem('jj_userId') || 'GUEST',
      name: fields.name.trim(),
      phone: fields.phone.trim(),
      address: fields.address.trim(),
      note: fields.note.trim() || 'None',
      subtotal: subtotal.toFixed(2),
      promo_code: promo ? promo.code : null,
      discount_amount: discount.toFixed(2),
      total: total.toFixed(2),
      items: getCart(),
    });
    sessionStorage.setItem('jj_pending_checkout', pending);
    localStorage.setItem('jj_pending_checkout', pending);
    window.location.href = '/payment.html';
    return undefined;
  };

  return {
    fields, setField, prefill, proceed, gps, detectLocation,
    code, setCode, promo, feedback, checking, applyPromo, removePromo,
    count: cartCount(cart), subtotal, discount, total,
  };
}

export function OrderSummary({ checkout }) {
  const { promo, count, subtotal, discount, total } = checkout;

  return (
    <div className="checkout-total-strip">
      <div className="summary-card-header">
        <span className="summary-card-title">
          <span className="summary-icon">🧾</span>
          <span>Order Summary</span>
        </span>
        <span id="checkout-items-count" className="summary-items-badge">{count} {count === 1 ? 'item' : 'items'}</span>
      </div>

      {promo && (
        <div id="checkout-promo-breakdown" className="checkout-promo-breakdown" style={{ display: 'flex' }}>
          <div className="breakdown-row">
            <span className="breakdown-label">Original Subtotal</span>
            <span className="breakdown-val">$<span id="checkout-subtotal-price">{subtotal.toFixed(2)}</span></span>
          </div>
          <div className="breakdown-row discount-row">
            <span className="breakdown-label">
              <span className="promo-tag-pill" id="checkout-promo-tag">🏷️ <span id="checkout-promo-code-name">{promo.code}</span></span>
              <span id="checkout-promo-label">
                {promo.discountType === 'percentage' ? `Discount (${promo.discountValue}% off):` : 'Discount:'}
              </span>
            </span>
            <span className="breakdown-val discount-val">-$<span id="checkout-discount-amount">{discount.toFixed(2)}</span></span>
          </div>
        </div>
      )}

      <div className="total-row-main">
        <div className="total-title-group">
          <span className="total-label">Total to Pay</span>
          <span className="total-tax-note">All taxes included</span>
        </div>
        <div className="total-price-box">
          <span className="currency-symbol">$</span>
          <span id="checkout-total-price" className="total-amount">{total.toFixed(2)}</span>
        </div>
      </div>

      {promo && (
        <div id="checkout-savings-pill" className="checkout-savings-banner" style={{ display: 'flex' }}>
          <span className="savings-icon">🎉</span>
          <span id="checkout-savings-text">You saved ${discount.toFixed(2)} with code {promo.code}!</span>
        </div>
      )}
    </div>
  );
}

const GPS_LABEL = { idle: <><span>📍</span> Auto GPS</>, detecting: '⏳ Detecting...', found: '✅ Found' };

export function ShippingFields({ checkout, headingSpacing = 5 }) {
  const { fields, setField, gps, detectLocation } = checkout;

  return (
    <>
      <label className="section-subheading" style={{ marginTop: headingSpacing }}>Shipping Details</label>

      <div className="input-field-group">
        <label htmlFor="cus-name">Full Name <span className="required-star">*</span></label>
        <input type="text" id="cus-name" required placeholder="Enter your full name" autoComplete="name"
          value={fields.name} onChange={setField('name')} />
      </div>

      <div className="input-field-group">
        <label htmlFor="cus-phone">Phone Number <span className="required-star">*</span></label>
        <input type="tel" id="cus-phone" required placeholder="e.g. 012 345 678" autoComplete="tel"
          value={fields.phone} onChange={setField('phone')} />
      </div>

      <div className="input-field-group">
        <label htmlFor="cus-address">Delivery Address <span className="required-star">*</span></label>
        <div className="address-input-wrapper">
          <textarea id="cus-address" required placeholder="House number, Street, Sangkat, Khan, City..." rows="2"
            value={fields.address} onChange={setField('address')} />
          <button type="button" id="btn-location" className="location-btn" onClick={detectLocation}
            disabled={gps === 'detecting'} title="Use Current GPS Location">
            {GPS_LABEL[gps]}
          </button>
        </div>
      </div>

      <div className="input-field-group">
        <label htmlFor="cus-note">Delivery Note (Optional)</label>
        <textarea id="cus-note" placeholder="E.g. Please call before delivery or drop with receptionist" rows="2"
          value={fields.note} onChange={setField('note')} />
      </div>
    </>
  );
}

export function PromoBox({ checkout }) {
  const { code, setCode, promo, feedback, checking, applyPromo, removePromo } = checkout;

  return (
    <div className="input-field-group checkout-promo-box">
      <div className="promo-box-header">
        <label htmlFor="promo-code-input" className="promo-box-title">🎟️ Have a Promo Code?</label>
        <span className="promo-box-hint">Optional</span>
      </div>
      {!promo && (
        <div className="promo-input-group" id="promo-input-container">
          <div className="promo-input-wrap">
            <span className="promo-input-icon">🏷️</span>
            <input type="text" id="promo-code-input" placeholder="e.g. WELCOME10 or SAVE5" autoComplete="off"
              style={{ textTransform: 'uppercase' }} value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          <button type="button" id="btn-apply-promo" onClick={applyPromo} disabled={checking}>
            {checking ? 'Checking...' : 'Apply'}
          </button>
        </div>
      )}
      {promo && (
        <div id="promo-applied-badge" className="promo-applied-badge" style={{ display: 'flex' }}>
          <div className="promo-badge-info">
            <span className="badge-icon">🏷️</span>
            <div>
              <strong id="applied-promo-code-display">{promo.code}</strong>
              <span id="applied-promo-desc-display" className="badge-desc">
                {promo.description || (promo.discountType === 'percentage'
                  ? `${promo.discountValue}% discount applied`
                  : `$${Number(promo.discountAmount).toFixed(2)} off applied`)}
              </span>
            </div>
          </div>
          <button type="button" className="btn-remove-promo" onClick={removePromo}>✕ Remove</button>
        </div>
      )}
      {feedback && (
        <div id="promo-feedback-msg" className={`promo-feedback-msg ${feedback.type}`} style={{ display: 'block' }}>
          {feedback.text}
        </div>
      )}
    </div>
  );
}

export function SubmitButton({ checkout }) {
  return (
    <div className="checkout-actions-row">
      <button type="submit" className="checkout-submit-btn" id="checkout-submit-button" onClick={checkout.proceed}>
        <span id="submit-btn-text">Proceed to Payment (ABA KHQR) →</span>
      </button>
    </div>
  );
}
