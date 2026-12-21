import { cartCount, cartTotal, updateQuantity, useCart } from '../lib/cart';
import { cdnImage } from '../lib/images';
import { cachedImage } from '../lib/products';

function Thumb({ url, name }) {
  return (
    <div className="item-thumb">
      {url ? <img src={cdnImage(url, 160)} alt={name} loading="lazy" decoding="async" /> : <span aria-hidden="true">🛍️</span>}
    </div>
  );
}

// `products` (when the page has them) makes photos appear as soon as they load;
// otherwise the cached list from an earlier visit is used.
export default function CartItems({ onContinue, products }) {
  const cart = useCart();
  const photoOf = (id) => (products
    ? products.find((p) => String(p.id) === String(id))?.images?.[0]
    : cachedImage(id));

  return (
    <div id="cart-items" className="cart-items">
      {cart.length === 0 && (
        <div className="cart-empty">
          <div className="cart-empty-icon" aria-hidden="true">🛒</div>
          <h3>Your cart is empty</h3>
          <p>Add something you like and it will show up here.</p>
          <button type="button" className="cart-empty-btn" onClick={onContinue}>Start shopping</button>
        </div>
      )}
      {cart.map((item, index) => {
        const qty = parseInt(item.quantity, 10) || 1;
        const price = parseFloat(item.price) || 0;
        return (
          <div className="cart-item" key={item.name}>
            <Thumb url={photoOf(item.productId)} name={item.name} />
            <div className="item-info">
              <span className="item-name">{item.name}</span>
              <span className="item-unit">${price.toFixed(2)} each</span>
              <button type="button" className="item-remove" onClick={() => updateQuantity(index, -qty)}>Remove</button>
            </div>
            <div className="item-side">
              <span className="item-price">${(price * qty).toFixed(2)}</span>
              <div className="qty-controls">
                <button type="button" className="qty-btn qty-minus" onClick={() => updateQuantity(index, -1)} title="Subtract 1" aria-label="Subtract quantity">−</button>
                <span className="qty-num">{qty}</span>
                <button type="button" className="qty-btn qty-plus" onClick={() => updateQuantity(index, 1)} title="Add 1" aria-label="Add quantity">+</button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Total, checkout button and a way back to the shop. Shared by the drawer and the cart page.
export function CartFooter({ onCheckout, onContinue }) {
  const cart = useCart();
  const count = cartCount(cart);

  return (
    <div className={`cart-footer ${cart.length === 0 ? 'is-empty' : ''}`}>
      <div className="cart-summary-row">
        <span className="cart-subtotal-label">Subtotal{count > 0 ? ` · ${count} item${count === 1 ? '' : 's'}` : ''}</span>
        <span className="cart-total-val">$<span id="cart-total">{cartTotal(cart).toFixed(2)}</span></span>
      </div>
      <p className="cart-note">Promo codes can be applied at checkout.</p>
      <button type="button" className="cart-checkout-btn" onClick={onCheckout}>
        <span>Proceed to Checkout</span>
        <span className="checkout-arrow">→</span>
      </button>
      <button type="button" className="cart-continue-btn" onClick={onContinue}>← Continue shopping</button>
    </div>
  );
}
