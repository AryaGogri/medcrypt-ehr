import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types/index.ts';
import { apiService } from '../services/api.ts';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (payload: any) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  quickLoginDemo: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    try {
      const data = await apiService.auth.getMe();
      if (data && data.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    const data = await apiService.auth.login(credentials);
    if (data.user) {
      setUser(data.user);
    }
    await refreshUser();
  };

  const register = async (payload: any) => {
    const data = await apiService.auth.register(payload);
    if (data.user) {
      setUser(data.user);
    }
    await refreshUser();
  };

  const logout = async () => {
    try {
      await apiService.auth.logout();
    } catch (e) {
      console.warn('Logout error:', e);
    }
    setUser(null);
  };

  const quickLoginDemo = async (role: UserRole) => {
    let email = 'alice@patient.medcrypt.local';
    let password = 'Patient@1234';

    if (role === 'doctor') {
      email = 'dr.smith@cardiology.medcrypt.local';
      password = 'Doctor@1234';
    } else if (role === 'admin') {
      email = 'admin@medcrypt.local';
      password = 'Admin@1234';
    }

    await login({ email, password });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        quickLoginDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
