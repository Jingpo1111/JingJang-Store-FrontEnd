const PILL_COLORS = {
  'Confirm order': '#3b82f6',
  'Ordered': '#8b5cf6',
  'In China': '#ec4899',
  'Arrived Khmer': '#0ea5e9',
  'Will be send to you': '#10b981',
  'Completed': '#10b981',
  'Cancelled': '#ef4444',
};

function OrderItems({ items }) {
  try {
    return JSON.parse(items).map((item, i) => <li key={i}>{item.name} (x{item.quantity})</li>);
  } catch (e) {
    return <li>{items}</li>;
  }
}

export default function OrderCard({ order, onTimeline }) {
  const status = order.status || 'Pending';

  return (
    <div className="order-card" style={{ marginBottom: 20, background: '#fff', padding: 15, borderRadius: 12, border: '1px solid #f1f1f1' }}>
      <div className="order-card-header">
        <span className="order-id-label">🆔 {order.orderId || 'N/A'}</span>
        <button className="order-status-pill" onClick={() => onTimeline(order)}
          style={{ color: '#ffffff', background: PILL_COLORS[status] || '#f59e0b', border: 'none', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
          {status}
        </button>
      </div>
      <div className="order-detail-row">
        <span className="order-detail-label">Date</span>
        <span className="order-detail-value">{order.date || '—'}</span>
      </div>
      <div className="order-detail-row">
        <span className="order-detail-label">Total</span>
        <span className="order-detail-value" style={{ color: '#e74c3c' }}>${parseFloat(order.total || 0).toFixed(2)}</span>
      </div>
      <div className="order-detail-row">
        <span className="order-detail-label">Note</span>
        <span className="order-detail-value">{order.note || 'គ្មាន'}</span>
      </div>
      <div className="order-items-list">
        <ul><OrderItems items={order.items} /></ul>
      </div>
    </div>
  );
}
