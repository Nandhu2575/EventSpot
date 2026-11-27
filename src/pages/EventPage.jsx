import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatDate, formatPrice } from '../api';
import { useAuth } from '../AuthContext';
import { EventCover } from '../components/EventCard';

export default function EventPage() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api(`/events/${id}`).then(setEvent).catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    if (!loading) load();
  }, [load, loading, user]);

  if (error) return <p className="notice">{error}</p>;
  if (!event) return <p className="muted center">Loading…</p>;

  const left = event.capacity - event.registered;
  const started = new Date(event.startsAt) < new Date();
  const ticket = event.myRegistration;

  const act = async (fn, done) => {
    setBusy(true);
    setMessage('');
    try {
      await fn();
      setMessage(done);
      load();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  const register = () => {
    if (!user) return navigate('/signin', { state: { from: `/events/${id}` } });
    act(() => api(`/events/${id}/register`, { method: 'POST' }), 'You are registered. Your ticket is below.');
  };
  const cancel = () => {
    if (!window.confirm('Cancel your registration?')) return;
    act(() => api(`/events/${id}/register`, { method: 'DELETE' }), 'Your registration was cancelled.');
  };

  return (
    <article className="event-page">
      <EventCover event={event} large />
      <div className="event-layout">
        <div>
          {event.status !== 'approved' && (
            <p className={`status status-${event.status}`}>
              {event.status === 'pending' ? 'Waiting for admin approval: only you can see this page.' : `Rejected: ${event.reviewNote}`}
            </p>
          )}
          <span className="chip">{event.category}</span>
          <h1>{event.title}</h1>
          <p className="muted">Hosted by {event.hostName}</p>
          <p className="description">{event.description}</p>
        </div>

        <aside className="card side">
          <dl>
            <dt>When</dt><dd>{formatDate(event.startsAt)}</dd>
            <dt>Where</dt><dd>{event.venue}, {event.location}</dd>
            <dt>Price</dt><dd>{formatPrice(event.price)}</dd>
            <dt>Spots</dt><dd>{Math.max(left, 0)} of {event.capacity} left</dd>
          </dl>

          {ticket ? (
            <div className="ticket">
              <p className="muted">Your ticket</p>
              <p className="ticket-code">{ticket.ticketCode}</p>
              <p className="muted">{ticket.status === 'checked_in' ? 'Checked in. Enjoy the event!' : 'Show this code at the entrance.'}</p>
              {ticket.status !== 'checked_in' && !started && (
                <button className="btn btn-ghost wide" disabled={busy} onClick={cancel}>Cancel registration</button>
              )}
            </div>
          ) : event.status === 'approved' && !started ? (
            <button className="btn btn-primary wide" disabled={busy || left <= 0} onClick={register}>
              {left <= 0 ? 'Event is full' : user ? 'Register' : 'Sign in to register'}
            </button>
          ) : null}
          {started && !ticket && <p className="muted">This event has started.</p>}
          {message && <p className="message">{message}</p>}

          {event.canManage && (
            <div className="manage-links">
              <Link className="btn btn-outline wide" to={`/my-events/${event.id}`}>Attendees and check-in</Link>
              <Link className="btn btn-ghost wide" to={`/events/${event.id}/edit`}>Edit event</Link>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
