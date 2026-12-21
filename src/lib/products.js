import { useEffect, useState } from 'react';
import { API_BASE, FALLBACK_IMAGE } from '../config';

const CACHE_KEY = 'jj_cached_products';

function readCache() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('Could not read cached products:', e);
    return [];
  }
}

// First photo of a product, from the cache (the cart only stores the product id)
export function cachedImage(productId) {
  if (!productId) return null;
  const product = readCache().find((p) => String(p.id) === String(productId));
  return product?.images?.[0] || null;
}

// Show cached products instantly, then refresh from the API.
export function useProducts() {
  const [products, setProducts] = useState(readCache);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await (await fetch(`${API_BASE}/products`)).json();
        if (result.status !== 'success' || !Array.isArray(result.data)) {
          console.warn('Could not load products from API:', result);
          return;
        }
        if (cancelled) return;
        const json = JSON.stringify(result.data);
        setProducts((old) => (JSON.stringify(old) === json ? old : result.data));
        try {
          localStorage.setItem(CACHE_KEY, json);
        } catch (e) { /* storage full */ }
      } catch (err) {
        console.error('Error connecting to products API:', err);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return products;
}

export const categoryOf = (p) => (p.category_name || p.type || '').trim();
export const imagesOf = (p) => (p.images && p.images.length > 0 ? p.images : [FALLBACK_IMAGE]);
export const colorValue = (c) => c.value || c.name || 'Default';
export const colorCode = (c) => c.colorCode || c.color || '#2c2c2c';

export function optionsOf(product) {
  if (Array.isArray(product.options) && product.options.length > 0) return product.options;
  const values = product.option_values;
  if (Array.isArray(values) && values.length > 0) {
    if (typeof values[0] === 'object' && values[0].name) return values;
    if (product.option_name) return [{ name: product.option_name, values }];
  }
  return [];
}

export const session = {
  get(key) {
    try { return sessionStorage.getItem(key); } catch (e) { return null; }
  },
  set(key, value) {
    try { sessionStorage.setItem(key, value); } catch (e) { /* private mode */ }
  },
};

export function showFallbackImage(e) {
  const img = e.currentTarget;
  if (img.src.endsWith(FALLBACK_IMAGE)) return;
  img.removeAttribute('srcset');
  img.src = FALLBACK_IMAGE;
}
