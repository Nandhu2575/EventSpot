import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, CATEGORIES } from '../api';
import { useAuth } from '../AuthContext';

// Converts a Date to the value a datetime-local input expects, in the browser's time zone.
const toLocalInput = (value) => {
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const empty = { title: '', description: '', category: 'Tech', location: '', venue: '', startsAt: '', price: 0, capacity: 50, imageUrl: '' };

export default function HostEvent() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api(`/events/${id}`)
      .then((e) => setForm({ ...e, startsAt: toLocalInput(e.startsAt) }))
      .catch((err) => setError(err.message));
  }, [id]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        price: Number(form.price),
        capacity: Number(form.capacity),
      };
      const saved = id
        ? await api(`/events/${id}`, { method: 'PUT', body })
        : await api('/events', { method: 'POST', body });
      navigate(`/events/${saved.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <section className="narrow">
      <h1>{id ? 'Edit event' : 'Host an event'}</h1>
      {!user?.isAdmin && (
        <p className="muted">An admin reviews every new or edited event before it appears in search.</p>
      )}
      <form className="form card" onSubmit={submit}>
        <label>Title<input required minLength={3} maxLength={120} value={form.title} onChange={set('title')} /></label>
        <label>
          Description
          <textarea required minLength={10} maxLength={3000} rows={5} value={form.description} onChange={set('description')} />
        </label>
        <div className="row">
          <label>
            Category
            <select value={form.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Date and time<input required type="datetime-local" value={form.startsAt} onChange={set('startsAt')} /></label>
        </div>
        <div className="row">
          <label>City<input required value={form.location} onChange={set('location')} placeholder="Kochi" /></label>
          <label>Venue<input required value={form.venue} onChange={set('venue')} placeholder="Infopark Phase 1" /></label>
        </div>
        <div className="row">
          <label>Price in ₹ (0 for free)<input type="number" min="0" max="100000" value={form.price} onChange={set('price')} /></label>
          <label>Capacity<input required type="number" min="1" max="100000" value={form.capacity} onChange={set('capacity')} /></label>
        </div>
        <label>
          Image URL (optional)
          <input type="url" pattern="https://.*" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://…" />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>{id ? 'Save changes' : 'Submit for review'}</button>
      </form>
    </section>
  );
}
