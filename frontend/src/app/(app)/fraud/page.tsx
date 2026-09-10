'use client';

import { useState } from 'react';
import { useStore, Transaction } from '@/lib/store';
import { ShieldAlert, Activity, CheckCircle, AlertTriangle, Info, PlusCircle, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, Tooltip, ZAxis, Cell } from 'recharts';
import toast from 'react-hot-toast';

export default function FraudPage() {
  const { transactions, addTransaction } = useStore();
  const [results, setResults] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const analyzeFraud = async () => {
    if (transactions.length === 0) {
      toast.error('Please add transactions before running fraud analysis');
      return;
    }

    setAnalyzing(true);
    setApiError(null);

    // Sanitize transaction payloads for FastAPI Pydantic schema
    const sanitizedPayload = transactions.map((t, idx) => ({
      id: t.id || String(idx + 1),
      step: 1,
      amount: Number(t.amount) || 0,
      oldbalanceOrg: 500000.0,
      newbalanceOrig: Math.max(0, 500000.0 - (Number(t.amount) || 0)),
      oldbalanceDest: 100000.0,
      newbalanceDest: 100000.0 + (Number(t.amount) || 0),
      type: Number(t.amount) > 100000 ? 'TRANSFER' : 'PAYMENT',
      merchant: t.merchant || 'Unknown Merchant',
      category: t.category || 'Other',
      date: t.date || new Date().toISOString(),
    }));

    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
      const res = await fetch(`${backendUrl}/api/fraud`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions: sanitizedPayload }),
      });

      if (!res.ok) {
        throw new Error(`Backend returned HTTP status ${res.status}`);
      }

      const data = await res.json();
      if (data.results) {
        setResults(data.results);
        setSummary(data.summary);
        toast.success(`Analysis complete — ${data.summary?.flagged ?? 0} anomalies detected`);
      } else {
        throw new Error('Invalid response structure from backend ML service');
      }
    } catch (e: any) {
      console.error('Fraud Check Analysis Error:', e);
      const msg = 'Failed to reach ML backend. Is FastAPI running on port 8000?';
      setApiError(msg);
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  // Seed sample transactions for quick testing if user has fewer than 3
  const seedSampleTransactions = () => {
    const samples: Transaction[] = [
      { id: Date.now().toString() + '1', amount: 350, merchant: 'Swiggy Food', category: 'Food', date: new Date().toISOString() },
      { id: Date.now().toString() + '2', amount: 1200, merchant: 'Amazon Shopping', category: 'Shopping', date: new Date().toISOString() },
      { id: Date.now().toString() + '3', amount: 550000, merchant: 'Unverified Overseas Wire Transfer', category: 'Other', date: new Date().toISOString() },
    ];

    samples.forEach((s) => addTransaction(s));
    toast.success('Added 3 sample transactions (includes 1 high-risk transfer anomaly)');
  };

  const anomalies = results.filter((r) => r.is_anomaly);
  const safeTransactions = results.filter((r) => !r.is_anomaly);

  return (
    <div className="space-y-6 max-w-6xl mx-auto px-2 sm:px-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 text-white">
            <ShieldAlert size={32} className="text-red-500" />
            <span>Fraud & Anomaly Detector</span>
          </h1>
          <p className="text-xs sm:text-sm text-opti-text-secondary mt-1">
            Isolation Forest ML — detects unusual transaction amounts, sudden balance drops, and velocity spikes.
          </p>
        </div>
        <div className="flex gap-2">
          {transactions.length < 3 && (
            <button
              onClick={seedSampleTransactions}
              className="bg-opti-surface hover:bg-opti-surface/80 border border-opti-border text-xs font-semibold px-4 py-2.5 rounded-xl transition text-white flex items-center gap-1.5 shadow-md"
            >
              <PlusCircle size={16} className="text-opti-accent-cyan" />
              <span>+ Add Test Samples</span>
            </button>
          )}
          <button
            onClick={analyzeFraud}
            disabled={analyzing || transactions.length === 0}
            className="bg-gradient-to-r from-violet-600 to-cyan-600 hover:brightness-110 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition flex items-center gap-2 disabled:opacity-50 shadow-md"
          >
            {analyzing ? <RefreshCw className="animate-spin" size={18} /> : <ShieldAlert size={18} />}
            {analyzing ? 'Running ML Model...' : 'Analyze All Transactions'}
          </button>
        </div>
      </div>

      {/* Threshold Guidance Banner */}
      {transactions.length < 3 && (
        <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-2xl flex items-start gap-3 text-yellow-300 text-xs sm:text-sm shadow-md">
          <Info size={20} className="text-yellow-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-yellow-400">Sample Size Recommendation</div>
            <div className="mt-0.5 leading-relaxed">
              Isolation Forest ML calculates distance matrices across spending patterns and works best with at least 3 transactions ({transactions.length} connected currently). Click <strong>"+ Add Test Samples"</strong> above to seed sample data instantly.
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-opti-border flex flex-col items-center justify-center text-center shadow-lg">
          <div className="text-opti-text-secondary uppercase tracking-widest text-[11px] font-bold mb-1">Total Analyzed</div>
          <div className="text-3xl font-black text-white">{summary?.total ?? (results.length > 0 ? results.length : transactions.length)}</div>
        </div>
        <div className="glass-card p-5 rounded-2xl border border-red-500/30 flex flex-col items-center justify-center text-center shadow-lg">
          <div className="text-opti-text-secondary uppercase tracking-widest text-[11px] font-bold mb-1">Flagged</div>
          <div className="text-3xl font-black text-red-400">{summary?.flagged ?? 0}</div>
        </div>
        <div className="glass-card p-5 rounded-2xl border border-green-500/30 flex flex-col items-center justify-center text-center shadow-lg">
          <div className="text-opti-text-secondary uppercase tracking-widest text-[11px] font-bold mb-1">Safe</div>
          <div className="text-3xl font-black text-green-400">{summary?.safe ?? 0}</div>
        </div>
        <div className="glass-card p-5 rounded-2xl border border-opti-border flex flex-col items-center justify-center text-center shadow-lg">
          <div className="text-opti-text-secondary uppercase tracking-widest text-[11px] font-bold mb-1">Avg Risk Score</div>
          <div className="text-3xl font-black text-yellow-400">
            {summary ? `${Math.round(summary.avg_risk_score * 100)}%` : '—'}
          </div>
        </div>
      </div>

      {/* How it works info */}
      <div className="glass-card p-4 rounded-2xl border border-opti-border flex gap-3 items-start text-xs sm:text-sm">
        <Info size={18} className="text-opti-accent-cyan mt-0.5 shrink-0" />
        <p className="text-opti-text-secondary leading-relaxed">
          <strong className="text-white">How it works:</strong> Your transactions are processed through FastAPI using an{' '}
          <strong className="text-white">Isolation Forest</strong> model. It evaluates amount distributions, balance shifts, and transfer categories. Transactions that are statistically isolated from normal spending are flagged as high risk.
        </p>
      </div>

      {/* Error Alert Box */}
      {apiError && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-3 text-red-300 text-sm shadow-md">
          <AlertTriangle size={20} className="text-red-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-red-400">ML Backend Analysis Error</div>
            <div className="mt-0.5">{apiError}</div>
          </div>
        </div>
      )}

      {/* Flagged Transactions Panel */}
      {anomalies.length > 0 && (
        <div className="glass-card p-6 rounded-2xl border border-red-500/30 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-red-400">
            <AlertTriangle size={20} />
            <span>Flagged Anomalies ({anomalies.length})</span>
          </h2>
          <div className="space-y-3">
            {anomalies.map((r) => (
              <div key={r.id} className="flex items-start justify-between gap-4 bg-red-500/10 border border-red-500/20 rounded-xl p-4 shadow-sm">
                <div>
                  <div className="font-semibold text-white text-sm">{r.merchant || 'Unknown Merchant'}</div>
                  <div className="text-xs text-red-300 mt-1">{r.reason || 'Unusual amount or high-risk transfer pattern'}</div>
                  <div className="text-[10px] text-opti-text-secondary mt-1 uppercase font-mono">{r.category}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-red-400 text-sm">₹{Number(r.amount)?.toLocaleString('en-IN')}</div>
                  <div className="text-xs font-bold text-yellow-400 mt-1">
                    Risk Score: {Math.round(r.risk_score * 100)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Safe Transactions Panel */}
      {safeTransactions.length > 0 && (
        <div className="glass-card p-6 rounded-2xl border border-green-500/20 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-green-400">
            <CheckCircle size={20} />
            <span>Safe Transactions ({safeTransactions.length})</span>
          </h2>
          <div className="space-y-2.5">
            {safeTransactions.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-4 bg-green-500/5 border border-green-500/10 rounded-xl px-4 py-3 text-xs shadow-sm">
                <div>
                  <span className="font-semibold text-white">{r.merchant || 'Unknown Merchant'}</span>
                  <span className="text-[10px] text-opti-text-secondary ml-2 font-mono">({r.category})</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-white">₹{Number(r.amount)?.toLocaleString('en-IN')}</span>
                  <span className="text-xs text-green-400 font-medium ml-3">
                    Risk: {Math.round(r.risk_score * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scatter Plot Map */}
      {results.length > 0 && (
        <div className="glass-card p-6 rounded-2xl border border-opti-border min-h-[380px] shadow-xl">
          <h2 className="text-lg font-bold text-white mb-4">Anomaly Map — Risk Score vs Amount</h2>
          <ResponsiveContainer width="100%" height={280}>
            <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
              <XAxis
                type="number"
                dataKey="risk_score"
                name="Risk Score"
                domain={[0, 1]}
                stroke="#94A3B8"
                fontSize={11}
                label={{ value: 'Risk Score (0 - 1.0)', position: 'insideBottom', offset: -10, fill: '#94A3B8', fontSize: 11 }}
              />
              <YAxis type="number" dataKey="amount" name="Amount (₹)" stroke="#94A3B8" fontSize={11} />
              <ZAxis type="number" range={[100, 100]} />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{ backgroundColor: '#111118', borderColor: 'rgba(255,255,255,0.1)', borderRadius: 10 }}
                formatter={(val: any, name: any) =>
                  name === 'Amount (₹)' ? [`₹${Number(val).toLocaleString('en-IN')}`, name] : [Number(val).toFixed(2), name]
                }
              />
              <Scatter name="Transactions" data={results}>
                {results.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.is_anomaly ? '#ef4444' : '#22c55e'} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          <div className="flex gap-6 mt-2 text-xs text-opti-text-secondary">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> Flagged Anomaly
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-green-500 inline-block" /> Safe Transaction
            </span>
          </div>
        </div>
      )}

      {/* Empty State */}
      {results.length === 0 && !analyzing && (
        <div className="glass-card p-12 rounded-2xl border border-opti-border flex flex-col items-center justify-center text-center text-opti-text-secondary shadow-xl">
          <ShieldAlert size={48} className="mb-4 opacity-30 text-opti-accent-violet" />
          <p className="text-lg font-bold text-white mb-1">No Analysis Run Yet</p>
          <p className="text-xs sm:text-sm text-opti-text-secondary max-w-md">
            {transactions.length === 0
              ? 'Add some transactions first (click "+ Add Test Samples" above or use the floating voice mic).'
              : `Click "Analyze All Transactions" above to execute the Isolation Forest ML model on your ${transactions.length} transaction(s).`}
          </p>
        </div>
      )}
    </div>
  );
}
