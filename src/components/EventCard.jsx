import { Link } from 'react-router-dom';
import { formatDate, formatPrice } from '../api';

export function EventCover({ event, large = false }) {
  if (event.imageUrl) {
    return <img className={large ? 'cover cover-lg' : 'cover'} src={event.imageUrl} alt="" loading="lazy" />;
  }
  return (
    <div className={`cover cover-${event.category.toLowerCase()} ${large ? 'cover-lg' : ''}`}>
      <span>{event.category}</span>
    </div>
  );
}

export default function EventCard({ event }) {
  const left = event.capacity - (event.registered || 0);
  return (
    <Link to={`/events/${event.id}`} className="card event-card">
      <EventCover event={event} />
      <div className="event-card-body">
        <div className="event-meta">
          <span className="chip">{event.category}</span>
          <span className={event.price > 0 ? 'price' : 'price free'}>{formatPrice(event.price)}</span>
        </div>
        <h3>{event.title}</h3>
        <p className="muted">{formatDate(event.startsAt)}</p>
        <p className="muted">{event.venue}, {event.location}</p>
        <p className={left <= 5 ? 'seats low' : 'seats'}>{left > 0 ? `${left} spots left` : 'Full'}</p>
      </div>
    </Link>
  );
}
