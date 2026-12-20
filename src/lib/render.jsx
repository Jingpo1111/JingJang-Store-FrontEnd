import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export function render(element) {
  createRoot(document.getElementById('root')).render(<StrictMode>{element}</StrictMode>);
}
