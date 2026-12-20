import { memo, useState } from 'react';
import { cdnImage, cdnSrcSet } from '../lib/images';
import { categoryOf, colorCode, colorValue, imagesOf, optionsOf, session, showFallbackImage } from '../lib/products';

function ProductCard({ product, priority, onPreview, onAdd }) {
  const images = imagesOf(product);
  const colors = Array.isArray(product.colors) ? product.colors : [];
  const specs = Array.isArray(product.specs) ? product.specs : [];
  const options = optionsOf(product);
  const colorName = product.colorName || product.color_name || `color_prod_${product.id}`;

  // Remember the active slide and colour so a refresh doesn't reset them
  const [slide, setSlide] = useState(() => {
    const saved = parseInt(session.get('jj_slide_' + product.id), 10);
    return saved >= 0 && saved < images.length ? saved : 0;
  });
  const [color, setColor] = useState(
    () => session.get('jj_color_' + product.id) || (colors[0] ? colorValue(colors[0]) : '')
  );
  const current = slide < images.length ? slide : 0;
  // Extra photos are only downloaded once the shopper shows interest in this card
  const [engaged, setEngaged] = useState(false);
  const engage = () => setEngaged(true);

  const move = (direction) => (e) => {
    e.stopPropagation();
    engage();
    const next = (current + direction + images.length) % images.length;
    setSlide(next);
    session.set('jj_slide_' + product.id, next);
  };
  const preview = () => onPreview(product);
  const stop = (e) => e.stopPropagation();

  return (
    <div className="product-card" data-product-id={product.id}>
      <div className="image-slider" onClick={preview} onPointerEnter={engage} onTouchStart={engage} style={{ cursor: 'pointer' }} title="Tap to preview large product & details">
        <span className="product-category-badge">{categoryOf(product) || 'Tech'}</span>
        {images.map((img, index) => (engaged || index === current) && (
          <img
            key={index}
            src={cdnImage(img, 400)}
            srcSet={cdnSrcSet(img, [400, 700])}
            sizes="(max-width: 768px) 50vw, 300px"
            alt={`${product.name} - ${['Front', 'Back'][index] || 'Side'}`}
            className={`slide ${index === current ? 'active' : ''}`}
            loading={priority < 4 ? 'eager' : 'lazy'}
            fetchPriority={priority < 2 ? 'high' : 'auto'}
            decoding="async"
            onError={showFallbackImage}
          />
        ))}
        {images.length > 1 && (
          <>
            <button className="slider-btn prev" onClick={move(-1)} aria-label="Previous image">&#10094;</button>
            <button className="slider-btn next" onClick={move(1)} aria-label="Next image">&#10095;</button>
            <div className="slider-dots">
              {images.map((_, i) => <span key={i} className={`slider-dot ${i === current ? 'active' : ''}`} />)}
            </div>
          </>
        )}
        <div className="preview-zoom-hint" />
      </div>

      <div className="product-info">
        <h3 onClick={preview} style={{ cursor: 'pointer' }} title="Tap to preview large product & details">{product.name}</h3>
        {specs.map((spec, i) => <p key={i} className="specs" title={spec}>{spec}</p>)}
        <div className="price-row">
          <span className="price">${Number(product.price).toFixed(2)}</span>
          <span className="preorder-tag">🇨🇳 Pre-Order</span>
        </div>

        {colors.length > 0 && (
          <div className="color-selection" onClick={stop}>
            <div className="color-options">
              {colors.map((c) => {
                const value = colorValue(c);
                const id = `color_${value}_${colorName}`;
                return [
                  <input key={id} type="radio" name={colorName} id={id} value={value} checked={color === value}
                    onChange={() => { setColor(value); session.set('jj_color_' + product.id, value); }} />,
                  <label key={id + '_label'} htmlFor={id} className="color-swatch" title={value}
                    style={{ backgroundColor: colorCode(c), ...(c.border ? { border: '1px solid #cbd5e1' } : {}) }} />,
                ];
              })}
            </div>
          </div>
        )}

        {/* Only option names here; the choices live in the quick view */}
        {options.length > 0 && (
          <div className="product-options-summary" onClick={(e) => { stop(e); preview(); }} title="Click to view full details & select options">
            <span className="opt-summary-label">Options:</span>
            <div className="opt-chips-wrap">
              {options.map((opt, i) => <span key={i} className="opt-name-chip">🏷️ {opt.name}</span>)}
            </div>
          </div>
        )}

        <button className="add-to-cart" onClick={(e) => { stop(e); onAdd(product); }} title="Add to Cart">
          <span className="cart-btn-icon">🛍️</span> Add to Cart
        </button>
      </div>
    </div>
  );
}

export default memo(ProductCard);
