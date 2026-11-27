import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="nav">
      <div className="nav-inner container">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark">E</span>EventSpot
        </Link>
        <button className="menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          ☰
        </button>
        <nav className={open ? 'nav-links open' : 'nav-links'} onClick={close}>
          <NavLink to="/" end>Explore</NavLink>
          {user && <NavLink to="/host">Host an event</NavLink>}
          {user && <NavLink to="/tickets">My tickets</NavLink>}
          {user && <NavLink to="/my-events">My events</NavLink>}
          {user?.isAdmin && <NavLink to="/admin">Admin</NavLink>}
          {user ? (
            <button className="btn btn-ghost" onClick={logout}>Sign out</button>
          ) : (
            <Link to="/signin" className="btn btn-primary">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
