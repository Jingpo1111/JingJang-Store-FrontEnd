import { useState } from 'react';
import { getSession } from '../lib/session';
import { cartCount, useCart } from '../lib/cart';

const circle = { width: 24, height: 24, borderRadius: '50%' };

// Google photo, falling back to initials; a plain icon when logged out.
function NavAvatar() {
  const { loggedIn, username, userId, avatar } = getSession();
  const [failed, setFailed] = useState(false);

  if (!loggedIn || !username || !userId) return <span className="tab-icon">👤</span>;
  if (avatar && !failed) {
    return (
      <img src={avatar} alt="Avatar" referrerPolicy="no-referrer" onError={() => setFailed(true)}
        style={{ ...circle, objectFit: 'cover', border: '1.5px solid #3b665b' }} />
    );
  }
  return (
    <span style={{ ...circle, background: '#3b665b', color: '#ffffff', fontSize: 10, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      {username.substring(0, 2).toUpperCase()}
    </span>
  );
}

const TABS = [
  { id: 'home', icon: '🏠', label: 'Home' },
  { id: 'about', icon: 'ℹ️', label: 'About' },
  { id: 'contact', icon: '📞', label: 'Contact' },
  { id: 'cart', icon: '🛒', label: 'Cart' },
  { id: 'profile', icon: '👤', label: 'Profile' },
];

export default function BottomNav({ active, hrefs = {}, onSelect }) {
  const count = cartCount(useCart());

  return (
    <nav className="mobile-bottom-navbar" id="mobile-bottom-navbar">
      {TABS.map((tab) => (
        <a
          key={tab.id}
          id={`tab-${tab.id}`}
          href={hrefs[tab.id] || '#'}
          className={`nav-tab ${active === tab.id ? 'active' : ''}`}
          onClick={(e) => {
            e.preventDefault();
            onSelect(tab.id);
          }}
        >
          {tab.id === 'cart' && (
            <span className="tab-icon-wrap">
              <span className="tab-icon">{tab.icon}</span>
              <span id="bottom-cart-count" className="tab-badge" style={{ display: count > 0 ? 'flex' : 'none' }}>{count}</span>
            </span>
          )}
          {tab.id === 'profile' && <span className="tab-icon-wrap" id="bottom-nav-avatar"><NavAvatar /></span>}
          {tab.id !== 'cart' && tab.id !== 'profile' && <span className="tab-icon">{tab.icon}</span>}
          <span className="tab-label">{tab.label}</span>
        </a>
      ))}
    </nav>
  );
}
