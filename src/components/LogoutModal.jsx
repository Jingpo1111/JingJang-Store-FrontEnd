import { useEffect, useRef, useState } from 'react';
import { useModalTransition } from '../lib/hooks';
import { performLogout } from '../lib/session';

// Logout with a typed "LOGOUT" confirmation.
export default function LogoutModal({ open, onClose }) {
  const [shown, active] = useModalTransition(open, 300);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setValue('');
    setError('');
  }, [open]);

  useEffect(() => {
    if (shown && open) inputRef.current.focus();
  }, [shown, open]);

  const confirm = () => {
    if (value.trim() !== 'LOGOUT') {
      setError('❌ Please type "LOGOUT" to confirm.');
      inputRef.current.focus();
      return;
    }
    setBusy(true);
    onClose();
    performLogout();
  };

  return (
    <div id="logout-modal" style={{ display: shown ? 'flex' : 'none', opacity: active ? 1 : 0 }}>
      <div className="logout-card">
        <div style={{ fontSize: 50, marginBottom: 10 }}>🚪</div>
        <h2>Confirm Logout</h2>
        <p>
          Please type <b style={{ color: '#e74c3c', fontWeight: 800, letterSpacing: 1 }}>LOGOUT</b> below to confirm signing out.
        </p>
        <input ref={inputRef} type="text" id="logout-confirm-input" placeholder='Type "LOGOUT"' autoComplete="off" spellCheck="false"
          value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && confirm()} />
        <div id="logout-error">{error}</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="logout-cancel-btn" onClick={onClose}>Cancel</button>
          <button id="logout-confirm-btn" onClick={confirm} disabled={busy}>
            {busy ? '⏳ Logging out...' : '🔓 Confirm Logout'}
          </button>
        </div>
      </div>
    </div>
  );
}
