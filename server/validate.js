// Input validation for the REST API. Each function returns { value } or { error }.

export const CATEGORIES = ['Tech', 'Workshop', 'Music', 'Arts', 'Sports', 'Community', 'Food', 'Other'];

const str = (v) => (typeof v === 'string' ? v.trim() : '');

export function validateEvent(body = {}) {
  const value = {
    title: str(body.title),
    description: str(body.description),
    category: str(body.category),
    location: str(body.location),
    venue: str(body.venue),
    startsAt: body.startsAt ? new Date(body.startsAt) : null,
    price: Number(body.price ?? 0),
    capacity: Number(body.capacity ?? 0),
    imageUrl: str(body.imageUrl),
  };

  if (value.title.length < 3 || value.title.length > 120) return { error: 'Title must be 3-120 characters' };
  if (value.description.length < 10 || value.description.length > 3000)
    return { error: 'Description must be 10-3000 characters' };
  if (!CATEGORIES.includes(value.category)) return { error: `Category must be one of: ${CATEGORIES.join(', ')}` };
  if (value.location.length < 2 || value.location.length > 80) return { error: 'City is required' };
  if (value.venue.length < 2 || value.venue.length > 160) return { error: 'Venue is required' };
  if (!value.startsAt || Number.isNaN(value.startsAt.getTime())) return { error: 'A valid start date and time is required' };
  if (value.startsAt.getTime() < Date.now()) return { error: 'The event must start in the future' };
  if (!Number.isFinite(value.price) || value.price < 0 || value.price > 100000)
    return { error: 'Price must be between 0 and 100000' };
  if (!Number.isInteger(value.capacity) || value.capacity < 1 || value.capacity > 100000)
    return { error: 'Capacity must be a whole number between 1 and 100000' };
  if (value.imageUrl && !/^https:\/\/\S+$/i.test(value.imageUrl)) return { error: 'Image URL must start with https://' };

  return { value };
}

export function parseFilters(query = {}) {
  const filters = {
    q: str(query.q).slice(0, 100),
    location: str(query.location).slice(0, 80),
    category: CATEGORIES.includes(str(query.category)) ? str(query.category) : '',
    price: ['free', 'paid'].includes(query.price) ? query.price : '',
    includePast: query.past === 'true',
  };
  return filters;
}

// Matches the search box against title, description, venue and city, case-insensitive.
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
