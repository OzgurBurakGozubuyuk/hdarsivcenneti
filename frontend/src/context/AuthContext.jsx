import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('hdfilmcenneti_user') || localStorage.getItem('cinelog_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Optionally verify user token or getMe if user exists
    if (user && user._id) {
      authAPI.getMe()
        .then((res) => {
          if (res.success && res.user) {
            setUser(res.user);
            localStorage.setItem('hdfilmcenneti_user', JSON.stringify(res.user));
          }
        })
        .catch(() => {
          // Keep current user state
        });
    }
  }, []);

  const login = async (username, password) => {
    setLoading(true);
    try {
      const res = await authAPI.login(username, password);
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('hdfilmcenneti_user', JSON.stringify(res.user));
        return { success: true };
      }
      return { success: false, message: res.message || 'Giriş yapılamadı.' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || err.message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (username, password) => {
    setLoading(true);
    try {
      const res = await authAPI.register(username, password);
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('hdfilmcenneti_user', JSON.stringify(res.user));
        return { success: true };
      }
      return { success: false, message: res.message || 'Kayıt yapılamadı.' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || err.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('hdfilmcenneti_user');
    localStorage.removeItem('cinelog_user');
  };

  const updateProfile = async (data) => {
    setLoading(true);
    try {
      const res = await authAPI.updateProfile(data);
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('hdfilmcenneti_user', JSON.stringify(res.user));
        return { success: true };
      }
      return { success: false, message: res.message || 'Profil güncellenemedi.' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || err.message };
    } finally {
      setLoading(false);
    }
  };

  const updateYearlyGoal = async (yearlyGoal) => {
    try {
      const res = await authAPI.updateYearlyGoal(yearlyGoal);
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('hdfilmcenneti_user', JSON.stringify(res.user));
        return { success: true, user: res.user };
      }
      return { success: false, message: res.message || 'Hedef güncellenemedi.' };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || err.message };
    }
  };

  const syncFollowing = (followingList) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, following: followingList };
      localStorage.setItem('hdfilmcenneti_user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, updateProfile, updateYearlyGoal, syncFollowing }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
