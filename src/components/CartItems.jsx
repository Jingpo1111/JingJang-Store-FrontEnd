import { updateQuantity, useCart } from '../lib/cart';

export default function CartItems() {
  const cart = useCart();

  return (
    <div id="cart-items" className="cart-items">
      {cart.length === 0 && (
        <p style={{ textAlign: 'center', color: '#94a3b8', padding: '40px 0', fontSize: 15, fontWeight: 600 }}>
          Your cart is currently empty.
        </p>
      )}
      {cart.map((item, index) => {
        const qty = parseInt(item.quantity, 10) || 1;
        return (
          <div className="cart-item" key={item.name}>
            <div className="item-info">
              <span className="item-name">{item.name}</span>
              <span className="item-price">${((parseFloat(item.price) || 0) * qty).toFixed(2)}</span>
            </div>
            <div className="qty-controls">
              <button type="button" className="qty-btn qty-minus" onClick={() => updateQuantity(index, -1)} title="Subtract 1" aria-label="Subtract quantity">−</button>
              <span className="qty-num">{qty}</span>
              <button type="button" className="qty-btn qty-plus" onClick={() => updateQuantity(index, 1)} title="Add 1" aria-label="Add quantity">+</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
