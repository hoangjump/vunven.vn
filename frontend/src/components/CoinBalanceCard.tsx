'use client';

import { useState, useEffect } from 'react';
import { coinsService, CoinBalance } from '@/lib/api';
import { Coins } from 'lucide-react';
import { BalanceDisplay } from '@/components/ui/balance-display';

interface CoinBalanceCardProps {
  className?: string;
  showActions?: boolean;
  compact?: boolean;
}

export default function CoinBalanceCard({
  className = '',
  showActions = true,
  compact = false,
}: CoinBalanceCardProps) {
  const [balance, setBalance] = useState<CoinBalance | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBalance() {
      try {
        const data = await coinsService.getBalance();
        setBalance(data);
      } catch (error) {
        console.error('Failed to fetch coin balance:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchBalance();
  }, []);

  if (loading) {
    return (
      <div className={`flex flex-col items-center py-section text-center ${className}`}>
        <span className="text-rating-display text-ink tabular-nums animate-pulse">...</span>
        <p className="mt-1 text-display-sm text-ink">hạt gạo</p>
      </div>
    );
  }

  if (!balance) return null;

  const formatCoins = (coins: number) => {
    if (coins >= 1000000) {
      return `${(coins / 1000000).toFixed(1)}M`;
    }
    if (coins >= 1000) {
      return `${(coins / 1000).toFixed(1)}K`;
    }
    return coins.toLocaleString();
  };

  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Coins className="h-5 w-5 text-vv-orange" />
        <span className="text-caption font-semibold text-vv-orange">
          {formatCoins(balance.coinBalance)} hạt gạo
        </span>
      </div>
    );
  }

  return (
    <BalanceDisplay
      amount={balance.coinBalance}
      pendingAmount={balance.pendingCoins}
      unit="hạt gạo"
      className={className}
    />
  );
}
