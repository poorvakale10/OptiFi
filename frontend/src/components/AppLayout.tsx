'use client';

import { ReactNode, useEffect } from 'react';
import Sidebar from './Sidebar';
import FloatingMic from './voice/FloatingMic';
import { useAuth } from './AuthProvider';
import { useRouter, usePathname } from 'next/navigation';
import { Activity } from 'lucide-react';

export default function AppLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-opti-bg flex flex-col items-center justify-center text-white space-y-4">
        <Activity size={36} className="text-opti-accent-violet animate-spin" />
        <p className="text-xs text-opti-text-secondary animate-pulse font-medium tracking-wide">
          Verifying secure session credentials...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="flex bg-opti-bg min-h-screen text-opti-text-primary">
      <Sidebar />
      <main className="flex-1 overflow-x-hidden flex flex-col relative">
        <div className="p-8 max-w-7xl mx-auto w-full flex-1">
          {children}
        </div>
      </main>
      <FloatingMic />
    </div>
  );
}
