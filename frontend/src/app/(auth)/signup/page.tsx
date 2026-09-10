'use client';

import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { User as UserIcon, Lock, Mail, ArrowRight, Activity, AlertCircle, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SignupPage() {
  const { signup } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await signup(name, email, password);
      toast.success('Account created successfully! Welcome to OptiFi.');
      router.replace('/dashboard');
    } catch (err: any) {
      const msg = err.message || 'Failed to create account.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-opti-bg p-4 relative overflow-hidden">
      {/* Dynamic Ambient Background Elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-6 z-10">
        {/* Logo Branding Header */}
        <div className="text-center space-y-2">
          <div className="font-extrabold text-4xl tracking-tighter gradient-text inline-block">OptiFi</div>
          <p className="text-sm text-opti-text-secondary">AI-Powered Personal Finance & Wealth Co-Pilot</p>
        </div>

        {/* Signup Form Glassmorphic Card */}
        <div className="glass-card p-8 rounded-3xl border border-opti-border/80 shadow-2xl space-y-6 bg-opti-surface/80 backdrop-blur-xl">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <span>Create Account</span>
              <ShieldCheck size={20} className="text-opti-accent-violet" />
            </h2>
            <p className="text-xs text-opti-text-secondary">Join OptiFi to manage, analyze, and optimize your financial growth</p>
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-2 text-red-300 text-xs shadow-sm">
              <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 text-opti-text-secondary" size={18} />
                <input
                  required
                  type="text"
                  placeholder="Poorva Kale"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-opti-bg border border-opti-border rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-opti-text-secondary focus:outline-none focus:border-opti-accent-violet transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-opti-text-secondary" size={18} />
                <input
                  required
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-opti-bg border border-opti-border rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-opti-text-secondary focus:outline-none focus:border-opti-accent-violet transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-opti-text-secondary" size={18} />
                  <input
                    required
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-opti-bg border border-opti-border rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-opti-text-secondary focus:outline-none focus:border-opti-accent-violet transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-opti-text-secondary uppercase tracking-wider mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-opti-text-secondary" size={18} />
                  <input
                    required
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-opti-bg border border-opti-border rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-opti-text-secondary focus:outline-none focus:border-opti-accent-violet transition-colors"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-violet-600 to-cyan-600 hover:brightness-110 text-white font-bold py-3 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 text-sm disabled:opacity-50 mt-2"
            >
              {submitting ? (
                <>
                  <Activity className="animate-spin" size={18} />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div className="text-center pt-2 border-t border-white/5 text-xs text-opti-text-secondary">
            Already have an account?{' '}
            <Link href="/login" className="text-opti-accent-cyan font-bold hover:underline">
              Log In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
