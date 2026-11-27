import { auth } from './firebase';

// Small fetch wrapper: adds the Firebase ID token and turns API errors into thrown Errors.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const user = auth?.currentUser;
  if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const CATEGORIES = ['Tech', 'Workshop', 'Music', 'Arts', 'Sports', 'Community', 'Food', 'Other'];

export function formatDate(value) {
  return new Date(value).toLocaleString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  });
}

export function formatPrice(price) {
  return price > 0 ? `₹${price.toLocaleString('en-IN')}` : 'Free';
}
