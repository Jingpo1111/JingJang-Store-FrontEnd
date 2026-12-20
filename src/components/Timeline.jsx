import { useModalTransition } from '../lib/hooks';

const STATUSES = ['Pending', 'Confirm order', 'Ordered', 'In China', 'Arrived Khmer', 'Will be send to you'];

function parseHistory(json) {
  try {
    const history = JSON.parse(json || '[]');
    return Array.isArray(history) ? history : [];
  } catch (e) {
    return [];
  }
}

function Steps({ order }) {
  const history = parseHistory(order.history);
  const status = order.status || 'Pending';
  const currentIndex = STATUSES.indexOf(status);
  const entryFor = (name) => history.find((h) => h.status === name);

  return (
    <>
      {STATUSES.map((name, index) => {
        const entry = entryFor(name);
        // Steps before the current one are done. If the status is not one of the steps
        // (e.g. Cancelled), only steps the order actually went through are marked done.
        let stepClass = '';
        if (index === currentIndex) stepClass = 'current';
        else if (currentIndex >= 0 ? index < currentIndex : Boolean(entry)) stepClass = 'completed';

        let time = entry ? entry.date : 'Not yet reached';
        if (!entry && stepClass === 'completed') time = 'Skipped / Unknown time';
        if (!entry && stepClass === 'current') time = 'Unknown time';

        return (
          <div className={`step ${stepClass}`} key={name}>
            <div className="step-icon">{stepClass === 'completed' ? '✓' : index + 1}</div>
            <div className="step-content">
              <div className="step-title">{name}</div>
              <div className="step-time">{time}</div>
            </div>
          </div>
        );
      })}
      {status === 'Cancelled' && (
        <div className="step current">
          <div className="step-icon">✕</div>
          <div className="step-content">
            <div className="step-title">Cancelled</div>
            <div className="step-time">{entryFor('Cancelled')?.date || 'Unknown time'}</div>
          </div>
        </div>
      )}
    </>
  );
}

export default function Timeline({ order, open, onClose }) {
  const [shown, active] = useModalTransition(open, 300);

  return (
    <div id="timeline-modal" className="timeline-modal"
      style={shown ? { display: 'flex', opacity: active ? 1 : 0, transition: 'opacity 0.3s' } : undefined}>
      <div className="timeline-content">
        <button className="timeline-close" onClick={onClose}>✖</button>
        <h3 className="timeline-title">Order Status</h3>
        <div className="stepper" id="timeline-stepper">{order && <Steps order={order} />}</div>
      </div>
    </div>
  );
}
