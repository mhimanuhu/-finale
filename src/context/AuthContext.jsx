import React, { createContext, useState, useEffect, useContext } from 'react';
import { db } from '../services/firebase';
import { ref, get, set } from 'firebase/database';
import { useNavigate } from 'react-router-dom';

// Hardcoded demo users and roles
const DEMO_USERS = {
  'admin@stadiumiq.com': { role: 'admin' },
  'security@stadiumiq.com': { role: 'security' },
  'volunteer1@stadiumiq.com': { role: 'volunteer', volunteerZone: 'gate1' },
  'fan@stadiumiq.com': { role: 'fan' },
  'superadmin@stadiumiq.com': { role: 'superadmin' },
};

const AuthContext = createContext({
  user: null,
  role: null,
  loading: true,
  login: async (email) => {},
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // on mount, try to restore from localStorage
  useEffect(() => {
    const storedEmail = localStorage.getItem('demoEmail');
    if (storedEmail && DEMO_USERS[storedEmail]) {
      const demo = DEMO_USERS[storedEmail];
      setUser({ email: storedEmail });
      setRole(demo.role);
    }
    setLoading(false);
  }, []);

  const login = async (email) => {
    if (!DEMO_USERS[email]) {
      throw new Error('Unknown demo account');
    }
    const demo = DEMO_USERS[email];
    // Simulate writing to Firestore (using Realtime DB for demo)
    const userRef = ref(db, `demoUsers/${btoa(email)}`);
    await set(userRef, { role: demo.role, ...(demo.volunteerZone && { volunteerZone: demo.volunteerZone }) });
    localStorage.setItem('demoEmail', email);
    setUser({ email });
    setRole(demo.role);
    // redirect based on role
    switch (demo.role) {
      case 'superadmin':
        navigate('/admin');
        break;
      case 'admin':
        navigate('/admin');
        break;
      case 'security':
        navigate('/security');
        break;
      case 'volunteer':
        navigate(`/volunteer/${demo.volunteerZone || 'unknown'}`);
        break;
      case 'fan':
        navigate('/fan');
        break;
      default:
        navigate('/');
    }
  };

  const logout = () => {
    localStorage.removeItem('demoEmail');
    setUser(null);
    setRole(null);
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
