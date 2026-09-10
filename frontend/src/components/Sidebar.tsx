'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { LayoutDashboard, ShieldAlert, TrendingUp, LineChart, CreditCard, Target, Settings, Zap, Bot, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Stock Chat', href: '/stock-chat', icon: Bot },
  { name: 'Forecast', href: '/forecast', icon: TrendingUp },
  { name: 'Fraud Check', href: '/fraud', icon: ShieldAlert },
  { name: 'Invest', href: '/invest', icon: LineChart },
  { name: 'Rewards', href: '/rewards', icon: CreditCard },
  { name: 'Goals', href: '/goals', icon: Target },
  { name: 'Profile', href: '/profile', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const getInitials = (name?: string) => {
    if (!name) return 'OP';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
    } catch (e) {
      toast.error('Logout failed');
    }
  };

  return (
    <aside className="w-64 border-r border-opti-border bg-opti-bg flex flex-col h-screen sticky top-0">
      <div className="p-6">
        <div className="font-bold text-2xl tracking-tighter gradient-text">OptiFi</div>
      </div>
      
      <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link 
              key={item.name} 
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-opti-surface text-white' : 'text-opti-text-secondary hover:text-white hover:bg-opti-surface/50'}`}
            >
              <item.icon size={20} className={isActive ? 'text-opti-accent-cyan' : ''} />
              <span className="font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Logged in User Profile Card */}
      <div className="p-4 mx-4 mb-4 rounded-xl glass-card relative overflow-hidden group border border-opti-accent-violet/30 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-blue-500 flex items-center justify-center font-bold text-white text-sm shadow-md">
              {getInitials(user?.name)}
            </div>
            <div className="max-w-[110px] overflow-hidden">
              <div className="font-semibold text-sm text-white truncate">{user?.name || 'OptiFi User'}</div>
              <div className="text-[10px] text-opti-text-secondary flex items-center gap-1">
                <Zap size={10} className="text-yellow-400 shrink-0" />
                <span className="truncate">Pro Plan</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Log Out"
            className="p-2 rounded-lg text-opti-text-secondary hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
