'use client';
import { useStore } from '@/lib/store';
import { Target, Plus } from 'lucide-react';
import { useState } from 'react';

export default function GoalsPage() {
  const { goals, addGoal } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [newGoal, setNewGoal] = useState({ name: '', current: '', target: '', date: '' });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addGoal({
      id: Date.now().toString(),
      name: newGoal.name,
      currentAmount: Number(newGoal.current),
      targetAmount: Number(newGoal.target),
      deadline: newGoal.date
    });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Target size={32} className="text-opti-accent-violet" /> Financial Goals
          </h1>
          <p className="text-opti-text-secondary mt-2">Track and manage your savings milestones.</p>
        </div>
        <button 
          onClick={() => setShowAdd(true)}
          className="bg-opti-surface border border-opti-border hover:border-opti-accent-violet text-white px-4 py-2 rounded-xl transition flex items-center gap-2"
        >
          <Plus size={16} /> New Goal
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="glass-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl border-opti-accent-violet/50">
          <input required placeholder="Goal Name (e.g. Vacation)" className="bg-opti-bg border border-opti-border rounded-xl px-4 py-2 text-white" value={newGoal.name} onChange={e => setNewGoal({...newGoal, name: e.target.value})} />
          <input required type="date" className="bg-opti-bg border border-opti-border rounded-xl px-4 py-2 text-white" value={newGoal.date} onChange={e => setNewGoal({...newGoal, date: e.target.value})} />
          <input required type="number" placeholder="Current Saved (₹)" className="bg-opti-bg border border-opti-border rounded-xl px-4 py-2 text-white" value={newGoal.current} onChange={e => setNewGoal({...newGoal, current: e.target.value})} />
          <input required type="number" placeholder="Target Amount (₹)" className="bg-opti-bg border border-opti-border rounded-xl px-4 py-2 text-white" value={newGoal.target} onChange={e => setNewGoal({...newGoal, target: e.target.value})} />
          <div className="md:col-span-2 flex justify-end gap-2 mt-2">
             <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 hover:bg-opti-bg rounded-xl">Cancel</button>
             <button type="submit" className="bg-opti-accent-violet px-6 py-2 rounded-xl">Save Goal</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {goals.map(goal => {
          const progress = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
          return (
            <div key={goal.id} className="glass-card p-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 h-1 bg-opti-surface w-full">
                 <div className="h-full bg-gradient-to-r from-opti-accent-violet to-opti-accent-cyan" style={{ width: `${progress}%` }}></div>
              </div>
              <div className="flex justify-between items-start mb-4 mt-2">
                <div>
                  <h3 className="font-bold text-xl">{goal.name}</h3>
                  <div className="text-sm text-opti-text-secondary">Target: {new Date(goal.deadline).toLocaleDateString()}</div>
                </div>
                <div className="text-2xl font-bold bg-opti-surface px-3 py-1 rounded-xl">
                  {progress}%
                </div>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-opti-text-secondary">Saved: <span className="text-white">₹{goal.currentAmount.toLocaleString()}</span></span>
                <span className="text-opti-text-secondary">Goal: <span className="text-white">₹{goal.targetAmount.toLocaleString()}</span></span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
}
