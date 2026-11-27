import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatDate } from '../api';
import TrendChart from '../components/TrendChart';

export default function ManageEvent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [trend, setTrend] = useState(null);
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [e, a, t] = await Promise.all([
        api(`/events/${id}`),
        api(`/events/${id}/registrations`),
        api(`/events/${id}/trend?days=14`),
      ]);
      setEvent(e);
      setAttendees(a);
      setTrend(t);
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const checkIn = async (e) => {
    e.preventDefault();
    try {
      const r = await api(`/events/${id}/checkin`, { method: 'POST', body: { ticketCode: code } });
      setResult({ ok: true, text: `${r.name} is checked in.` });
      setCode('');
      load();
    } catch (err) {
      setResult({ ok: false, text: err.message });
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this event and all its registrations? This cannot be undone.')) return;
    try {
      await api(`/events/${id}`, { method: 'DELETE' });
      navigate('/my-events');
    } catch (err) {
      setError(err.message);
    }
  };

  if (error) return <p className="notice">{error}</p>;
  if (!event) return <p className="muted center">Loading…</p>;

  const checkedIn = attendees.filter((a) => a.status === 'checked_in').length;
  const shown = attendees.filter((a) =>
    `${a.name} ${a.email} ${a.ticketCode}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <section>
      <div className="page-head">
        <div>
          <Link to="/my-events" className="muted small">← My events</Link>
          <h1>{event.title}</h1>
          <p className="muted">{formatDate(event.startsAt)} · {event.venue}, {event.location}</p>
        </div>
        <div className="actions">
          <Link to={`/events/${id}/edit`} className="btn btn-outline">Edit</Link>
          <button className="btn btn-danger" onClick={remove}>Delete</button>
        </div>
      </div>

      <div className="stats">
        <div className="stat card"><span>{event.registered}</span>registered</div>
        <div className="stat card"><span>{checkedIn}</span>checked in</div>
        <div className="stat card"><span>{Math.max(event.capacity - event.registered, 0)}</span>spots left</div>
      </div>

      <div className="manage-grid">
        <form className="card checkin" onSubmit={checkIn}>
          <h2>Check in</h2>
          <p className="muted small">Type the code from the attendee's ticket.</p>
          <div className="inline">
            <input aria-label="Ticket code" placeholder="ES-XXXXXX" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn btn-primary">Check in</button>
          </div>
          {result && <p className={result.ok ? 'success' : 'error'}>{result.text}</p>}
        </form>
        <div className="card">
          <h2>Registration trend</h2>
          <TrendChart data={trend} />
        </div>
      </div>

      <div className="card">
        <div className="page-head">
          <h2>Attendees ({attendees.length})</h2>
          <input className="filter-input" placeholder="Filter by name, email or code" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        {attendees.length === 0 ? (
          <p className="muted">No registrations yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Ticket</th><th>Registered</th><th>Status</th></tr></thead>
              <tbody>
                {shown.map((a) => (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td>{a.email}</td>
                    <td className="mono">{a.ticketCode}</td>
                    <td>{formatDate(a.createdAt)}</td>
                    <td><span className={`badge badge-${a.status}`}>{a.status === 'checked_in' ? 'checked in' : 'registered'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
