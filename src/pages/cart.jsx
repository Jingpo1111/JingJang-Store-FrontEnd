import '../styles/header.css';
import '../styles/cart.css';
import '../styles/cart.page.css';

import { render } from '../lib/render';
import { cartTotal, getCart, useCart } from '../lib/cart';
import { goBack } from '../lib/navigation';
import CartItems from '../components/CartItems';
import { PageHeader, PageNav } from '../components/SubPageChrome';

function checkoutNow() {
  if (getCart().length === 0) return alert('Your cart is empty! Please add products before checking out.');
  window.location.href = '/checkout.html';
  return undefined;
}

function CartPage() {
  const cart = useCart();

  return (
    <>
      <PageHeader />
      <div className="cart-page-content">
        <div className="back-to-shop">
          <a href="/index.html" onClick={(e) => { e.preventDefault(); goBack('/index.html'); }}>← Back to Shop</a>
        </div>
        <div id="cart-sidebar" className="cart-sidebar open">
          <div className="cart-header">
            <h2>Your Cart</h2>
          </div>
          <CartItems />
          <div className="cart-footer">
            <h3>Total: $<span id="cart-total">{cartTotal(cart).toFixed(2)}</span></h3>
            <button className="cart-checkout-btn" onClick={checkoutNow}>Checkout</button>
          </div>
        </div>
      </div>
      <PageNav active="cart" />
    </>
  );
}

render(<CartPage />);
