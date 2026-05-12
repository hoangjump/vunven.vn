'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { coinsService, CoinBalance } from '@/lib/api';
import { Coins, ArrowUpRight, Target, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Counter from '@/components/animata/text/counter';
import Link from 'next/link';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface CoinBalanceCardProps {
  className?: string;
  showActions?: boolean;
  compact?: boolean;
}

export default function CoinBalanceCard({ 
  className = '', 
  showActions = true,
  compact = false 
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
      <Card className={`bg-gradient-to-br from-amber-500 to-orange-600 text-white ${className}`}>
        <CardHeader className="pb-2">
          <CardDescription className="text-white/70">Hạt gạo có thể gom</CardDescription>
          <CardTitle className="text-3xl font-bold">
            <span className="animate-pulse">...</span>
          </CardTitle>
        </CardHeader>
      </Card>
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
        <Coins className="h-5 w-5 text-amber-500" />
        <span className="font-semibold text-amber-600">
          {formatCoins(balance.coinBalance)} hạt gạo
        </span>
      </div>
    );
  }

  return (
    <Card className={`bg-gradient-to-br from-amber-500 to-orange-600 text-white overflow-hidden relative ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 animate-shimmer" />
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardDescription className="text-white/80 flex items-center gap-2">
            <Coins className="h-4 w-4" />
            Hạt gạo có thể gom
          </CardDescription>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-white/60 hover:text-white transition-colors">
                  <Info className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-1 text-sm">
                  <p>Hạt gạo là đơn vị thưởng của Vun Vén</p>
                  <p>• Đổi thưởng: 1 hạt gạo = {balance.config.withdrawRate.toLocaleString()}đ</p>
                  <p>• Đổi voucher: 1 hạt gạo = {balance.config.voucherRate.toLocaleString()}đ</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Đổi voucher giá trị hơn đổi thưởng ~{Math.round((balance.config.voucherRate / balance.config.withdrawRate - 1) * 100)}%
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <CardTitle className="text-4xl font-bold flex items-baseline gap-2">
          <Counter 
            targetValue={balance.coinBalance} 
            format="number"
            className="text-4xl font-bold"
          />
          <span className="text-2xl">hạt gạo</span>
        </CardTitle>
        <p className="text-sm text-white/70 mt-1">
          Có thể gom vào hũ hoặc đổi thưởng · ≈ {balance.vndEquivalent.toLocaleString()}đ
        </p>
      </CardHeader>
      
      {showActions && (
        <CardContent className="flex gap-2">
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/rewards">
                <Target className="mr-2 h-4 w-4" />
                Gom vào hũ
              </Link>
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button 
              variant="outline" 
              size="sm" 
              asChild
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <Link href="/doi-thuong">
                <ArrowUpRight className="mr-2 h-4 w-4" />
                Đổi thưởng
              </Link>
            </Button>
          </motion.div>
        </CardContent>
      )}
    </Card>
  );
}
