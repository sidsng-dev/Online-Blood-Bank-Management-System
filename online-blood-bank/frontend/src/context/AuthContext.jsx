import { createContext, useContext, useState } from 'react';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('bloodbank_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = async (email, password, expectedRole) => {
    const res = await axiosClient.post('/auth/login', { email, password });
    if (expectedRole && res.data.user.role !== expectedRole) {
      const loginNames = { DONOR: 'donor', STAFF: 'staff', ADMIN: 'administrator' };
      throw new Error(`This account is registered for ${loginNames[res.data.user.role] || 'another'} access. Choose the matching sign-in option.`);
    }
    localStorage.setItem('bloodbank_token', res.data.token);
    localStorage.setItem('bloodbank_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await axiosClient.post('/auth/register', payload);
    localStorage.setItem('bloodbank_token', res.data.token);
    localStorage.setItem('bloodbank_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const updateUser = (updatedUser) => {
    const nextUser = { ...user, ...updatedUser };
    localStorage.setItem('bloodbank_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const logout = () => {
    localStorage.removeItem('bloodbank_token');
    localStorage.removeItem('bloodbank_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
