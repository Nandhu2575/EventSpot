import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import { api } from './api';

const AuthContext = createContext({ user: null, loading: true });

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: Boolean(auth) });

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setState({ user: null, loading: false });
        return;
      }
      try {
        // The API tells us whether this user is an admin.
        const me = await api('/me');
        setState({ user: { ...me, photoURL: fbUser.photoURL }, loading: false });
      } catch {
        setState({ user: { uid: fbUser.uid, email: fbUser.email, name: fbUser.displayName || fbUser.email, isAdmin: false }, loading: false });
      }
    });
  }, []);

  const logout = () => auth && signOut(auth);
  return <AuthContext.Provider value={{ ...state, logout }}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
