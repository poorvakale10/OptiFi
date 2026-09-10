'use client';
import { motion } from 'framer-motion';
import { ArrowRight, Bot, Target, ShieldAlert, LineChart, Banknote } from 'lucide-react';
import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <nav className="flex items-center justify-between p-6 px-10 border-b border-opti-border backdrop-blur-md sticky top-0 z-50">
        <div className="font-bold text-2xl tracking-tighter gradient-text">OptiFi</div>
        <div className="flex gap-4">
          <Link href="/dashboard" className="px-5 py-2 rounded-full bg-white text-black font-semibold hover:bg-gray-200 transition-colors">
            Sign In
          </Link>
        </div>
      </nav>

      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 mt-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl"
        >
          <h1 className="text-6xl md:text-8xl font-black mb-6 tracking-tight leading-tight">
            Your money, <br />
            <span className="gradient-text">finally intelligent.</span>
          </h1>
          <p className="text-xl md:text-2xl text-opti-text-secondary mb-10 max-w-2xl mx-auto">
            Meet OptiFi: A chat-first AI personal finance co-pilot powered by Gemini. Track spending, predict expenses, and optimize rewards with voice.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/dashboard">
              <button className="px-8 py-4 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white font-bold text-lg hover:scale-105 transition-transform flex items-center gap-2">
                Start for free <ArrowRight size={20} />
              </button>
            </Link>
          </div>
        </motion.div>

        <motion.div 
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-32 max-w-6xl mx-auto px-6 pb-32"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ staggerChildren: 0.2 }}
        >
          {[
            { icon: <Bot size={32} className="text-opti-accent-violet"/>, title: "AI Chat-First", desc: "Interact naturally using voice or text. Your data, analyzed instantly by Gemini." },
            { icon: <LineChart size={32} className="text-opti-accent-cyan"/>, title: "ML Expense Forecast", desc: "Facebook Prophet models predict your next 30 days of spending with high accuracy." },
            { icon: <ShieldAlert size={32} className="text-red-500"/>, title: "UPI Fraud Detection", desc: "Isolation Forest anomaly detection algorithms flag unusual transactions in real-time." },
            { icon: <Target size={32} className="text-green-400"/>, title: "Smart Goals & SIP", desc: "Set financial goals and let AI optimize your compound interest pathways." },
            { icon: <Banknote size={32} className="text-yellow-400"/>, title: "Reward Optimizer", desc: "Never guess which credit card to use again. Exact cashback math at checkout." },
            { icon: <ArrowRight size={32} className="text-blue-400"/>, title: "Voice Native", desc: "Integrated Web Speech API lets you log expenses while walking." }
          ].map((feature, i) => (
            <motion.div 
              key={i}
              whileHover={{ y: -5 }}
              className="glass-card p-8 text-left"
            >
              <div className="mb-4">{feature.icon}</div>
              <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
              <p className="text-opti-text-secondary">{feature.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
