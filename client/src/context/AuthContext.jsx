import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

// localStorage keys
const TOKEN_KEY = 'dailynews-token';
const ADMIN_KEY = 'dailynews-admin';
const USER_KEY = 'dailynews-user';
const USER_TYPE_KEY = 'dailynews-user-type';

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);

  // Restore admin from cache immediately so there's no loading flash on reload
  const [admin, setAdmin] = useState(() => {
    try {
      const cached = localStorage.getItem(ADMIN_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch { return null; }
  });

  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem(USER_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch { return null; }
  });

  // Loading is only true when we have a token but haven't verified it yet
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY));

  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const userType = localStorage.getItem(USER_TYPE_KEY);
        
        if (userType === 'admin') {
          const res = await api.get('/auth/me');
          const adminData = res.data.admin;
          setAdmin(adminData);
          localStorage.setItem(ADMIN_KEY, JSON.stringify(adminData));
        } else {
          const res = await api.get('/user/me');
          const userData = res.data.user;
          setUser(userData);
          localStorage.setItem(USER_KEY, JSON.stringify(userData));
        }
      } catch (err) {
        const status = err.response?.status;
        if (status === 401) {
          setToken(null);
          setAdmin(null);
          setUser(null);
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(ADMIN_KEY);
          localStorage.removeItem(USER_KEY);
          localStorage.removeItem(USER_TYPE_KEY);
        }
      } finally {
        setLoading(false);
      }
    };
    verifyToken();
  }, [token]);

  const login = (adminData, jwtToken) => {
    setAdmin(adminData);
    setToken(jwtToken);
    localStorage.setItem(TOKEN_KEY, jwtToken);
    localStorage.setItem(ADMIN_KEY, JSON.stringify(adminData));
    localStorage.setItem(USER_TYPE_KEY, 'admin');
  };

  const loginUser = (userData, jwtToken) => {
    setUser(userData);
    setToken(jwtToken);
    localStorage.setItem(TOKEN_KEY, jwtToken);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    localStorage.setItem(USER_TYPE_KEY, 'user');
  };

  const logout = () => {
    setAdmin(null);
    setUser(null);
    setToken(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ADMIN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(USER_TYPE_KEY);
  };

  const checkUserStatus = async () => {
    if (!token || localStorage.getItem(USER_TYPE_KEY) !== 'user') return;
    try {
      const res = await api.get('/user/me');
      setUser(res.data.user);
      localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
    } catch(e) {}
  };

  return (
    <AuthContext.Provider value={{ 
      admin, user, token, loading, 
      login, loginUser, logout, checkUserStatus,
      isAuthenticated: !!admin, isUserAuthenticated: !!user 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
