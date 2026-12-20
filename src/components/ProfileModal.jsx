import { useEffect, useState } from 'react';
import { getSession } from '../lib/session';
import { useBackClose } from '../lib/backstack';
import { postJson } from '../lib/api';
import { useOrders } from '../lib/orders';
import OrderCard from './OrderCard';
import Timeline from './Timeline';
import ChangePassword from './ChangePassword';

const PENDING = ['pending', 'confirm order', 'ordered', 'in china'];
const COMPLETED = ['arrived khmer', 'will be send to you', 'success', 'completed'];
const statusOf = (order) => (order.status || '').toLowerCase();

function formatDate(raw) {
  if (!raw || raw === '—') return '—';
  if (raw.includes('/') && /am|pm/i.test(raw)) return raw;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Phnom_Penh',
  });
}

function useProfile(open) {
  const username = localStorage.getItem('jj_username') || '—';
  const userId = localStorage.getItem('jj_userId') || '—';
  const avatar = localStorage.getItem('jj_avatar');
  const [fetched, setFetched] = useState('');
  const stored = localStorage.getItem('jj_regDate');
  const regDate = fetched || (stored ? formatDate(stored) : '—');

  // If registration date is missing from storage, fetch it from the backend
  useEffect(() => {
    if (!open || regDate !== '—' || userId === '—') return;
    postJson('/user/get-info', { userId })
      .then((r) => r.json())
      .then((data) => {
        if (data.status === 'success' && data.registerDate) {
          const formatted = formatDate(data.registerDate);
          localStorage.setItem('jj_regDate', formatted);
          setFetched(formatted);
        }
      })
      .catch((err) => console.warn('Could not load user register date:', err));
  }, [open, regDate, userId]);

  return { username, userId, avatar, regDate };
}

function ProfileAvatar({ username, avatar }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="profile-avatar" id="profile-avatar">
      {avatar && !failed
        ? <img src={avatar} alt="Avatar" referrerPolicy="no-referrer" onError={() => setFailed(true)}
            style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
        : username.substring(0, 2).toUpperCase()}
    </div>
  );
}

const REFRESH_LABEL = { idle: '📦 My Orders', loading: '🔄 Refreshing...', done: '✅ Updated!', failed: '❌ Failed' };

export default function ProfileModal({ open, tab, onTab, onClose, onNavigate }) {
  const { username, userId, avatar, regDate } = useProfile(open);
  const session = getSession();
  const signedIn = session.loggedIn && Boolean(session.userId);
  const { orders, failed, reload } = useOrders(open && signedIn);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [timeline, setTimeline] = useState({ order: null, open: false });
  const [refresh, setRefresh] = useState('idle');
  const [formKey, setFormKey] = useState(0);
  useBackClose(open && timeline.open, () => setTimeline((t) => ({ ...t, open: false })));

  // Clear the search box and password form each time the profile is reopened
  useEffect(() => {
    if (open) setSearch('');
    else setFormKey((k) => k + 1);
  }, [open]);

  useEffect(() => {
    if (refresh !== 'done' && refresh !== 'failed') return undefined;
    const timer = setTimeout(() => setRefresh('idle'), refresh === 'done' ? 1200 : 1500);
    return () => clearTimeout(timer);
  }, [refresh]);

  const refreshOrders = async () => {
    if (refresh !== 'idle') return;
    setRefresh('loading');
    setRefresh((await reload()) ? 'done' : 'failed');
  };

  const list = orders || [];
  const query = search.toLowerCase().trim();
  const visible = list.filter((order) => {
    if (query && !`🆔 ${order.orderId || 'N/A'}`.toLowerCase().includes(query)) return false;
    const completed = COMPLETED.includes(statusOf(order) || 'pending');
    if (filter === 'completed') return completed;
    if (filter === 'pending') return !completed;
    return true;
  });

  const summary = [
    { key: 'all', card: 'card-all', id: 'total-orders', label: 'Total Orders', count: list.length },
    { key: 'pending', card: 'card-pending', id: 'pending-orders', label: 'Pending', count: list.filter((o) => PENDING.includes(statusOf(o))).length },
    { key: 'completed', card: 'card-completed', id: 'success-orders', label: 'Completed', count: list.filter((o) => COMPLETED.includes(statusOf(o))).length, extra: 'success-card' },
  ];

  const message = (text, color = '#999') => <p style={{ textAlign: 'center', color, padding: '30px 0' }}>{text}</p>;

  if (!signedIn) {
    return (
      <div id="profile-container">
        <div id="profile-modal" className={`profile-overlay ${open ? 'open' : ''}`}
          onClick={(e) => e.target === e.currentTarget && onClose()}>
          <div className="profile-panel">
            <button className="profile-close" onClick={onClose}>✖</button>
            <div className="profile-header">
              <div className="profile-avatar">👤</div>
              <h2>Guest</h2>
            </div>
            <div className="profile-guest">
              <p>Please log in to see your orders and account.</p>
              <a href="/login/login.html" className="profile-login-btn">Login</a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="profile-container">
      <div id="profile-modal" className={`profile-overlay ${open ? 'open' : ''}`}
        onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="profile-panel">
          <button className="profile-close" onClick={onClose}>✖</button>

          <div className="profile-header">
            <ProfileAvatar username={username} avatar={avatar} />
            <h2 id="profile-name">{username}</h2>
            <span className="profile-badge" id="profile-id">{userId}</span>
            <p className="profile-joined" id="profile-joined">{regDate !== '—' ? 'Member since: ' + regDate : ''}</p>
          </div>

          <div className="profile-tabs">
            <button className={`profile-tab ${tab === 'orders' ? 'active' : ''}`} id="ptab-orders"
              onClick={() => onTab('orders')} onDoubleClick={refreshOrders}
              style={refresh === 'loading' ? { pointerEvents: 'none', opacity: 0.6 } : undefined}>
              {REFRESH_LABEL[refresh]}
            </button>
            <button className={`profile-tab ${tab === 'settings' ? 'active' : ''}`} id="ptab-settings" onClick={() => onTab('settings')}>⚙️ Settings</button>
          </div>

          <div className={`profile-tab-content ${tab === 'orders' ? 'active' : ''}`} id="profile-orders">
            <div className="orders-summary">
              {summary.map((s) => (
                <div key={s.key} id={s.card} onClick={() => setFilter(s.key)}
                  className={`summary-card ${s.extra || ''} ${filter === s.key ? 'active-filter' : ''}`}>
                  <span className="summary-num" id={s.id}>{s.count}</span>
                  <span className="summary-label">{s.label}</span>
                </div>
              ))}
            </div>

            <div className="profile-search-container" style={{ marginBottom: 15 }}>
              <input type="text" id="profile-order-search" autoComplete="off" placeholder="🔍 Search your Order ID..."
                value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <div id="profile-order-list" className="profile-order-list">
              {!orders && (failed ? message('❌ Failed to load orders.', '#e74c3c') : message('⏳ Loading orders...'))}
              {orders && orders.length === 0 && (
                <div className="no-orders-msg">
                  <span className="no-orders-icon">📦</span>
                  <p>No orders yet.</p>
                  <p style={{ fontSize: 12 }}>Start shopping to see your orders here!</p>
                </div>
              )}
              {visible.map((order, i) => (
                <OrderCard key={order.orderId || i} order={order} onTimeline={(o) => setTimeline({ order: o, open: true })} />
              ))}
            </div>
          </div>

          <div className={`profile-tab-content ${tab === 'settings' ? 'active' : ''}`} id="profile-settings">
            <div className="settings-card">
              <h3>🧭 Navigation</h3>
              <div style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 10 }}>
                {[['home', '🏠', 'Home'], ['about', 'ℹ️', 'About'], ['contact', '📞', 'Contact']].map(([page, icon, label]) => (
                  <button key={page} className="settings-nav-btn" onClick={() => onNavigate(page)}>
                    <span style={{ fontSize: 18 }}>{icon}</span> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-card">
              <h3>👤 Account Information</h3>
              {[['Username', 'settings-username', username], ['User ID', 'settings-userid', userId], ['Registered', 'settings-regdate', regDate]].map(([label, id, value]) => (
                <div className="info-row" key={id}>
                  <span className="info-label">{label}</span>
                  <span className="info-value" id={id}>{value}</span>
                </div>
              ))}
            </div>

            <ChangePassword key={formKey} />
          </div>
        </div>
      </div>

      <Timeline order={timeline.order} open={timeline.open} onClose={() => setTimeline((t) => ({ ...t, open: false }))} />
    </div>
  );
}
