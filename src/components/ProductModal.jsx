import { useEffect, useState } from 'react';
import { cdnImage } from '../lib/images';
import { categoryOf, colorCode, colorValue, imagesOf, optionsOf, session } from '../lib/products';

// Option choices are remembered per product until the page reloads.
const selectedVariants = {};

function defaultChoices(product) {
  const choices = { ...selectedVariants[product.id] };
  optionsOf(product).forEach((opt) => {
    const name = opt.name || 'Option';
    if (Array.isArray(opt.values) && opt.values.length > 0 && !choices[name]) choices[name] = opt.values[0];
  });
  selectedVariants[product.id] = choices;
  return choices;
}

function QuickView({ product, onClose, onAdd }) {
  const images = imagesOf(product);
  const colors = Array.isArray(product.colors) ? product.colors : [];
  const specs = Array.isArray(product.specs) ? product.specs : [];

  const [image, setImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [choices, setChoices] = useState(() => defaultChoices(product));
  const [color, setColor] = useState(
    () => session.get('jj_color_' + product.id) || (colors[0] ? colorValue(colors[0]) : '')
  );

  useEffect(() => {
    if (!added) return undefined;
    const timer = setTimeout(onClose, 400);
    return () => clearTimeout(timer);
  }, [added, onClose]);

  const choose = (name, value) => {
    const next = { ...choices, [name]: value };
    selectedVariants[product.id] = next;
    setChoices(next);
  };

  const submit = () => {
    const parts = Object.entries(choices).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
    const optionText = parts.length ? ` (${parts.join(', ')})` : '';
    const colorText = color && colors.some((c) => colorValue(c) === color) ? ` (ពណ៌: ${color})` : '';
    const ok = onAdd({
      name: (product.cartName || product.cart_name || product.name) + optionText + colorText,
      price: product.price,
      productId: product.id,
      quantity: qty,
    });
    if (ok) setAdded(true);
  };

  const step = (dir) => setImage((i) => (i + dir + images.length) % images.length);

  return (
    <>
      <button type="button" className="modal-close-btn" onClick={onClose}>&times;</button>

      <div className="modal-gallery-col">
        <div className="modal-stage-wrap">
          <img src={cdnImage(images[image], 900)} id="modal-stage-img" className="modal-stage-img" alt={product.name} />
          {images.length > 1 && (
            <>
              <button className="modal-nav-arrow prev" onClick={() => step(-1)}>&lsaquo;</button>
              <button className="modal-nav-arrow next" onClick={() => step(1)}>&rsaquo;</button>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className="modal-thumbs-row">
            {images.map((img, i) => (
              <img key={i} src={cdnImage(img, 120)} className={`modal-thumb-img ${i === image ? 'active' : ''}`}
                onClick={() => setImage(i)} alt={`Thumb ${i + 1}`} />
            ))}
          </div>
        )}
      </div>

      <div className="modal-details-col">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <span className="modal-cat-tag">{categoryOf(product) || 'Tech'}</span>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#059669', background: '#ecfdf5', padding: '2px 8px', borderRadius: 12, border: '1px solid #a7f3d0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>🔍 Quick View</span>
        </div>
        <h2 className="modal-prod-title">{product.name}</h2>

        <div className="modal-price-strip">
          <span className="modal-price-val">${Number(product.price).toFixed(2)}</span>
          <span className="preorder-tag">🇨🇳 Pre-Order</span>
        </div>

        {specs.length > 0 && (
          <div className="modal-specs-card">
            <div className="modal-specs-title">Specifications</div>
            <ul className="modal-specs-list">
              {specs.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>
        )}

        <div className="modal-options-block">
          {colors.length > 0 && (
            <div className="modal-option-unit">
              <label>Color Variation:</label>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                {colors.map((c) => {
                  const value = colorValue(c);
                  return (
                    <label key={value} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                      <input type="radio" name={`modal_color_${product.id}`} value={value} checked={color === value}
                        onChange={() => setColor(value)} style={{ marginRight: 4 }} />
                      <span className="color-swatch" title={value}
                        style={{ backgroundColor: colorCode(c), ...(c.border ? { border: '1.5px solid #cbd5e1' } : {}) }} />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {optionsOf(product).map((opt) => {
            const name = opt.name || 'Option';
            const values = Array.isArray(opt.values) ? opt.values : [];
            if (values.length === 0) return null;
            return (
              <div className="modal-option-unit" key={name}>
                <label>{name}: <strong style={{ color: '#0f172a', fontWeight: 800, background: '#e2e8f0', padding: '1px 7px', borderRadius: 4 }}>{choices[name]}</strong></label>
                <div className="option-pills-row">
                  {values.map((value) => (
                    <button key={value} type="button" className={`option-choice-pill ${value === choices[name] ? 'active' : ''}`}
                      onClick={() => choose(name, value)}>
                      {value}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="modal-actions-row">
          <div className="modal-qty-box">
            <button type="button" className="modal-qty-btn" onClick={() => setQty((q) => Math.max(1, q - 1))}>&minus;</button>
            <input type="text" id="modal-qty-input" className="modal-qty-num" value={qty} readOnly />
            <button type="button" className="modal-qty-btn" onClick={() => setQty((q) => Math.min(99, q + 1))}>&#43;</button>
          </div>
          <button type="button" className="modal-add-cart-btn" id="modal-add-to-cart-btn" onClick={submit}>
            {added
              ? <><span>✅</span><span>Added to Cart!</span></>
              : <><span>🛍️</span><span>Add to Cart &bull; ${(parseFloat(product.price) * qty).toFixed(2)}</span></>}
          </button>
        </div>
      </div>
    </>
  );
}

// `preview` is { product, key } and stays set while the overlay fades out.
export default function ProductModal({ preview, open, onClose, onAdd }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div id="product-preview-modal-overlay" className={`product-preview-modal-overlay ${open ? 'active' : ''}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="product-preview-modal-card" id="product-preview-modal-card">
        {preview && <QuickView key={preview.key} product={preview.product} onClose={onClose} onAdd={onAdd} />}
      </div>
    </div>
  );
}
