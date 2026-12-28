import { createContext, useContext, useState, useEffect } from 'react';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('fuah_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('fuah_token');
    if (!token) {
      setLoading(false);
      return;
    }

    request
      .get(API_ENDPOINTS.AUTH.PROFILE)
      .then((res) => {
        if (res.success && res.data) {
          setUser(res.data);
          localStorage.setItem('fuah_user', JSON.stringify(res.data));
        }
      })
      .catch(() => {
        localStorage.removeItem('fuah_token');
        localStorage.removeItem('fuah_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await request.post(API_ENDPOINTS.AUTH.LOGIN, { email, password });
    if (res.success && res.data) {
      localStorage.setItem('fuah_token', res.data.token);
      localStorage.setItem('fuah_user', JSON.stringify(res.data.user));
      setUser(res.data.user);
    }
    return res;
  };

  const logout = () => {
    localStorage.removeItem('fuah_token');
    localStorage.removeItem('fuah_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated: Boolean(user) }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
