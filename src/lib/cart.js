import { useSyncExternalStore } from 'react';

const KEY = 'jj_cart';

function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('Could not parse cart from localStorage:', e);
    return [];
  }
}

let items = read();
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

function set(next) {
  items = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch (e) {
    console.warn('Could not save cart to localStorage:', e);
  }
  emit();
}

// Re-read when the page is restored by the browser's back button.
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  items = read();
  emit();
});

export const getCart = () => items;

export function useCart() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getCart);
}

export function addItem({ name, price, productId, quantity = 1 }) {
  const addQty = Math.max(1, parseInt(quantity, 10) || 1);
  const id = productId ? parseInt(productId, 10) : null;
  const existing = items.find((item) => item.name === name);

  if (existing) {
    set(items.map((item) => item === existing
      ? { ...item, quantity: (parseInt(item.quantity, 10) || 0) + addQty, productId: item.productId || id }
      : item));
  } else {
    set([...items, { productId: id, name, price: parseFloat(price) || 0, quantity: addQty }]);
  }
}

export function updateQuantity(index, change) {
  if (!items[index]) return;
  const quantity = (parseInt(items[index].quantity, 10) || 1) + change;
  set(quantity <= 0
    ? items.filter((_, i) => i !== index)
    : items.map((item, i) => (i === index ? { ...item, quantity } : item)));
}

export function clearCart() {
  set([]);
  localStorage.removeItem('cart'); // legacy key
}

export const cartCount = (list) =>
  list.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);

export const cartTotal = (list) =>
  list.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * (parseInt(item.quantity, 10) || 0), 0);
