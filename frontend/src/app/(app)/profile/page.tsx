'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Settings, User, Bell, Shield, Wallet, Save, Lock, Smartphone, CheckCircle2, AlertTriangle } from 'lucide-react';
import { toast } from 'react-hot-toast';

type TabType = 'Profile' | 'Monthly Budgets' | 'Notifications' | 'Security';

export default function ProfilePage() {
  const { budgets } = useStore();
  const [activeTab, setActiveTab] = useState<TabType>('Profile');

  // 1. Profile Tab State
  const [profile, setProfile] = useState({
    name: 'Poorva Kale',
    email: 'poorvakale10@gmail.com',
    phone: '+91 98765 43210',
    currency: 'INR (₹)',
    riskTolerance: 'Moderate / Growth',
  });

  // 2. Budgets Tab State
  const [localBudgets, setLocalBudgets] = useState<Record<string, number>>({ ...budgets });

  // 3. Notifications Tab State
  const [notifications, setNotifications] = useState({
    budgetAlerts: true,
    fraudAlerts: true,
    goalMilestones: true,
    marketUpdates: false,
  });

  // 4. Security Tab State
  const [passwords, setPasswords] = useState({
    current: '',
    newPass: '',
    confirm: '',
  });
  const [twoFactor, setTwoFactor] = useState(true);

  // Event Handlers
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Profile information updated successfully!');
  };

  const handleSaveBudgets = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Monthly target budgets saved!');
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.newPass && passwords.newPass !== passwords.confirm) {
      toast.error('New passwords do not match');
      return;
    }
    toast.success('Security settings and password updated!');
    setPasswords({ current: '', newPass: '', confirm: '' });
  };

  const toggleNotification = (key: keyof typeof notifications) => {
    const updated = !notifications[key];
    setNotifications({ ...notifications, [key]: updated });
    toast.success(`Notification preference updated.`);
  };

  const tabs: { name: TabType; icon: any }[] = [
    { name: 'Profile', icon: User },
    { name: 'Monthly Budgets', icon: Wallet },
    { name: 'Notifications', icon: Bell },
    { name: 'Security', icon: Shield },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto px-2 sm:px-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 mb-1 text-white">
          <Settings size={32} className="text-opti-accent-violet" />
          <span>Account Settings</span>
        </h1>
        <p className="text-xs sm:text-sm text-opti-text-secondary">
          Manage your personal profile, category budgets, security credentials, and alert notifications.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Left Sub-Navigation */}
        <div className="space-y-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.name;
            return (
              <button
                key={tab.name}
                onClick={() => setActiveTab(tab.name)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all border ${
                  isActive
                    ? 'bg-opti-surface border-opti-accent-violet text-white shadow-lg font-bold'
                    : 'border-transparent text-opti-text-secondary hover:bg-opti-surface/50 hover:text-white'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-opti-accent-violet' : ''} />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Right Content Pane */}
        <div className="md:col-span-3 space-y-6">
          {/* --- TAB 1: PROFILE --- */}
          {activeTab === 'Profile' && (
            <div className="glass-card p-6 rounded-2xl border border-opti-border shadow-xl space-y-6">
              <div className="flex items-center gap-3 border-b border-opti-border/60 pb-4">
                <User size={24} className="text-opti-accent-violet" />
                <div>
                  <h2 className="text-lg font-bold text-white">Personal Profile</h2>
                  <p className="text-xs text-opti-text-secondary">Update your user info and financial preferences</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                <div>
                  <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full bg-opti-bg border border-opti-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-opti-accent-violet"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className="w-full bg-opti-bg border border-opti-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-opti-accent-violet"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full bg-opti-bg border border-opti-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-opti-accent-violet"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1">
                      Primary Currency
                    </label>
                    <select
                      value={profile.currency}
                      onChange={(e) => setProfile({ ...profile, currency: e.target.value })}
                      className="w-full bg-opti-bg border border-opti-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-opti-accent-violet"
                    >
                      <option value="INR (₹)">INR (₹) - Indian Rupee</option>
                      <option value="USD ($)">USD ($) - US Dollar</option>
                      <option value="EUR (€)">EUR (€) - Euro</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1">
                      Risk Profile
                    </label>
                    <select
                      value={profile.riskTolerance}
                      onChange={(e) => setProfile({ ...profile, riskTolerance: e.target.value })}
                      className="w-full bg-opti-bg border border-opti-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-opti-accent-violet"
                    >
                      <option value="Conservative">Conservative (Capital Protection)</option>
                      <option value="Moderate / Growth">Moderate / Growth</option>
                      <option value="Aggressive">Aggressive (Equity Focused)</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-opti-border/60">
                  <button
                    type="submit"
                    className="bg-gradient-to-r from-violet-600 to-cyan-600 px-6 py-2.5 rounded-xl font-bold text-white text-sm hover:brightness-110 shadow-md flex items-center gap-2"
                  >
                    <Save size={16} /> Save Profile Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* --- TAB 2: MONTHLY BUDGETS --- */}
          {activeTab === 'Monthly Budgets' && (
            <div className="glass-card p-6 rounded-2xl border border-opti-border shadow-xl space-y-6">
              <div className="flex items-center gap-3 border-b border-opti-border/60 pb-4">
                <Wallet size={24} className="text-opti-accent-violet" />
                <div>
                  <h2 className="text-lg font-bold text-white">Monthly Target Budgets</h2>
                  <p className="text-xs text-opti-text-secondary">Set monthly spending limits for each category</p>
                </div>
              </div>

              <form onSubmit={handleSaveBudgets} className="space-y-4 max-w-xl">
                {Object.entries(localBudgets).map(([category, limit]) => (
                  <div key={category} className="flex items-center justify-between gap-4 p-3 bg-opti-surface/50 rounded-xl border border-opti-border">
                    <label className="text-sm font-semibold text-white w-32">{category}</label>
                    <div className="relative flex-1 max-w-xs">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-opti-text-secondary text-sm">₹</span>
                      <input
                        type="number"
                        value={limit}
                        onChange={(e) =>
                          setLocalBudgets({
                            ...localBudgets,
                            [category]: Number(e.target.value),
                          })
                        }
                        className="w-full bg-opti-bg border border-opti-border rounded-lg pl-8 pr-4 py-2 text-sm text-white focus:outline-none focus:border-opti-accent-cyan transition-colors"
                      />
                    </div>
                  </div>
                ))}

                <div className="pt-4 border-t border-opti-border/60 flex justify-end">
                  <button
                    type="submit"
                    className="bg-white text-black px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-gray-200 shadow-md transition flex items-center gap-2"
                  >
                    <Save size={16} /> Save Budget Targets
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* --- TAB 3: NOTIFICATIONS --- */}
          {activeTab === 'Notifications' && (
            <div className="glass-card p-6 rounded-2xl border border-opti-border shadow-xl space-y-6">
              <div className="flex items-center gap-3 border-b border-opti-border/60 pb-4">
                <Bell size={24} className="text-opti-accent-violet" />
                <div>
                  <h2 className="text-lg font-bold text-white">Notification Preferences</h2>
                  <p className="text-xs text-opti-text-secondary">Control real-time alerts and financial notifications</p>
                </div>
              </div>

              <div className="space-y-4 max-w-xl">
                {[
                  {
                    key: 'budgetAlerts' as const,
                    title: 'Budget Threshold Warnings',
                    desc: 'Alert when category spending exceeds 80% of limit',
                  },
                  {
                    key: 'fraudAlerts' as const,
                    title: 'Fraud Anomaly Detection',
                    desc: 'Instant alert when unusual high-amount transaction is detected',
                  },
                  {
                    key: 'goalMilestones' as const,
                    title: 'Savings Goal Milestones',
                    desc: 'Updates on SIP contributions and goal achievements',
                  },
                  {
                    key: 'marketUpdates' as const,
                    title: 'Stock Chat & Market Digest',
                    desc: 'Daily technical momentum and equity price alerts',
                  },
                ].map((item) => {
                  const isChecked = notifications[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between p-4 bg-opti-surface/50 rounded-xl border border-opti-border"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">{item.title}</div>
                        <div className="text-xs text-opti-text-secondary mt-0.5">{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleNotification(item.key)}
                        className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center ${
                          isChecked ? 'bg-green-500 justify-end' : 'bg-gray-700 justify-start'
                        }`}
                      >
                        <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* --- TAB 4: SECURITY --- */}
          {activeTab === 'Security' && (
            <div className="glass-card p-6 rounded-2xl border border-opti-border shadow-xl space-y-6">
              <div className="flex items-center gap-3 border-b border-opti-border/60 pb-4">
                <Shield size={24} className="text-opti-accent-violet" />
                <div>
                  <h2 className="text-lg font-bold text-white">Security & Passwords</h2>
                  <p className="text-xs text-opti-text-secondary">Manage authentication credentials and active sessions</p>
                </div>
              </div>

              <form onSubmit={handleSaveSecurity} className="space-y-4 max-w-xl">
                <div>
                  <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={passwords.current}
                    onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                    className="w-full bg-opti-bg border border-opti-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-opti-accent-violet"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={passwords.newPass}
                      onChange={(e) => setPasswords({ ...passwords, newPass: e.target.value })}
                      className="w-full bg-opti-bg border border-opti-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-opti-accent-violet"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={passwords.confirm}
                      onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                      className="w-full bg-opti-bg border border-opti-border rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-opti-accent-violet"
                    />
                  </div>
                </div>

                {/* 2FA Toggle */}
                <div className="p-4 bg-opti-surface/50 rounded-xl border border-opti-border flex items-center justify-between mt-4">
                  <div className="flex items-center gap-3">
                    <Smartphone size={20} className="text-opti-accent-cyan" />
                    <div>
                      <div className="text-sm font-semibold text-white">Two-Factor Authentication (2FA)</div>
                      <div className="text-xs text-opti-text-secondary">Require verification code on new device sign-ins</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTwoFactor(!twoFactor);
                      toast.success(`2FA is now ${!twoFactor ? 'Enabled' : 'Disabled'}`);
                    }}
                    className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center ${
                      twoFactor ? 'bg-green-500 justify-end' : 'bg-gray-700 justify-start'
                    }`}
                  >
                    <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                  </button>
                </div>

                {/* Active Sessions */}
                <div className="pt-2">
                  <div className="text-xs font-bold text-opti-text-secondary uppercase tracking-wider mb-2">Active Sessions</div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-3 bg-black/30 rounded-xl border border-white/5 text-xs">
                      <div>
                        <div className="font-semibold text-white">Windows PC · Chrome Browser</div>
                        <div className="text-opti-text-secondary">Current Active Session</div>
                      </div>
                      <span className="text-green-400 font-bold flex items-center gap-1">
                        <CheckCircle2 size={12} /> Active
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-opti-border/60">
                  <button
                    type="submit"
                    className="bg-gradient-to-r from-violet-600 to-cyan-600 px-6 py-2.5 rounded-xl font-bold text-white text-sm hover:brightness-110 shadow-md flex items-center gap-2"
                  >
                    <Lock size={16} /> Update Password & Security
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
