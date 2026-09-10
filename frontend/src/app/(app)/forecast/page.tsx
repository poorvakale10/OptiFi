'use client';
import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { TrendingUp, Activity, Filter } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import toast from 'react-hot-toast';

export default function ForecastPage() {
  const { transactions } = useStore();
  const [forecast, setForecast] = useState<any[]>([]);
  const [analyzing, setAnalyzing] = useState(false);

  const generateForecast = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch('http://localhost:8000/api/forecast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions, days: 30 })
      });
      const data = await res.json();
      if(data.forecast && data.forecast.length > 0) {
         setForecast(data.forecast);
         toast.success('Forecast generated!');
      } else {
         toast.error('Not enough transaction history to build a Prophet model.');
      }
    } catch (e) {
      toast.error('Failed to run ML model. Is backend running?');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <TrendingUp size={32} className="text-opti-accent-cyan" /> Monthly Expense Forecaster
          </h1>
          <p className="text-opti-text-secondary mt-2">Next 30 days predicted via Facebook Prophet Time-Series ML.</p>
        </div>
        <button 
          onClick={generateForecast}
          disabled={analyzing || transactions.length < 3}
          className="bg-opti-accent-cyan hover:brightness-110 text-black font-bold px-6 py-2 rounded-xl transition flex items-center gap-2 disabled:opacity-50"
        >
          {analyzing ? <Activity className="animate-spin" /> : <TrendingUp />}
          {analyzing ? 'Running Prophet...' : 'Generate 30-Day Forecast'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
         <div className="glass-card p-6 flex items-center justify-center text-center">
            {forecast.length > 0 ? (
               <div>
                  <div className="text-opti-text-secondary uppercase tracking-widest text-xs font-bold mb-2">Total Predicted Spend</div>
                  <div className="text-4xl font-black text-opti-accent-cyan">
                     ₹{Math.round(forecast.reduce((a, b) => a + b.yhat, 0)).toLocaleString()}
                  </div>
               </div>
            ) : (
               <div className="text-opti-text-secondary text-sm">Run forecast to see predictions.</div>
            )}
         </div>

         <div className="glass-card p-6 md:col-span-3 min-h-[400px]">
            {forecast.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-opti-text-secondary">
                  <Filter size={48} className="mb-4 opacity-50" />
                  <p>Insufficient Data. You need transactions across at least 3 separate dates.</p>
                  <p className="text-sm mt-2">Tip: Use the voice mic to add some sample expenses.</p>
               </div>
            ) : (
               <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecast} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                     <defs>
                        <linearGradient id="colorYhat" x1="0" y1="0" x2="0" y2="1">
                           <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.8}/>
                           <stop offset="95%" stopColor="#06B6D4" stopOpacity={0}/>
                        </linearGradient>
                     </defs>
                     <XAxis dataKey="ds" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => val.substring(5)} />
                     <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                     <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                     <Tooltip 
                        contentStyle={{ backgroundColor: '#111118', borderColor: 'rgba(255,255,255,0.08)', borderRadius: '8px' }} 
                        formatter={(value: any) => [`₹${Math.round(value)}`, 'Predicted Spend']}
                        labelFormatter={(label) => `Date: ${label}`}
                     />
                     <Area type="monotone" dataKey="yhat" stroke="#06B6D4" strokeWidth={3} fillOpacity={1} fill="url(#colorYhat)" />
                  </AreaChart>
               </ResponsiveContainer>
            )}
         </div>
      </div>
    </div>
  );
}
