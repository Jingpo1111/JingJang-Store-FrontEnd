import { useCallback, useEffect, useRef, useState } from 'react';
import '../styles/header.css';
import '../styles/main.css';
import '../styles/cart.css';
import '../styles/checkout.css';
import '../styles/about.css';
import '../styles/contact.css';
import '../styles/profile.css';
import '../styles/store.css';

import { render } from '../lib/render';
import { consumeGoogleCallback, isLoggedIn } from '../lib/session';
import { addItem, cartTotal, getCart, useCart } from '../lib/cart';
import { useModalTransition, useScrollLock } from '../lib/hooks';
import { useBackClose } from '../lib/backstack';
import { categoryOf, useProducts } from '../lib/products';
import { OrderSummary, PromoBox, ShippingFields, SubmitButton, useCheckout } from '../components/Checkout';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import CartItems from '../components/CartItems';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import ProfileModal from '../components/ProfileModal';
import LogoutModal from '../components/LogoutModal';
import About from '../components/About';
import Contact from '../components/Contact';

const FILTER_KEY = 'jj_cached_filter';
const CATEGORIES = ['Phone-case', 'Earphone', 'Mouse', 'Controller', 'Charger', 'Stand'];

function confirmLogin(message) {
  if (window.confirm(message)) window.location.href = '/login/login.html';
}

function categoriesFrom(products) {
  if (products.length === 0) return CATEGORIES;
  const found = [...new Set(products.map(categoryOf).filter(Boolean))];
  const known = (name) => CATEGORIES.some((c) => c.toLowerCase() === name.toLowerCase());
  return [
    ...CATEGORIES.filter((c) => found.some((f) => f.toLowerCase() === c.toLowerCase())),
    ...found.filter((f) => !known(f)),
  ];
}

function matches(product, filter, query) {
  if (filter !== 'ALL' && categoryOf(product).toLowerCase() !== filter.toLowerCase()) return false;
  if (!query) return true;
  return [product.name, product.type || product.category_name, ...(Array.isArray(product.specs) ? product.specs : [])]
    .some((text) => String(text || '').toLowerCase().includes(query));
}

// Fade between the Store, About and Contact sections.
function usePageTransition(initial) {
  const [page, setPage] = useState(initial);
  const [target, setTarget] = useState(initial); // where we are heading, known before the fade ends
  const targetRef = useRef(initial);
  const [visible, setVisible] = useState(true);
  const timer = useRef(null);

  const go = useCallback((requested) => {
    const next = requested === 'about' || requested === 'contact' ? requested : 'home';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (next === targetRef.current) return; // already there
    targetRef.current = next;
    setTarget(next);
    clearTimeout(timer.current);
    setVisible(false);
    timer.current = setTimeout(() => {
      setPage(next);
      timer.current = setTimeout(() => setVisible(true), 50);
    }, 300);
  }, []);

  return [page, visible, go, target];
}

function Store() {
  const products = useProducts();
  const cart = useCart();
  const checkout = useCheckout();
  const [page, pageVisible, goToPage, targetPage] = usePageTransition('home');

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutShown, checkoutActive] = useModalTransition(checkoutOpen, 250);
  const [preview, setPreview] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileTab, setProfileTab] = useState('orders');
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(() => localStorage.getItem(FILTER_KEY) || 'ALL');

  useScrollLock(cartOpen || checkoutShown || previewOpen);

  const openCart = () => setCartOpen(true);
  const closeCart = useCallback(() => setCartOpen(false), []);
  const closeCheckout = useCallback(() => setCheckoutOpen(false), []);
  const closePreview = useCallback(() => setPreviewOpen(false), []);

  const openCheckout = () => {
    if (getCart().length === 0) return alert('Your cart is empty! Please add products before checking out.');
    setCartOpen(false);
    checkout.prefill();
    setCheckoutOpen(true);
    return undefined;
  };

  const showPage = useCallback((next) => {
    closeCheckout();
    closeCart();
    setPreviewOpen(false);
    setProfileOpen(false);
    goToPage(next);
  }, [closeCart, closeCheckout, goToPage]);

  const closeProfile = () => setProfileOpen(false);

  const selectTab = (next) => {
    closeCheckout();
    if (next === 'cart') {
      if (cartOpen) closeCart();
      else openCart();
      return;
    }
    closeCart();
    if (next === 'profile') setProfileOpen(true);
    else showPage(next);
  };

  // The Back button closes whatever is on top; from About or Contact it returns Home
  useBackClose(targetPage !== 'home', () => goToPage('home'));
  useBackClose(cartOpen, closeCart);
  useBackClose(checkoutOpen, closeCheckout);
  useBackClose(previewOpen, closePreview);
  useBackClose(profileOpen, closeProfile);
  useBackClose(logoutOpen, () => setLogoutOpen(false));

  const activeTab = (cartOpen && 'cart') || (profileOpen && 'profile') || targetPage;

  const pickFilter = (type, button) => {
    setFilter(type);
    localStorage.setItem(FILTER_KEY, type);
    button?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  const openPreview = useCallback((product) => {
    setPreview((p) => ({ product, key: (p?.key || 0) + 1 }));
    setPreviewOpen(true);
  }, []);

  const quickAdd = useCallback((product) => {
    if (!isLoggedIn()) return confirmLogin('You need to login first to add items to cart.\n\nGo to Login page?');
    return openPreview(product);
  }, [openPreview]);

  const addToCart = (item) => {
    if (!isLoggedIn()) {
      confirmLogin('You need to login first to add items to cart.\n\nGo to Login page?');
      return false;
    }
    addItem(item);
    openCart();
    return true;
  };

  // Query parameter routing on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('page')) showPage(params.get('page'));
    if (params.get('openProfile') === 'true') setProfileOpen(true);
    if (params.get('logout') === 'true') setLogoutOpen(true);
  }, [showPage]);

  const query = search.trim().toLowerCase();
  const visible = products.filter((p) => matches(p, filter, query));
  const sectionProps = (name) => ({
    className: page === name && pageVisible ? 'page-active' : '',
    style: { display: page === name ? 'block' : 'none' },
  });

  return (
    <>
      <Header search={search} onSearch={setSearch} onLogo={() => showPage('home')} onLogout={() => setLogoutOpen(true)}
        onProfile={() => selectTab('profile')} />

      <main id="main-container" {...sectionProps('home')}>
        <div className="main-content">
          <div className="product-filter-wrapper">
            <div className="product-filter">
              <button className={`filter-btn ${filter.toUpperCase() === 'ALL' ? 'active' : ''}`}
                onClick={(e) => pickFilter('ALL', e.currentTarget)}>All</button>
              {categoriesFrom(products).map((type) => (
                <button key={type} className={`filter-btn ${filter.toLowerCase() === type.toLowerCase() ? 'active' : ''}`}
                  onClick={(e) => pickFilter(type, e.currentTarget)}>{type}</button>
              ))}
            </div>
          </div>

          <div className="featured-heading-row">
            <span className="heading-accent-bar" />
            <h2 className="featured-title">Featured Products</h2>
          </div>

          <section className="product-grid">
            {products.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px' }}>
                <div style={{ display: 'inline-block', width: 36, height: 36, border: '3px solid #e2e8f0', borderTopColor: '#2ecc71', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                <p style={{ marginTop: 15, fontWeight: 600, color: '#64748b' }}>Loading products from JingJang Store...</p>
              </div>
            )}
            {products.length > 0 && visible.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px', background: '#ffffff', borderRadius: 16, border: '1px dashed #cbd5e1' }}>
                <p style={{ fontSize: 36, marginBottom: 12 }}>🔍</p>
                <p style={{ fontSize: 18, fontWeight: 700, color: '#334155', marginBottom: 6 }}>No products found</p>
                <p style={{ fontSize: 14, color: '#64748b', marginBottom: 16 }}>We couldn't find any products matching your search.</p>
                <button type="button" onClick={() => { setSearch(''); pickFilter('ALL'); }}
                  style={{ padding: '10px 20px', background: '#3b665b', color: '#ffffff', border: 'none', borderRadius: 20, fontWeight: 700, cursor: 'pointer' }}>
                  Show All Products
                </button>
              </div>
            )}
            {visible.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index} onPreview={openPreview} onAdd={quickAdd} />
            ))}
          </section>
        </div>
      </main>

      <div id="about-container" {...sectionProps('about')}><About /></div>
      <div id="contact-container" {...sectionProps('contact')}><Contact /></div>

      <div id="cart-container">
        <div id="cart-overlay" className={`cart-overlay ${cartOpen ? 'active' : ''}`} onClick={closeCart} />
        <div id="cart-sidebar" className={`cart-sidebar ${cartOpen ? 'open' : ''}`}>
          <div className="cart-header">
            <div className="cart-header-title">
              <span className="cart-header-icon">🛍️</span>
              <h2>Your Shopping Cart</h2>
            </div>
            <button type="button" className="close-cart-btn" onClick={closeCart} title="Close Cart">✕</button>
          </div>
          <CartItems />
          <div className="cart-footer">
            <div className="cart-summary-row">
              <span className="cart-subtotal-label">Subtotal</span>
              <span className="cart-total-val">$<span id="cart-total">{cartTotal(cart).toFixed(2)}</span></span>
            </div>
            <button type="button" className="cart-checkout-btn" onClick={openCheckout}>
              <span>Proceed to Checkout</span>
              <span className="checkout-arrow">→</span>
            </button>
          </div>
        </div>
      </div>

      <div id="checkout-container">
        <div id="checkout-modal" className={`checkout-modal-overlay ${checkoutActive ? 'active' : ''}`}
          style={checkoutShown ? { display: 'flex' } : undefined}>
          <div className="checkout-modal-content">
            <div className="checkout-modal-header">
              <div className="checkout-header-title-box">
                <span className="checkout-header-badge">🔒 Secure Checkout</span>
                <h2>Payment &amp; Order</h2>
              </div>
              <button type="button" className="checkout-close-btn" onClick={closeCheckout} title="Close Checkout">✕</button>
            </div>
            <div className="checkout-body">
              <form id="checkout-form" onSubmit={checkout.proceed}>
                <ShippingFields checkout={checkout} />
                <PromoBox checkout={checkout} />
                <OrderSummary checkout={checkout} />
                <SubmitButton checkout={checkout} />
              </form>
            </div>
          </div>
        </div>
      </div>

      <ProfileModal
        open={profileOpen}
        tab={profileTab}
        onTab={setProfileTab}
        onClose={closeProfile}
        onNavigate={(next) => { closeProfile(); showPage(next); }}
      />

      <BottomNav active={activeTab} onSelect={selectTab} />
      <LogoutModal open={logoutOpen} onClose={() => setLogoutOpen(false)} />
      <ProductModal preview={preview} open={previewOpen} onClose={closePreview} onAdd={addToCart} />
    </>
  );
}

consumeGoogleCallback();
render(<Store />);
