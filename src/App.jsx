import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import { useAuth } from './AuthContext';
import { firebaseConfigured } from './firebase';
import Home from './pages/Home';
import EventPage from './pages/EventPage';
import HostEvent from './pages/HostEvent';
import MyEvents from './pages/MyEvents';
import ManageEvent from './pages/ManageEvent';
import MyTickets from './pages/MyTickets';
import Admin from './pages/Admin';
import SignIn from './pages/SignIn';

function RequireUser({ children, admin = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="muted center">Loading…</p>;
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  if (admin && !user.isAdmin) return <p className="notice">This page is for admins only.</p>;
  return children;
}

export default function App() {
  return (
    <>
      <Navbar />
      {!firebaseConfigured && (
        <div className="banner">Sign-in is not configured yet: add the VITE_FIREBASE_* environment variables.</div>
      )}
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/events/:id" element={<EventPage />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/host" element={<RequireUser><HostEvent /></RequireUser>} />
          <Route path="/events/:id/edit" element={<RequireUser><HostEvent /></RequireUser>} />
          <Route path="/my-events" element={<RequireUser><MyEvents /></RequireUser>} />
          <Route path="/my-events/:id" element={<RequireUser><ManageEvent /></RequireUser>} />
          <Route path="/tickets" element={<RequireUser><MyTickets /></RequireUser>} />
          <Route path="/admin" element={<RequireUser admin><Admin /></RequireUser>} />
          <Route path="*" element={<p className="notice">Page not found.</p>} />
        </Routes>
      </main>
      <footer className="footer">
        EventSpot · Discover. Connect. Experience.
      </footer>
    </>
  );
}
