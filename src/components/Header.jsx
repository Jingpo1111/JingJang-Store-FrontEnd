import { useRef } from 'react';
import { getSession } from '../lib/session';
import { FALLBACK_IMAGE } from '../config';

// `search`/`onSearch` are only wired up on the store page.
export default function Header({ search, onSearch, onLogo, onLogout, onProfile }) {
  const inputRef = useRef(null);
  const { loggedIn, username, userId, avatar } = getSession();
  const signedIn = loggedIn && username && userId;
  const searchable = Boolean(onSearch);

  const clear = () => {
    inputRef.current.focus();
    onSearch('');
  };
  const submit = () => onSearch?.(inputRef.current.value);

  return (
    <div id="header-container">
      <header className="site-header">
        <div className="header-top-row">
          <div className="logo" onClick={onLogo} style={{ cursor: 'pointer' }} title="Go to Store">
            <img src={FALLBACK_IMAGE} alt="JingJang Logo" className="logog" />
            <span className="logo-text">JingJang</span>
          </div>

          <div className="header-search-box">
            <span className="search-icon" aria-hidden="true">🔍</span>
            <input
              ref={inputRef}
              type="text"
              id="store-search-input"
              placeholder="Search..."
              autoComplete="off"
              aria-label="Search products"
              {...(searchable ? { value: search, onChange: (e) => onSearch(e.target.value) } : {})}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
            />
            {searchable && search.trim() && (
              <button type="button" id="search-clear-btn" className="search-clear-btn" style={{ display: 'inline-flex' }}
                onClick={clear} title="Clear Search" aria-label="Clear Search">✕</button>
            )}
            <button type="button" className="header-search-btn" onClick={submit} title="Search" aria-label="Submit Search">
              <span className="search-btn-text">Search</span>
              <span className="search-btn-icon">🔍</span>
            </button>
          </div>

          <div className="header-actions">
            {signedIn ? (
              <>
                <button id="header-logout-btn" onClick={onLogout} className="header-logout-btn" title="Logout">
                  <span className="logout-icon-emoji">🚪</span>
                  <span className="logout-text">Logout</span>
                </button>
                <div className="user-info" id="header-user-info" style={{ display: 'flex' }}>
                  <span id="header-username" className="header-username">{username}</span>
                  <span id="header-user-id" className="header-user-id" style={{ display: 'none' }}>{userId}</span>
                </div>
                <div id="header-profile-btn" style={{ display: 'flex', cursor: 'pointer' }} onClick={onProfile}
                  role="button" tabIndex={0} aria-label="Open profile" onKeyDown={(e) => e.key === 'Enter' && onProfile()}>
                  {avatar ? (
                    <img src={avatar} alt="Avatar" referrerPolicy="no-referrer"
                      style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', border: '2px solid #3b665b' }} />
                  ) : '👤'}
                </div>
              </>
            ) : (
              <a href="/login/login.html" id="header-login-btn" className="header-login-btn">Login</a>
            )}
          </div>
        </div>
      </header>
    </div>
  );
}
