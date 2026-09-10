'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ChatPageRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/stock-chat');
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center h-[calc(100vh-6rem)] text-white">
      <p className="text-sm text-opti-text-secondary animate-pulse">Redirecting to Stock Chat Assistant...</p>
    </div>
  );
}