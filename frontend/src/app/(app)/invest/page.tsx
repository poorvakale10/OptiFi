'use client';

import { useState } from 'react';
import { LineChart, Search, TrendingUp, TrendingDown, Newspaper, AlertCircle, Sparkles, Activity } from 'lucide-react';
import toast from 'react-hot-toast';

const QUICK_TICKERS = ["JFS.NS", "INFY.NS", "RELIANCE.NS", "TSLA", "NVDA"];

export default function InvestPage() {
  const [ticker, setTicker] = useState('');
  const [result, setResult] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const runAnalysis = async (tickerToAnalyze: string) => {
    const symbol = tickerToAnalyze.trim().toUpperCase();
    if (!symbol) return;

    setAnalyzing(true);
    setResult(null);
    setErrorMessage(null);

    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
      const res = await fetch(`${backendUrl}/api/invest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticker: symbol }),
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP status ${res.status}`);
      }

      const data = await res.json();

      if (data.error) {
        setErrorMessage(data.error);
        toast.error(data.error);
      } else {
        setResult(data);
        toast.success(`Analysis complete for ${data.display_name || data.ticker}`);
      }
    } catch (e: any) {
      console.error('Invest Predictor Error:', e);
      const errText = 'Failed to connect to ML backend. Please ensure the server is running on port 8000.';
      setErrorMessage(errText);
      toast.error(errText);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runAnalysis(ticker);
  };

  const handleChipClick = (t: string) => {
    setTicker(t);
    runAnalysis(t);
  };

  const getCurrencySymbol = (curr: string) => {
    if (curr === 'INR') return '₹';
    if (curr === 'USD') return '$';
    return '₹';
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto px-2 sm:px-4">
      {/* Top Header */}
      <div className="max-w-3xl">
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 mb-2">
          <LineChart size={32} className="text-opti-accent-cyan" />
          <span>Investment Predictor</span>
        </h1>
        <p className="text-xs sm:text-sm text-opti-text-secondary">
          Enter any stock ticker (e.g., <code className="text-opti-accent-cyan">JFS.NS</code>, <code className="text-opti-accent-cyan">INFY.NS</code>, <code className="text-opti-accent-cyan">TSLA</code>). Our statistical trend engine projects 30-day return forecasts and technical sentiment.
        </p>
      </div>

      {/* Input Form & Quick Chips */}
      <div className="space-y-3 max-w-2xl">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-opti-text-secondary" size={20} />
            <input
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
              placeholder="Enter Stock Ticker (e.g. JFS.NS, INFY.NS, TSLA)"
              className="w-full bg-opti-surface border border-opti-border rounded-xl pl-12 pr-4 py-3 text-sm text-white placeholder:text-opti-text-secondary focus:outline-none focus:border-opti-accent-cyan transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={analyzing || !ticker.trim()}
            className="bg-gradient-to-r from-cyan-600 to-blue-600 px-6 py-3 rounded-xl font-bold text-white text-sm hover:brightness-110 transition disabled:opacity-50 shadow-md flex items-center gap-2"
          >
            {analyzing ? (
              <>
                <Activity size={18} className="animate-spin" />
                <span>Analyzing...</span>
              </>
            ) : (
              'Analyze'
            )}
          </button>
        </form>

        {/* Quick Ticker Chips */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-opti-text-secondary font-medium">Try Tickers:</span>
          {QUICK_TICKERS.map((t) => (
            <button
              key={t}
              onClick={() => handleChipClick(t)}
              className="px-3 py-1 rounded-full text-xs bg-opti-surface/70 hover:bg-opti-surface border border-opti-border hover:border-opti-accent-cyan/50 text-opti-text-secondary hover:text-white transition-all shadow-sm"
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Error Alert Box */}
      {errorMessage && (
        <div className="max-w-2xl p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-start gap-3 text-red-300 text-sm shadow-md">
          <AlertCircle size={20} className="text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-red-400">Stock Search Error</div>
            <div className="mt-0.5">{errorMessage}</div>
          </div>
        </div>
      )}

      {/* Analysis Results Display */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          {/* Price Prediction Card */}
          <div className="glass-card p-6 rounded-2xl border border-opti-border flex flex-col justify-between shadow-xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-opti-border">
                <div>
                  <span className="text-xs text-opti-text-secondary uppercase tracking-wider font-semibold">Stock Symbol</span>
                  <h3 className="font-bold text-2xl text-white mt-0.5">{result.display_name || result.ticker}</h3>
                  <span className="text-xs text-opti-accent-cyan font-mono">{result.ticker}</span>
                </div>

                {/* Recommendation Signal Badge */}
                <div
                  className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wider shadow-md border ${
                    result.recommendation === 'BUY'
                      ? 'bg-green-500/20 border-green-500/40 text-green-400'
                      : result.recommendation === 'SELL'
                      ? 'bg-red-500/20 border-red-500/40 text-red-400'
                      : 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400'
                  }`}
                >
                  SIGNAL: {result.recommendation}
                </div>
              </div>

              {/* Price Details */}
              <div className="flex flex-col gap-4 py-6">
                <div className="flex justify-between items-center pb-3 border-b border-white/10 text-sm">
                  <span className="text-opti-text-secondary">Current Price</span>
                  <span className="font-bold text-xl text-white">
                    {getCurrencySymbol(result.currency)}{result.current_price.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-white/10 text-sm">
                  <span className="text-opti-text-secondary">30-Day Projected Price</span>
                  <span className="font-bold text-xl text-yellow-400">
                    {getCurrencySymbol(result.currency)}{result.predicted_30_day_price.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between items-center pb-3 border-b border-white/10 text-sm">
                  <span className="text-opti-text-secondary">Expected 30-Day Return</span>
                  <span
                    className={`font-bold text-xl flex gap-1 items-center ${
                      result.predicted_return_percentage >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    {result.predicted_return_percentage >= 0 ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
                    {result.predicted_return_percentage >= 0 ? '+' : ''}
                    {result.predicted_return_percentage.toFixed(2)}%
                  </span>
                </div>

                {/* Technical Indicators Row */}
                <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                  <div className="bg-opti-surface/50 p-2.5 rounded-xl border border-opti-border">
                    <div className="text-[10px] uppercase text-opti-text-secondary font-semibold">14-Day RSI</div>
                    <div className="text-sm font-bold text-white mt-1">{result.rsi}</div>
                  </div>
                  <div className="bg-opti-surface/50 p-2.5 rounded-xl border border-opti-border">
                    <div className="text-[10px] uppercase text-opti-text-secondary font-semibold">7-Day MA</div>
                    <div className="text-sm font-bold text-white mt-1">{getCurrencySymbol(result.currency)}{result.ma7}</div>
                  </div>
                  <div className="bg-opti-surface/50 p-2.5 rounded-xl border border-opti-border">
                    <div className="text-[10px] uppercase text-opti-text-secondary font-semibold">30-Day MA</div>
                    <div className="text-sm font-bold text-white mt-1">{getCurrencySymbol(result.currency)}{result.ma30}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-opti-text-secondary italic pt-2 border-t border-white/5">
              Confidence Score: {(result.confidence * 100).toFixed(0)}% · Statistically weighted MA crossover & RSI calculation
            </div>
          </div>

          {/* FinBERT Sentiment Analysis Card */}
          <div className="glass-card p-6 rounded-2xl border border-opti-border flex flex-col justify-between shadow-xl">
            <div>
              <h3 className="font-bold text-xl mb-4 flex items-center gap-2 text-white">
                <Newspaper size={20} className="text-opti-accent-violet" />
                <span>FinBERT Sentiment Analysis</span>
              </h3>

              {result.headlines && result.headlines.length > 0 ? (
                <div className="space-y-3">
                  {result.headlines.map((headline: string, i: number) => {
                    const sentiment = result.sentiment_analysis?.[i]?.label || 'NEUTRAL';
                    return (
                      <div
                        key={i}
                        className="bg-black/30 p-3.5 rounded-xl border border-white/10 text-xs sm:text-sm flex justify-between items-start gap-4 shadow-sm"
                      >
                        <span className="text-gray-200 leading-snug">{headline}</span>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase whitespace-nowrap border ${
                            sentiment === 'POSITIVE'
                              ? 'bg-green-500/20 border-green-500/30 text-green-400'
                              : sentiment === 'NEGATIVE'
                              ? 'bg-red-500/20 border-red-500/30 text-red-400'
                              : 'bg-opti-surface border-opti-border text-opti-accent-violet'
                          }`}
                        >
                          {sentiment}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-opti-text-secondary italic text-sm">No sentiment data available for this ticker.</div>
              )}
            </div>

            <div className="text-[11px] text-opti-text-secondary italic pt-4 mt-4 border-t border-white/5 flex items-center gap-1">
              <Sparkles size={12} className="text-opti-accent-violet" /> News sentiment analyzed via FinBERT NLP model pipeline.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
