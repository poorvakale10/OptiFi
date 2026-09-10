'use client';

import { useStore, Card } from '@/lib/store';
import { CreditCard, Zap, Search, Sparkles, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useState, useTransition, useEffect } from 'react';

const QUICK_MERCHANTS = ['Amazon', 'Swiggy', 'MakeMyTrip', 'Zomato', 'Uber', 'Flipkart'];

interface RecommendationResult {
  card: Card;
  matchType: 'STRONG_MATCH' | 'DEFAULT_FALLBACK';
  rewardText: string;
  matchedCategory: string;
  reasonText: string;
}

export default function RewardsPage() {
  const { cards } = useStore();
  const [merchant, setMerchant] = useState('');
  const [isCalculating, setIsCalculating] = useState(false);
  const [recommendation, setRecommendation] = useState<RecommendationResult | null>(null);

  // Dynamic Merchant Category Resolver and Card Optimizer
  const calculateRecommendation = (input: string): RecommendationResult | null => {
    const term = input.trim().toLowerCase();
    if (term.length < 2) return null;

    // Resolve merchant keywords & categories
    let resolvedKeywords: string[] = [term];
    let resolvedCategory = 'General Spending';

    if (term.includes('amazon') || term.includes('flipkart') || term.includes('myntra') || term.includes('ajio')) {
      resolvedKeywords = ['Amazon', 'Flipkart', 'Shopping', 'Online Shopping'];
      resolvedCategory = 'Shopping & E-Commerce';
    } else if (term.includes('swiggy') || term.includes('zomato') || term.includes('dominos') || term.includes('mcdonald') || term.includes('food')) {
      resolvedKeywords = ['Swiggy', 'Zomato', 'Dining', 'Food'];
      resolvedCategory = 'Food & Dining';
    } else if (term.includes('makemytrip') || term.includes('cleartrip') || term.includes('yatra') || term.includes('indigo') || term.includes('flight') || term.includes('hotel') || term.includes('air india')) {
      resolvedKeywords = ['MakeMyTrip', 'Cleartrip', 'Yatra', 'Flight', 'Hotel', 'Air India', 'Indigo', 'Travel'];
      resolvedCategory = 'Travel & Bookings';
    } else if (term.includes('uber') || term.includes('ola') || term.includes('cab') || term.includes('cult')) {
      resolvedKeywords = ['Uber', 'Cult.fit', 'Transport'];
      resolvedCategory = 'Rides & Fitness';
    } else if (term.includes('bookmyshow') || term.includes('pvr') || term.includes('inox') || term.includes('movie')) {
      resolvedKeywords = ['BookMyShow', 'Entertainment'];
      resolvedCategory = 'Entertainment & Movies';
    }

    let bestCard: Card = cards[0] || {
      id: 'default',
      name: 'Default Cashback Card',
      network: 'Visa',
      last4: '0000',
      rewardStructure: { Other: '1.5% Base Cashback' },
    };

    let highestScore = -1;
    let matchedRewardStr = '1.5% Base Cashback';
    let matchedKeyName = 'Other';
    let isStrongMatch = false;

    // Helper to evaluate numerical value of reward string
    const parseRewardRate = (str: string): number => {
      const matchPct = str.match(/(\d+(?:\.\d+)?)%/);
      if (matchPct) return parseFloat(matchPct[1]);

      const matchMiles = str.match(/(\d+)X/i);
      if (matchMiles) return parseFloat(matchMiles[1]) * 2.0; // 5X Miles ~ 10% value

      return 1.0;
    };

    cards.forEach((card) => {
      Object.entries(card.rewardStructure).forEach(([key, value]) => {
        if (key === 'Other') return;

        const keyLower = key.toLowerCase();
        // Check if key matches merchant name or resolved keywords
        const isMatch =
          term.includes(keyLower) ||
          keyLower.includes(term) ||
          resolvedKeywords.some((kw) => kw.toLowerCase().includes(keyLower) || keyLower.includes(kw.toLowerCase()));

        if (isMatch) {
          const score = parseRewardRate(value);
          if (score > highestScore) {
            highestScore = score;
            bestCard = card;
            matchedRewardStr = value;
            matchedKeyName = key;
            isStrongMatch = true;
          }
        }
      });
    });

    // Fallback if no specific category match was found
    if (!isStrongMatch) {
      // Pick card with highest 'Other' base reward or default to Axis/HDFC
      let bestBaseCard = cards[0];
      let bestBaseRate = 1.0;

      cards.forEach((card) => {
        const baseStr = card.rewardStructure['Other'] || '1%';
        const rate = parseRewardRate(baseStr);
        if (rate > bestBaseRate) {
          bestBaseRate = rate;
          bestBaseCard = card;
        }
      });

      return {
        card: bestBaseCard,
        matchType: 'DEFAULT_FALLBACK',
        rewardText: bestBaseCard.rewardStructure['Other'] || '1.5% Base Cashback',
        matchedCategory: resolvedCategory,
        reasonText: `No specific multiplier match found for "${input}" — showing your best default cashback card.`,
      };
    }

    return {
      card: bestCard,
      matchType: 'STRONG_MATCH',
      rewardText: matchedRewardStr,
      matchedCategory: resolvedCategory,
      reasonText: `Matched ${matchedRewardStr} for ${matchedKeyName} on ${bestCard.name}`,
    };
  };

  // Handle merchant input changes with simulated quick calculation state
  const handleMerchantChange = (value: string) => {
    setMerchant(value);
    if (value.trim().length >= 2) {
      setIsCalculating(true);
      const timer = setTimeout(() => {
        const result = calculateRecommendation(value);
        setRecommendation(result);
        setIsCalculating(false);
      }, 250);
      return () => clearTimeout(timer);
    } else {
      setRecommendation(null);
      setIsCalculating(false);
    }
  };

  const handleChipClick = (m: string) => {
    handleMerchantChange(m);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto px-2 sm:px-4">
      {/* Top Header */}
      <div className="max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 mb-2">
          <CreditCard size={32} className="text-yellow-400" />
          <span>Reward Optimizer</span>
        </h1>
        <p className="text-xs sm:text-sm text-opti-text-secondary">
          Not sure which card to swipe? Enter any merchant name below and we'll analyze your connected card portfolio to select the highest cashback or points card.
        </p>
      </div>

      {/* Input Card */}
      <div className="glass-card p-6 rounded-2xl border border-opti-border space-y-4 max-w-2xl shadow-xl">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-opti-text-secondary mb-2">
            Where are you shopping?
          </label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-opti-text-secondary" size={20} />
            <input
              value={merchant}
              onChange={(e) => handleMerchantChange(e.target.value)}
              placeholder="e.g. Amazon, Swiggy, MakeMyTrip, Uber, Zomato"
              className="w-full bg-opti-bg border border-opti-border rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-yellow-400 transition-colors placeholder:text-opti-text-secondary"
            />
          </div>
        </div>

        {/* Quick Merchant Pill Buttons */}
        <div className="flex items-center gap-2 flex-wrap pt-1">
          <span className="text-xs text-opti-text-secondary font-medium">Quick Test:</span>
          {QUICK_MERCHANTS.map((m) => (
            <button
              key={m}
              onClick={() => handleChipClick(m)}
              className="px-3 py-1 rounded-full text-xs bg-opti-surface/70 hover:bg-opti-surface border border-opti-border hover:border-yellow-400/50 text-opti-text-secondary hover:text-white transition-all shadow-sm"
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Loading Calculation Indicator */}
      {isCalculating && (
        <div className="flex items-center gap-3 p-4 bg-yellow-400/10 border border-yellow-400/30 rounded-2xl max-w-2xl text-yellow-300 text-sm animate-pulse">
          <RefreshCw size={18} className="animate-spin text-yellow-400 flex-shrink-0" />
          <span>Analyzing portfolio rewards & calculating optimal card swipe...</span>
        </div>
      )}

      {/* Recommendation Results Card */}
      {!isCalculating && recommendation && (
        <div className="mt-6 max-w-2xl space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2 text-white">
            <Zap className="text-yellow-400" size={22} />
            <span>Recommended Card</span>
          </h2>

          <div
            className={`glass-card p-6 rounded-2xl border transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 shadow-2xl ${
              recommendation.matchType === 'STRONG_MATCH'
                ? 'border-yellow-400/50 bg-gradient-to-tr from-yellow-950/20 via-opti-surface/90 to-transparent'
                : 'border-opti-border bg-opti-surface/80'
            }`}
          >
            <div className="space-y-3 flex-1">
              {/* Badge */}
              <div className="flex items-center gap-2">
                {recommendation.matchType === 'STRONG_MATCH' ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-500/20 border border-green-500/40 text-green-400 flex items-center gap-1.5 shadow-sm">
                    <CheckCircle2 size={13} /> High-Value Match ({recommendation.matchedCategory})
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-opti-surface border border-opti-border text-opti-text-secondary flex items-center gap-1.5 shadow-sm">
                    <AlertCircle size={13} /> Default Base Reward Card
                  </span>
                )}
              </div>

              {/* Card Details */}
              <div>
                <div className="text-xs text-opti-text-secondary font-medium">
                  {recommendation.card.network} · ending in {recommendation.card.last4}
                </div>
                <div className="text-2xl font-bold text-white mt-0.5">{recommendation.card.name}</div>
              </div>

              {/* Match Rate Highlight */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-yellow-400/10 border border-yellow-400/30 text-yellow-300 font-bold text-sm shadow-sm">
                <Sparkles size={16} className="text-yellow-400" />
                <span>Benefit: {recommendation.rewardText}</span>
              </div>

              <p className="text-xs text-opti-text-secondary">{recommendation.reasonText}</p>
            </div>

            {/* Visual Credit Card Graphic */}
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-yellow-500/20 to-violet-500/20 border border-yellow-400/30 flex items-center justify-center text-yellow-400 flex-shrink-0 shadow-lg">
              <CreditCard size={32} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
