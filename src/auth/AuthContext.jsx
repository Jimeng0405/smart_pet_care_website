// Who is signed in. Firebase signs the admin in (email + password) , then GET /admin/me
// checks users.is_admin on the backend. Anyone else is signed out again with a message.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onIdTokenChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { api, setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // undefined = still checking , null = signed out
  const [admin, setAdmin] = useState(undefined);
  const [error, setError] = useState(null);

  const logout = useCallback(async (message = null) => {
    setError(message);
    await signOut(auth);
    setAdmin(null);
  }, []);

  useEffect(() => {
    // the token expired / was revoked , or the account is no longer an admin
    setUnauthorizedHandler((message, status) => {
      if (status === 401 || message === 'Admins only' || /suspended/i.test(message)) logout(message);
    });
    // fires on sign in , sign out and every token refresh ; signs out when the session ends
    return onIdTokenChanged(auth, async (user) => {
      if (!user) {
        setAdmin(null);
        return;
      }
      try {
        const me = await api.get('/me');
        setAdmin(me);
      } catch (err) {
        await signOut(auth);
        setAdmin(null);
        setError(err.message === 'Admins only' ? 'notAdmin' : err.message);
      }
    });
  }, [logout]);

  const login = useCallback(async (email, password) => {
    setError(null);
    await signInWithEmailAndPassword(auth, email, password);
    // onIdTokenChanged loads /admin/me
  }, []);

  const value = useMemo(() => ({ admin, error, setError, login, logout }), [admin, error, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
