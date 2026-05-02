'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import { coinsService, rewardsService, Reward, RewardRedemption, CoinBalance } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import CoinBalanceCard from '@/components/CoinBalanceCard';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Gift, 
  Coins, 
  ShoppingBag, 
  Ticket, 
  CreditCard,
  Package,
  Sparkles,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';

const typeIcons: Record<string, React.ReactNode> = {
  voucher_shopee: <Ticket className="h-5 w-5" />,
  voucher_lazada: <Ticket className="h-5 w-5" />,
  voucher_tiki: <Ticket className="h-5 w-5" />,
  voucher_grab: <Ticket className="h-5 w-5" />,
  phone_card: <CreditCard className="h-5 w-5" />,
  gift: <Package className="h-5 w-5" />,
  lucky_draw: <Sparkles className="h-5 w-5" />,
};

const typeLabels: Record<string, string> = {
  voucher_shopee: 'Voucher Shopee',
  voucher_lazada: 'Voucher Lazada',
  voucher_tiki: 'Voucher Tiki',
  voucher_grab: 'Voucher Grab',
  phone_card: 'Thẻ điện thoại',
  gift: 'Quà tặng',
  lucky_draw: 'Quay số',
};

const statusIcons: Record<string, React.ReactNode> = {
  pending: <Clock className="h-4 w-4 text-yellow-500" />,
  processing: <Clock className="h-4 w-4 text-blue-500" />,
  delivered: <CheckCircle className="h-4 w-4 text-green-500" />,
  cancelled: <XCircle className="h-4 w-4 text-red-500" />,
  expired: <XCircle className="h-4 w-4 text-gray-500" />,
};

const statusLabels: Record<string, string> = {
  pending: 'Đang xử lý',
  processing: 'Đang giao',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
  expired: 'Hết hạn',
};

export default function RewardsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  
  const [balance, setBalance] = useState<CoinBalance | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [redemptions, setRedemptions] = useState<RewardRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemResult, setRedeemResult] = useState<{
    success: boolean;
    voucherCode?: string;
    message?: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeTab, setActiveTab] = useState('rewards');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    async function fetchData() {
      if (!isAuthenticated) return;
      
      try {
        const [balanceData, rewardsData, redemptionsData] = await Promise.all([
          coinsService.getBalance(),
          rewardsService.getAvailable({ limit: 50 }),
          rewardsService.getMyRedemptions({ limit: 20 }),
        ]);
        
        setBalance(balanceData);
        setRewards(rewardsData.rewards);
        setRedemptions(redemptionsData.redemptions);
      } catch (error) {
        console.error('Failed to fetch rewards data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [isAuthenticated]);

  const handleRedeem = async () => {
    if (!selectedReward || !balance) return;
    
    setRedeeming(true);
    try {
      const result = await rewardsService.redeem(selectedReward.id);
      
      setRedeemResult({
        success: true,
        voucherCode: result.redemption.voucherCode,
        message: `Đổi thành công ${result.coinSpent} hạt gạo → ${selectedReward.name}`,
      });
      
      // Refresh balance and redemptions
      const [newBalance, newRedemptions] = await Promise.all([
        coinsService.getBalance(),
        rewardsService.getMyRedemptions({ limit: 20 }),
      ]);
      setBalance(newBalance);
      setRedemptions(newRedemptions.redemptions);
      
    } catch (error: any) {
      setRedeemResult({
        success: false,
        message: error?.response?.data?.message || 'Đổi quà thất bại. Vui lòng thử lại.',
      });
    } finally {
      setRedeeming(false);
    }
  };

  const copyVoucherCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const closeDialog = () => {
    setSelectedReward(null);
    setRedeemResult(null);
  };

  if (authLoading || loading) {
    return (
      <div className="container max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-3 mb-2">
          <Gift className="h-8 w-8 text-amber-500" />
          Đổi hạt gạo lấy quà
        </h1>
        <p className="text-muted-foreground">
          Sử dụng hạt gạo tích lũy để đổi voucher, gift card và nhiều ưu đãi hấp dẫn
        </p>
      </div>

      {/* Balance Card */}
      <div className="mb-8">
        <CoinBalanceCard showActions={false} />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="rewards" className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4" />
            Quà tặng ({rewards.length})
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Lịch sử đổi ({redemptions.length})
          </TabsTrigger>
        </TabsList>

        {/* Rewards Tab */}
        <TabsContent value="rewards">
          {rewards.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Gift className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Chưa có quà tặng khả dụng</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {rewards.map((reward, index) => {
                  const canAfford = balance && balance.coinBalance >= reward.coinCost;
                  const isOutOfStock = reward.stock === 0;
                  
                  return (
                    <motion.div
                      key={reward.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card 
                        className={`overflow-hidden transition-all duration-300 ${
                          canAfford && !isOutOfStock 
                            ? 'hover:shadow-lg hover:border-amber-500/50 cursor-pointer' 
                            : 'opacity-60'
                        }`}
                        onClick={() => canAfford && !isOutOfStock && setSelectedReward(reward)}
                      >
                        {reward.imageUrl && (
                          <div className="aspect-video bg-muted relative overflow-hidden">
                            <img 
                              src={reward.imageUrl} 
                              alt={reward.name}
                              className="object-cover w-full h-full"
                            />
                            <Badge 
                              className="absolute top-2 right-2"
                              variant={reward.type.startsWith('voucher_') ? 'default' : 'secondary'}
                            >
                              {typeIcons[reward.type]}
                              <span className="ml-1">{typeLabels[reward.type]}</span>
                            </Badge>
                          </div>
                        )}
                        
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <CardTitle className="text-lg line-clamp-2">
                              {reward.name}
                            </CardTitle>
                            {!reward.imageUrl && (
                              <Badge variant="outline">
                                {typeLabels[reward.type]}
                              </Badge>
                            )}
                          </div>
                          {reward.description && (
                            <CardDescription className="line-clamp-2">
                              {reward.description}
                            </CardDescription>
                          )}
                        </CardHeader>
                        
                        <CardContent>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-amber-600 font-semibold">
                              <Coins className="h-5 w-5" />
                              {reward.coinCost.toLocaleString()} hạt gạo
                            </div>
                            <span className="text-sm text-muted-foreground">
                              ≈ {Number(reward.vndValue).toLocaleString()}đ
                            </span>
                          </div>
                          
                          {isOutOfStock && (
                            <Badge variant="destructive" className="mt-2">
                              Hết hàng
                            </Badge>
                          )}
                          
                          {reward.stock > 0 && reward.stock <= 10 && (
                            <Badge variant="outline" className="mt-2 text-orange-600 border-orange-300">
                              Còn {reward.stock}
                            </Badge>
                          )}
                        </CardContent>
                        
                        <CardFooter>
                          <Button 
                            className="w-full"
                            disabled={!canAfford || isOutOfStock}
                            variant={canAfford && !isOutOfStock ? 'default' : 'outline'}
                          >
                            {isOutOfStock 
                              ? 'Hết hàng' 
                              : canAfford 
                                ? 'Đổi ngay' 
                                : `Cần thêm ${(reward.coinCost - (balance?.coinBalance || 0)).toLocaleString()} hạt gạo`
                            }
                          </Button>
                        </CardFooter>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history">
          {redemptions.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Clock className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Chưa có lịch sử đổi quà</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {redemptions.map((redemption) => (
                <Card key={redemption.id}>
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4">
                      {statusIcons[redemption.status]}
                      <div>
                        <p className="font-medium">
                          Đổi {redemption.coinSpent.toLocaleString()} hạt gạo
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(redemption.createdAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {redemption.voucherCode && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyVoucherCode(redemption.voucherCode!)}
                          className="font-mono"
                        >
                          {redemption.voucherCode}
                          <Copy className="ml-2 h-4 w-4" />
                        </Button>
                      )}
                      <Badge variant={redemption.status === 'delivered' ? 'default' : 'outline'}>
                        {statusLabels[redemption.status]}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Redeem Dialog */}
      <Dialog open={!!selectedReward} onOpenChange={() => !redeeming && closeDialog()}>
        <DialogContent>
          {redeemResult ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {redeemResult.success ? (
                    <>
                      <CheckCircle className="h-6 w-6 text-green-500" />
                      Đổi quà thành công!
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-6 w-6 text-red-500" />
                      Đổi quà thất bại
                    </>
                  )}
                </DialogTitle>
                <DialogDescription>{redeemResult.message}</DialogDescription>
              </DialogHeader>
              
              {redeemResult.voucherCode && (
                <div className="bg-muted rounded-lg p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-2">Mã voucher của bạn:</p>
                  <div className="flex items-center justify-center gap-2">
                    <code className="text-2xl font-mono font-bold text-primary">
                      {redeemResult.voucherCode}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyVoucherCode(redeemResult.voucherCode!)}
                    >
                      {copiedCode ? <Check className="h-5 w-5 text-green-500" /> : <Copy className="h-5 w-5" />}
                    </Button>
                  </div>
                </div>
              )}
              
              <DialogFooter>
                <Button onClick={closeDialog}>Đóng</Button>
              </DialogFooter>
            </>
          ) : selectedReward && (
            <>
              <DialogHeader>
                <DialogTitle>Xác nhận đổi quà</DialogTitle>
                <DialogDescription>
                  Bạn sắp đổi hạt gạo lấy quà sau:
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="bg-muted rounded-lg p-4">
                  <h3 className="font-semibold mb-2">{selectedReward.name}</h3>
                  {selectedReward.description && (
                    <p className="text-sm text-muted-foreground mb-3">
                      {selectedReward.description}
                    </p>
                  )}
                  <Separator className="my-3" />
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Chi phí:</span>
                    <span className="font-semibold text-amber-600 flex items-center gap-1">
                      <Coins className="h-4 w-4" />
                      {selectedReward.coinCost.toLocaleString()} hạt gạo
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-muted-foreground">Giá trị:</span>
                    <span className="font-semibold">
                      {selectedReward.vndValue.toLocaleString()}đ
                    </span>
                  </div>
                  <Separator className="my-3" />
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Số dư sau đổi:</span>
                    <span className="font-semibold">
                      {((balance?.coinBalance || 0) - selectedReward.coinCost).toLocaleString()} hạt gạo
                    </span>
                  </div>
                </div>
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={closeDialog} disabled={redeeming}>
                  Hủy
                </Button>
                <Button onClick={handleRedeem} disabled={redeeming}>
                  {redeeming ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang đổi...
                    </>
                  ) : (
                    'Xác nhận đổi'
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
