// Central configuration for the frontend API URL
const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

export const API_BASE = isLocal ? 'http://localhost:3000' : 'https://api.jingjangstore.com';
export const FALLBACK_IMAGE = '/img/logo.webp';
