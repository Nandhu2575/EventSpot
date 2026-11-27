import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatDate } from '../api';

export default function MyEvents() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/me/events').then(setEvents).catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <div className="page-head">
        <h1>My events</h1>
        <Link to="/host" className="btn btn-primary">Host an event</Link>
      </div>
      {error && <p className="error">{error}</p>}
      {events && events.length === 0 && <p className="empty muted">You haven't hosted any events yet.</p>}
      {events && events.length > 0 && (
        <div className="table-wrap card">
          <table>
            <thead>
              <tr><th>Event</th><th>Date</th><th>Status</th><th>Registered</th><th>Checked in</th><th /></tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td><Link to={`/events/${e.id}`}>{e.title}</Link></td>
                  <td>{formatDate(e.startsAt)}</td>
                  <td>
                    <span className={`badge badge-${e.status}`}>{e.status}</span>
                    {e.status === 'rejected' && e.reviewNote && <div className="muted small">{e.reviewNote}</div>}
                  </td>
                  <td>{e.registered} / {e.capacity}</td>
                  <td>{e.checkedIn}</td>
                  <td><Link to={`/my-events/${e.id}`}>Manage</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
