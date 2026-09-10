'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, fetchMe, loginUser, signupUser, logoutUser } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: typeof loginUser;
  signup: typeof signupUser;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function checkAuth() {
      setIsLoading(true);
      try {
        const currentUser = await fetchMe();
        setUser(currentUser);
        if (currentUser) {
          useStore.getState().setUserId(String(currentUser.id));
        } else {
          useStore.getState().setUserId(null);
        }
      } catch (e) {
        setUser(null);
        useStore.getState().setUserId(null);
      } finally {
        setIsLoading(false);
      }
    }

    checkAuth();
  }, []);

  const login: typeof loginUser = async (email, password) => {
    const res = await loginUser(email, password);
    setUser(res.user);
    if (res.user) {
      useStore.getState().setUserId(String(res.user.id));
    }
    return res;
  };

  const signup: typeof signupUser = async (name, email, password) => {
    const res = await signupUser(name, email, password);
    setUser(res.user);
    if (res.user) {
      useStore.getState().setUserId(String(res.user.id));
    }
    return res;
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    useStore.getState().setUserId(null);
    router.replace('/login');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
