import { API_BASE } from '../config';

const SESSION_KEYS = [
  'jj_userId', 'jj_username', 'jj_loggedIn', 'jj_email',
  'jj_regDate', 'jj_avatar', 'jj_role', 'jj_authType',
];

export function getSession() {
  const username = localStorage.getItem('jj_username');
  const userId = localStorage.getItem('jj_userId');
  return {
    loggedIn: localStorage.getItem('jj_loggedIn') === 'true',
    username,
    userId,
    avatar: localStorage.getItem('jj_avatar'),
  };
}

export const isLoggedIn = () => localStorage.getItem('jj_loggedIn') === 'true';

export async function performLogout() {
  try {
    // Notify backend to clear express-session and cookie
    await fetch(API_BASE + '/auth/logout', { credentials: 'include' });
  } catch (e) {
    console.warn('Backend logout error:', e);
  }
  SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
  window.location.href = '/login/login.html';
}

// Detect Google OAuth callback parameters and turn them into a local session.
export function consumeGoogleCallback() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('auth') !== 'google_success') return;

  const session = {
    jj_loggedIn: 'true',
    jj_userId: params.get('userId') || 'CUST-' + params.get('id'),
    jj_username: params.get('name') || 'Google Customer',
    jj_email: params.get('email') || '',
    jj_role: params.get('role') || 'customer',
    jj_authType: 'google',
  };
  if (params.get('avatar')) session.jj_avatar = params.get('avatar');
  if (params.get('regDate')) session.jj_regDate = params.get('regDate');

  Object.entries(session).forEach(([key, value]) => localStorage.setItem(key, value));
  window.history.replaceState({}, document.title, window.location.pathname);
}
