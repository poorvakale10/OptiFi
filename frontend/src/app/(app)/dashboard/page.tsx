'use client';

import { useState, useEffect } from 'react';
import { useStore, Transaction } from '@/lib/store';
import { Wallet, TrendingDown, Target, Activity, ArrowUpRight, Plus, Filter, Sparkles, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { transactions, cards, budgets, addTransaction } = useStore();
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [manualTx, setManualTx] = useState({
    amount: '',
    merchant: '',
    category: 'Food',
    date: new Date().toISOString().split('T')[0],
  });

  const [forecastData, setForecastData] = useState<any[]>([]);
  const [isFetchingForecast, setIsFetchingForecast] = useState(false);

  // Dynamic Financial Metrics Calculation
  const totalSpend = transactions.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const totalBudget = Object.values(budgets).reduce((acc, curr) => acc + (Number(curr) || 0), 0) || 53000;
  const baseLiquidAssets = 250000;
  const netWorth = baseLiquidAssets - totalSpend;
  const savingsRate = totalBudget > 0 ? Math.max(0, Math.round(((totalBudget - totalSpend) / totalBudget) * 100)) : 0;

  // Reactively fetch Prophet ML Forecast when transactions change
  useEffect(() => {
    // Need at least a few transactions to build a Prophet forecast
    if (transactions.length < 3) {
      setForecastData([]);
      return;
    }

    const fetchForecast = async () => {
      setIsFetchingForecast(true);
      try {
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
        const res = await fetch(`${backendUrl}/api/forecast`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transactions, days: 30 }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.forecast && data.forecast.length > 0) {
            setForecastData(data.forecast);
          } else {
            setForecastData([]);
          }
        }
      } catch (e) {
        console.warn('Dashboard forecast fetch warning:', e);
        setForecastData([]);
      } finally {
        setIsFetchingForecast(false);
      }
    };

    fetchForecast();
  }, [transactions]);

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(manualTx.amount);
    if (!amountNum || amountNum <= 0 || !manualTx.merchant.trim()) {
      toast.error('Please enter a valid amount and merchant name');
      return;
    }

    const newTx: Transaction = {
      id: Date.now().toString(),
      amount: amountNum,
      merchant: manualTx.merchant.trim(),
      category: manualTx.category,
      date: manualTx.date ? new Date(manualTx.date).toISOString() : new Date().toISOString(),
    };

    addTransaction(newTx);
    toast.success(`Added ₹${amountNum} for ${manualTx.merchant}`);
    setManualTx({
      amount: '',
      merchant: '',
      category: 'Food',
      date: new Date().toISOString().split('T')[0],
    });
    setShowManualAdd(false);
  };

  return (
    <div className="space-y-6 relative max-w-6xl mx-auto px-2 sm:px-4">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-opti-border/60 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Good morning, Poorva</h1>
          <p className="text-xs sm:text-sm text-opti-text-secondary mt-0.5">
            Here is your live financial snapshot and predictive forecast co-pilot.
          </p>
        </div>
        <div className="text-xs font-semibold text-opti-accent-cyan bg-opti-accent-cyan/10 px-3 py-1.5 rounded-full border border-opti-accent-cyan/30 self-start sm:self-auto">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
        </div>
      </div>

      {/* Live Summary Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {/* Net Worth */}
        <div className="glass-card p-5 rounded-2xl border border-opti-border hover:border-opti-accent-violet transition-colors shadow-lg">
          <div className="flex items-center gap-2.5 mb-2">
            <Wallet size={18} className="text-opti-accent-violet" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-opti-text-secondary">Net Worth</h3>
          </div>
          {transactions.length === 0 ? (
            <div className="text-xs text-opti-text-secondary italic mt-2">Add transaction to calculate</div>
          ) : (
            <div className="text-xl sm:text-2xl font-bold text-white">₹{netWorth.toLocaleString('en-IN')}</div>
          )}
        </div>

        {/* Monthly Spend */}
        <div className="glass-card p-5 rounded-2xl border border-opti-border hover:border-red-400/50 transition-colors shadow-lg">
          <div className="flex items-center gap-2.5 mb-2">
            <TrendingDown size={18} className="text-red-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-opti-text-secondary">Monthly Spend</h3>
          </div>
          {transactions.length === 0 ? (
            <div className="text-xs text-opti-text-secondary italic mt-2">Add transaction to view</div>
          ) : (
            <div className="text-xl sm:text-2xl font-bold text-red-400">₹{totalSpend.toLocaleString('en-IN')}</div>
          )}
        </div>

        {/* Savings Rate */}
        <div className="glass-card p-5 rounded-2xl border border-opti-border hover:border-green-400/50 transition-colors shadow-lg">
          <div className="flex items-center gap-2.5 mb-2">
            <Target size={18} className="text-green-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-opti-text-secondary">Savings Rate</h3>
          </div>
          {transactions.length === 0 ? (
            <div className="text-xs text-opti-text-secondary italic mt-2">No transactions yet</div>
          ) : (
            <div className="text-xl sm:text-2xl font-bold text-green-400">{savingsRate}%</div>
          )}
        </div>

        {/* Credit Score */}
        <div className="glass-card p-5 rounded-2xl border border-opti-border hover:border-opti-accent-cyan transition-colors shadow-lg">
          <div className="flex items-center gap-2.5 mb-2">
            <Activity size={18} className="text-opti-accent-cyan" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-opti-text-secondary">Credit Score</h3>
          </div>
          {cards.length === 0 ? (
            <div className="text-xs text-opti-text-secondary italic mt-2">No cards linked</div>
          ) : (
            <div>
              <div className="text-xl sm:text-2xl font-bold text-white">784</div>
              <div className="text-[10px] text-opti-accent-cyan font-medium mt-0.5">Very Good · {cards.length} cards linked</div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Grid: Prophet Forecast Chart & Interactive Transactions Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Expense Forecast Card */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl border border-opti-border min-h-[400px] flex flex-col justify-between shadow-xl">
          <div className="flex items-center justify-between mb-4 border-b border-opti-border/60 pb-3">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Expense Forecast</span>
                <Sparkles size={16} className="text-opti-accent-violet" />
              </h2>
              <p className="text-xs text-opti-text-secondary">30-day predictive spend curve generated via Facebook Prophet ML</p>
            </div>
            <div className="text-xs px-2.5 py-1 bg-opti-accent-violet/20 text-opti-accent-violet rounded-full border border-opti-accent-violet/30 font-semibold flex gap-1 items-center">
              Prophet ML <ArrowUpRight size={12} />
            </div>
          </div>

          <div className="h-72 w-full flex-1 flex flex-col items-center justify-center">
            {forecastData.length === 0 ? (
              <div className="h-full w-full flex flex-col items-center justify-center text-center p-6 text-opti-text-secondary border border-dashed border-opti-border rounded-xl bg-opti-surface/30">
                <Filter size={40} className="mb-3 text-opti-accent-cyan opacity-60" />
                <h3 className="text-sm font-bold text-white">Insufficient Forecast Data</h3>
                <p className="text-xs text-opti-text-secondary max-w-sm mt-1">
                  Requires transactions across at least 3 separate dates to train the Prophet ML forecasting model.
                </p>
                <p className="text-[11px] text-opti-accent-cyan mt-3 font-medium">
                  Tip: Click "+ Manual Add" or use the floating voice mic to add sample expenses.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecastData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashboardColorYhat" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis
                    dataKey="ds"
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => (val && val.length >= 10 ? val.substring(5) : val)}
                  />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#111118', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}
                    formatter={(value: any) => [`₹${Math.round(value)}`, 'Predicted Spend']}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Area type="monotone" dataKey="yhat" stroke="#7C3AED" strokeWidth={3} fillOpacity={1} fill="url(#dashboardColorYhat)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Interactive Transactions Panel */}
        <div className="glass-card p-6 rounded-2xl border border-opti-border h-[420px] flex flex-col justify-between shadow-xl relative">
          <div>
            <div className="flex justify-between items-center mb-4 border-b border-opti-border/60 pb-3">
              <h2 className="text-lg font-bold text-white">Transactions</h2>
              <button
                onClick={() => setShowManualAdd(!showManualAdd)}
                className="text-xs bg-opti-accent-violet/20 hover:bg-opti-accent-violet text-white border border-opti-accent-violet/40 px-3 py-1.5 rounded-xl transition flex items-center gap-1 font-semibold shadow-sm"
              >
                <Plus size={14} />
                <span>{showManualAdd ? 'Cancel' : 'Manual Add'}</span>
              </button>
            </div>

            {/* Manual Add Form Modal/Inline */}
            {showManualAdd && (
              <form onSubmit={handleManualAdd} className="bg-opti-surface/90 border border-opti-accent-violet/40 p-4 rounded-xl mb-4 space-y-3 shadow-2xl animate-fadeIn">
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  <Plus size={12} className="text-opti-accent-cyan" /> Add New Expense
                </div>
                <input
                  required
                  type="number"
                  placeholder="Amount (₹)"
                  className="w-full bg-opti-bg border border-opti-border rounded-xl px-3 py-2 text-xs text-white placeholder:text-opti-text-secondary focus:outline-none focus:border-opti-accent-cyan"
                  value={manualTx.amount}
                  onChange={(e) => setManualTx({ ...manualTx, amount: e.target.value })}
                />
                <input
                  required
                  placeholder="Merchant (e.g. Swiggy, Amazon)"
                  className="w-full bg-opti-bg border border-opti-border rounded-xl px-3 py-2 text-xs text-white placeholder:text-opti-text-secondary focus:outline-none focus:border-opti-accent-cyan"
                  value={manualTx.merchant}
                  onChange={(e) => setManualTx({ ...manualTx, merchant: e.target.value })}
                />
                <div className="flex gap-2">
                  <select
                    className="flex-1 bg-opti-bg border border-opti-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-opti-accent-cyan"
                    value={manualTx.category}
                    onChange={(e) => setManualTx({ ...manualTx, category: e.target.value })}
                  >
                    {['Food', 'Shopping', 'Transport', 'Entertainment', 'Health', 'Bills', 'Other'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    className="flex-1 bg-opti-bg border border-opti-border rounded-xl px-2 py-2 text-xs text-white focus:outline-none focus:border-opti-accent-cyan"
                    value={manualTx.date}
                    onChange={(e) => setManualTx({ ...manualTx, date: e.target.value })}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-violet-600 to-cyan-600 text-white rounded-xl px-3 py-2 text-xs font-bold hover:brightness-110 shadow-md transition"
                >
                  Save Expense
                </button>
              </form>
            )}

            {/* Transactions List */}
            <div className="space-y-2.5 overflow-y-auto max-h-[280px] pr-1 scrollbar-thin">
              {transactions.length === 0 ? (
                <div className="text-opti-text-secondary text-xs text-center py-8 border border-dashed border-opti-border rounded-xl bg-opti-surface/20">
                  <p className="font-semibold text-white">No transactions yet</p>
                  <p className="mt-1">Click "+ Manual Add" or use the floating mic button to add expenses!</p>
                </div>
              ) : (
                transactions.slice(0, 15).map((tx) => (
                  <div key={tx.id} className="flex justify-between items-center bg-opti-surface/50 hover:bg-opti-surface p-3 rounded-xl border border-opti-border/50 text-xs transition">
                    <div>
                      <div className="font-semibold text-white text-sm">{tx.merchant}</div>
                      <div className="text-[11px] text-opti-text-secondary flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-opti-surface border border-opti-border text-opti-accent-cyan">{tx.category}</span>
                        <span>{tx.date ? new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}</span>
                      </div>
                    </div>
                    <div className="font-bold text-red-400 text-sm">-₹{Number(tx.amount).toLocaleString('en-IN')}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
