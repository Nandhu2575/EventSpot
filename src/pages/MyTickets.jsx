import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatDate } from '../api';

export default function MyTickets() {
  const [tickets, setTickets] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/me/registrations').then(setTickets).catch((err) => setError(err.message));
  }, []);

  const now = new Date();
  const upcoming = tickets?.filter((t) => new Date(t.event.startsAt) >= now) || [];
  const past = tickets?.filter((t) => new Date(t.event.startsAt) < now) || [];

  const list = (items) => (
    <div className="tickets">
      {items.map((t) => (
        <Link key={t.id} to={`/events/${t.eventId}`} className="card ticket-row">
          <div>
            <h3>{t.event.title}</h3>
            <p className="muted">{formatDate(t.event.startsAt)} · {t.event.venue}, {t.event.location}</p>
          </div>
          <div className="ticket-side">
            <span className="mono ticket-code small-code">{t.ticketCode}</span>
            <span className={`badge badge-${t.status}`}>{t.status === 'checked_in' ? 'checked in' : 'registered'}</span>
          </div>
        </Link>
      ))}
    </div>
  );

  return (
    <section>
      <h1>My tickets</h1>
      {error && <p className="error">{error}</p>}
      {tickets && tickets.length === 0 && (
        <p className="empty muted">No tickets yet. <Link to="/">Find an event</Link>.</p>
      )}
      {upcoming.length > 0 && <><h2>Upcoming</h2>{list(upcoming)}</>}
      {past.length > 0 && <><h2>Past</h2>{list(past)}</>}
    </section>
  );
}
