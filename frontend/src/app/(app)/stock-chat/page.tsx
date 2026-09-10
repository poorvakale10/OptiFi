'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Trash2, LineChart, Sparkles, RefreshCw, ArrowUpRight, TrendingUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const QUICK_PROMPTS = [
  "How is TCS doing this week?",
  "Compare INFY vs WIPRO performance",
  "What is the RSI of RELIANCE?",
  "Is NVDA overbought right now?",
  "Explain TATAMOTORS moving averages",
];

export default function StockChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Session ID on client side
  useEffect(() => {
    const existingSession = localStorage.getItem('optifi_stock_chat_session');
    if (existingSession) {
      setSessionId(existingSession);
    } else {
      const newId = 'session_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now();
      localStorage.setItem('optifi_stock_chat_session', newId);
      setSessionId(newId);
    }
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (text: string) => {
    const messageText = text.trim();
    if (!messageText || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Determine backend URL (env variable or localhost fallback)
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
      
      const response = await fetch(`${backendUrl}/api/stock-chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          session_id: sessionId,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data.session_id && data.session_id !== sessionId) {
        setSessionId(data.session_id);
        localStorage.setItem('optifi_stock_chat_session', data.session_id);
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.reply || 'No response received from agent.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error('Stock Chat Error:', err);
      toast.error('Failed to communicate with Stock Chat Assistant.');
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '⚠️ **Connection Error**: Unable to reach OptiFi Stock Chat backend. Please make sure the FastAPI server is running on `http://localhost:8000`.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = async () => {
    if (messages.length === 0) return;

    // Reset Local State
    setMessages([]);

    // Call Backend to clear server-side session store
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
      await fetch(`${backendUrl}/api/stock-chat/clear`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId }),
      });
      toast.success('Chat history cleared');
    } catch (e) {
      console.warn('Could not clear backend session:', e);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] max-w-6xl mx-auto px-2 sm:px-4">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-4 border-b border-opti-border/60 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2.5">
              <LineChart className="text-opti-accent-cyan" size={28} />
              <span>Stock Chat Assistant</span>
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-opti-accent-violet/20 border border-opti-accent-violet/40 text-opti-accent-violet flex items-center gap-1">
              <Sparkles size={12} /> Gemini Powered
            </span>
          </div>
          <p className="text-xs sm:text-sm text-opti-text-secondary mt-1">
            Real-time stock Q&A grounded in live Yahoo Finance data, technical indicators (RSI, MA), and fundamentals.
          </p>
        </div>

        {/* Clear Chat Button */}
        {messages.length > 0 && (
          <button
            onClick={handleClearChat}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-400 hover:text-white bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-xl transition-all shadow-sm"
            title="Clear chat and server session"
          >
            <Trash2 size={15} />
            <span className="hidden sm:inline">Clear Chat</span>
          </button>
        )}
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 glass-card overflow-y-auto mb-4 p-4 sm:p-6 rounded-2xl border border-opti-border flex flex-col gap-6 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 my-auto">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-violet-500/20 border border-opti-accent-cyan/30 flex items-center justify-center text-opti-accent-cyan mb-4 shadow-lg shadow-cyan-500/10">
              <TrendingUp size={36} />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mb-2 text-white">Ask anything about any Stock</h2>
            <p className="text-sm text-opti-text-secondary max-w-md mb-6">
              Ask questions about prices, technical indicators (RSI, 7-day MA, 30-day MA), comparisons, or market trends for Indian and global equities.
            </p>

            {/* Quick Prompt Pills */}
            <div className="flex flex-wrap gap-2 justify-center max-w-2xl">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="group flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm bg-opti-surface/70 hover:bg-opti-surface border border-opti-border hover:border-opti-accent-cyan/50 text-opti-text-secondary hover:text-white rounded-xl transition-all text-left shadow-sm"
                >
                  <span>{prompt}</span>
                  <ArrowUpRight size={14} className="text-opti-accent-cyan opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 sm:gap-4 max-w-4xl ${
                m.role === 'user' ? 'ml-auto flex-row-reverse' : ''
              }`}
            >
              {/* Avatar */}
              {m.role === 'assistant' ? (
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-violet-600 flex-shrink-0 flex items-center justify-center text-white shadow-md">
                  <Bot size={18} />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-full bg-opti-surface border border-opti-border flex-shrink-0 flex items-center justify-center text-opti-text-secondary shadow-md">
                  <User size={18} />
                </div>
              )}

              {/* Bubble */}
              <div className="flex flex-col gap-1 max-w-[85%] sm:max-w-[80%]">
                <div
                  className={`p-4 rounded-2xl ${
                    m.role === 'user'
                      ? 'bg-opti-accent-violet/30 border border-opti-accent-violet/40 text-white rounded-tr-none'
                      : 'bg-opti-surface/80 border border-opti-border text-white rounded-tl-none shadow-md'
                  }`}
                >
                  <div className="prose prose-invert max-w-none text-xs sm:text-sm leading-relaxed">
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  </div>
                </div>

                <span
                  className={`text-[10px] text-opti-text-secondary px-1 ${
                    m.role === 'user' ? 'text-right' : 'text-left'
                  }`}
                >
                  {m.timestamp}
                </span>
              </div>
            </div>
          ))
        )}

        {/* Loading / Typing Indicator */}
        {isLoading && (
          <div className="flex items-center gap-3 text-opti-accent-cyan text-xs sm:text-sm ml-2 sm:ml-12 p-3 bg-opti-surface/40 border border-opti-border/50 rounded-2xl max-w-md animate-pulse">
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-500 to-violet-600 flex items-center justify-center text-white flex-shrink-0">
              <RefreshCw size={14} className="animate-spin" />
            </div>
            <div className="flex flex-col">
              <span className="font-medium text-white">Fetching live market data & analyzing...</span>
              <span className="text-[11px] text-opti-text-secondary">Consulting Gemini AI equity agent</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          className="flex-1 rounded-xl bg-opti-surface border border-opti-border px-4 py-3 text-sm text-white placeholder:text-opti-text-secondary focus:outline-none focus:border-opti-accent-cyan transition-colors"
          placeholder="Ask about any stock ticker or market trend (e.g. 'How is TCS doing today?')"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="bg-gradient-to-r from-cyan-600 to-violet-600 text-white px-5 py-3 rounded-xl font-medium hover:brightness-110 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-md"
        >
          <Send size={18} />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
