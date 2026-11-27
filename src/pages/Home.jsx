import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, CATEGORIES } from '../api';
import EventCard from '../components/EventCard';

export default function Home() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [location, setLocation] = useState(params.get('location') || '');
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  const category = params.get('category') || '';
  const price = params.get('price') || '';

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  // Typing in the search boxes updates the URL after a short pause.
  useEffect(() => {
    const t = setTimeout(() => {
      const next = new URLSearchParams(params);
      q ? next.set('q', q) : next.delete('q');
      location ? next.set('location', location) : next.delete('location');
      if (next.toString() !== params.toString()) setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(t);
  }, [q, location]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    setError('');
    api(`/events?${params.toString()}`)
      .then((data) => !cancelled && setEvents(data))
      .catch((err) => !cancelled && setError(err.message));
    return () => { cancelled = true; };
  }, [params]);

  const clear = () => {
    setQ('');
    setLocation('');
    setParams({}, { replace: true });
  };
  const filtered = q || location || category || price;

  return (
    <>
      <section className="hero">
        <h1>Find what's happening near you</h1>
        <p>Meetups, workshops, gigs and community events, including the small and free ones ticketing sites miss.</p>
        <div className="search">
          <input aria-label="Search events" placeholder="Search events, venues…" value={q} onChange={(e) => setQ(e.target.value)} />
          <input aria-label="City" placeholder="City" value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>
      </section>

      <div className="filters">
        <div className="chips">
          <button className={!category ? 'chip-btn active' : 'chip-btn'} onClick={() => update('category', '')}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c} className={category === c ? 'chip-btn active' : 'chip-btn'} onClick={() => update('category', category === c ? '' : c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="filter-right">
          <select aria-label="Price" value={price} onChange={(e) => update('price', e.target.value)}>
            <option value="">Any price</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
          {filtered && <button className="link" onClick={clear}>Clear filters</button>}
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {!events && !error && <p className="muted center">Loading events…</p>}
      {events && events.length === 0 && (
        <div className="empty">
          <h3>No events match</h3>
          <p className="muted">{filtered ? 'Try a different search or clear the filters.' : 'Nothing is listed yet. Be the first to host one.'}</p>
        </div>
      )}
      {events && events.length > 0 && (
        <>
          <p className="muted count">{events.length} upcoming event{events.length === 1 ? '' : 's'}</p>
          <div className="grid">
            {events.map((e) => <EventCard key={e.id} event={e} />)}
          </div>
        </>
      )}
    </>
  );
}
