import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import {
  signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, firebaseConfigured } from '../firebase';
import { useAuth } from '../AuthContext';

const friendly = (code = '') => {
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found'))
    return 'Email or password is incorrect.';
  if (code.includes('email-already-in-use')) return 'An account with this email already exists. Sign in instead.';
  if (code.includes('weak-password')) return 'Use a password with at least 6 characters.';
  if (code.includes('popup-closed')) return 'The Google window was closed before signing in.';
  return 'Sign-in failed. Please try again.';
};

export default function SignIn() {
  const { user } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={location.state?.from || '/'} replace />;
  if (!firebaseConfigured) return <p className="notice">Sign-in is not configured on this deployment yet.</p>;

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(friendly(err.code));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
        await updateProfile(cred.user, { displayName: form.name });
        await cred.user.getIdToken(true);
      } else {
        await signInWithEmailAndPassword(auth, form.email, form.password);
      }
    });
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <section className="auth card">
      <h1>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
      <p className="muted">Sign in to register for events, host your own and keep your tickets in one place.</p>

      <button className="btn btn-outline wide" disabled={busy} onClick={() => run(() => signInWithPopup(auth, googleProvider))}>
        Continue with Google
      </button>
      <div className="divider"><span>or</span></div>

      <form onSubmit={submit} className="form">
        {mode === 'signup' && (
          <label>Name<input required value={form.name} onChange={set('name')} autoComplete="name" /></label>
        )}
        <label>Email<input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
        <label>
          Password
          <input required type="password" minLength={6} value={form.password} onChange={set('password')}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary wide" disabled={busy}>
          {mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <p className="muted center">
        {mode === 'signup' ? 'Already have an account?' : 'New to EventSpot?'}{' '}
        <button className="link" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); }}>
          {mode === 'signup' ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </section>
  );
}
