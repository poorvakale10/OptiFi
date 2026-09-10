'use client';
import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useStore } from '@/lib/store';
import { useRouter } from 'next/navigation';

export default function FloatingMic() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef<any>(null);
  const timeoutRef = useRef<any>(null);
  const { addTransaction } = useStore();
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-IN';

      recognitionRef.current.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);

        // Auto-submit after silence logic
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
          stopListeningAndProcess(currentTranscript);
        }, 1500);
      };

      recognitionRef.current.onerror = (event: any) => {
        setIsListening(false);
        console.error('Speech recognition error', event.error);
        if(event.error !== 'no-speech') {
           toast.error('Voice recognition error.');
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []);

  const startListening = () => {
    if (!recognitionRef.current) {
      toast.error('Browser does not support Web Speech API');
      return;
    }
    setTranscript('');
    setIsListening(true);
    recognitionRef.current.start();
  };

  const stopListeningAndProcess = async (finalText: string) => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    if (!finalText.trim()) return;

    setIsProcessing(true);
    try {
      const res = await fetch('/api/parse-transaction', {
        method: 'POST',
        body: JSON.stringify({ message: finalText })
      });
      const data = await res.json();
      
      if (data.found && data.amount) {
        toast.custom((t) => (
          <div className="glass-card p-4 flex flex-col gap-3 max-w-sm w-full bg-opti-surface text-white border border-opti-border shadow-2xl">
            <div className="font-semibold text-opti-accent-violet">🧾 Add this transaction?</div>
            <div className="text-sm">₹{data.amount} · {data.merchant || 'Unknown'} · {data.category || 'Other'}</div>
            <div className="flex gap-2 justify-end mt-2">
              <button 
                onClick={() => toast.dismiss(t.id)} 
                className="px-3 py-1 text-sm bg-gray-800 rounded hover:bg-gray-700"
              >
                Dismiss
              </button>
              <button 
                onClick={() => {
                  addTransaction({
                    id: Date.now().toString(),
                    amount: data.amount,
                    merchant: data.merchant || 'Unknown',
                    category: data.category || 'Other',
                    date: new Date().toISOString()
                  });
                  toast.dismiss(t.id);
                  toast.success('Transaction added!');
                }}
                className="px-3 py-1 text-sm bg-gradient-to-r from-opti-accent-violet to-opti-accent-cyan rounded text-white font-medium"
              >
                Add ✓
              </button>
            </div>
          </div>
        ), { duration: 6000 });
      } else {
        // Did not parse cleanly as a transaction, redirect to stock-chat
        router.push(`/stock-chat?q=${encodeURIComponent(finalText)}`);
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to process voice input.');
    } finally {
      setIsProcessing(false);
      setTranscript('');
    }
  };

  const toggleListen = () => {
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
      if (transcript) {
        stopListeningAndProcess(transcript);
      }
    } else {
      startListening();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 flex flex-col items-end z-50">
      {(isListening || transcript || isProcessing) && (
        <div className="mb-4 glass-card px-4 py-3 max-w-sm bg-opti-surface/90 text-sm shadow-xl min-w-48 whitespace-pre-wrap">
          {isProcessing ? (
            <div className="flex items-center gap-2 text-opti-accent-cyan">
              <Loader2 size={16} className="animate-spin" /> Processing AI...
            </div>
          ) : (
             <div className="text-white italic">
               "{transcript || 'Listening...'}"
             </div>
          )}
        </div>
      )}
      <button
        onClick={toggleListen}
        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all
          ${isListening ? 'bg-opti-accent-violet pulse-ring' : 'bg-opti-surface border border-opti-border hover:border-opti-accent-violet'}`}
      >
        {isListening ? <Mic size={24} className="text-white" /> : <MicOff size={24} className="text-opti-text-secondary" />}
      </button>
    </div>
  );
}
