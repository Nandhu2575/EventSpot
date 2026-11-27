import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatDate, formatPrice } from '../api';
import TrendChart from '../components/TrendChart';

const TABS = ['pending', 'approved', 'rejected'];

export default function Admin() {
  const [tab, setTab] = useState('pending');
  const [events, setEvents] = useState(null);
  const [stats, setStats] = useState(null);
  const [notes, setNotes] = useState({});
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([api(`/admin/events?status=${tab}`), api('/admin/stats')]);
      setEvents(list);
      setStats(s);
    } catch (err) {
      setMessage(err.message);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const review = async (id, decision) => {
    setMessage('');
    try {
      await api(`/admin/events/${id}/review`, { method: 'POST', body: { decision, note: notes[id] || '' } });
      load();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const seed = async () => {
    try {
      const r = await api('/admin/seed', { method: 'POST' });
      setMessage(`Loaded ${r.created} sample events.`);
      setTab('approved');
      load();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const total = stats ? stats.events.pending + stats.events.approved + stats.events.rejected : 0;

  return (
    <section>
      <h1>Admin</h1>
      {stats && (
        <div className="admin-top">
          <div className="stats">
            <div className="stat card"><span>{stats.events.pending}</span>waiting for review</div>
            <div className="stat card"><span>{stats.events.approved}</span>live</div>
            <div className="stat card"><span>{stats.events.rejected}</span>rejected</div>
          </div>
          <div className="card">
            <h2>Registrations across all events</h2>
            <TrendChart data={stats.trend} width={1040} height={200} />
          </div>
        </div>
      )}
      {stats && total === 0 && (
        <div className="card notice-card">
          <p>The database is empty. Load a few sample Kerala events so the site has something to show?</p>
          <button className="btn btn-outline" onClick={seed}>Load sample events</button>
        </div>
      )}
      {message && <p className="message">{message}</p>}

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={tab === t ? 'tab active' : 'tab'} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {events && events.length === 0 && <p className="muted empty">No {tab} events.</p>}
      <div className="review-list">
        {events?.map((e) => (
          <div key={e.id} className="card review">
            <div>
              <h3><Link to={`/events/${e.id}`}>{e.title}</Link></h3>
              <p className="muted">
                {e.category} · {formatDate(e.startsAt)} · {e.venue}, {e.location} · {formatPrice(e.price)} · {e.capacity} spots
              </p>
              <p className="muted small">Hosted by {e.hostName} ({e.hostEmail})</p>
              <p className="clamp">{e.description}</p>
              {e.reviewNote && <p className="muted small">Note: {e.reviewNote}</p>}
            </div>
            {tab === 'pending' && (
              <div className="review-actions">
                <input placeholder="Reason (needed to reject)" value={notes[e.id] || ''}
                  onChange={(ev) => setNotes({ ...notes, [e.id]: ev.target.value })} />
                <div className="inline">
                  <button className="btn btn-primary" onClick={() => review(e.id, 'approve')}>Approve</button>
                  <button className="btn btn-danger" onClick={() => review(e.id, 'reject')}>Reject</button>
                </div>
              </div>
            )}
            {tab !== 'pending' && <span className={`badge badge-${e.status}`}>{e.status}</span>}
          </div>
        ))}
      </div>
    </section>
  );
}
