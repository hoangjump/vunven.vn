'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/lib/store';
import {
  coinsService,
  rewardsService,
  goalJarsService,
  Reward,
  RewardRedemption,
  CoinBalance,
  GoalJar,
  GoalJarSummary,
} from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BalanceDisplay } from '@/components/ui/balance-display';
import { HostCard } from '@/components/ui/host-card';
import {
  Gift,
  Coins,
  Target,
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
  PlusCircle,
  ArrowRight,
  PiggyBank,
  Sprout,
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
  pending: <Clock className="h-4 w-4 text-vv-warning" />,
  processing: <Clock className="h-4 w-4 text-legal-link" />,
  delivered: <CheckCircle className="h-4 w-4 text-vv-success" />,
  cancelled: <XCircle className="h-4 w-4 text-vv-error" />,
  expired: <XCircle className="h-4 w-4 text-vv-textMuted" />,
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
  const [activeTab, setActiveTab] = useState('jars');
  const [goalJars, setGoalJars] = useState<GoalJar[]>([]);
  const [jarSummary, setJarSummary] = useState<GoalJarSummary | null>(null);
  const [jarDialog, setJarDialog] = useState<'create' | 'deposit' | 'withdraw' | null>(null);
  const [selectedJar, setSelectedJar] = useState<GoalJar | null>(null);
  const [jarName, setJarName] = useState('');
  const [jarDescription, setJarDescription] = useState('');
  const [jarTargetAmount, setJarTargetAmount] = useState('');
  const [jarMoveAmount, setJarMoveAmount] = useState('');
  const [jarActionLoading, setJarActionLoading] = useState(false);
  const [jarError, setJarError] = useState<string | null>(null);
  const availableRice = jarSummary?.availableBalance ?? balance?.coinBalance ?? 0;

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    async function fetchData() {
      if (!isAuthenticated) return;
      
      try {
        const [balanceData, rewardsData, redemptionsData, jarsData] = await Promise.all([
          coinsService.getBalance(),
          rewardsService.getAvailable({ limit: 50 }),
          rewardsService.getMyRedemptions({ limit: 20 }),
          goalJarsService.getAll(),
        ]);

        setBalance(balanceData);
        setRewards(rewardsData.rewards);
        setRedemptions(redemptionsData.redemptions);
        setGoalJars(jarsData.jars);
        setJarSummary(jarsData.summary);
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

  const refreshJars = async () => {
    const jarsData = await goalJarsService.getAll();
    setGoalJars(jarsData.jars);
    setJarSummary(jarsData.summary);
  };

  const openCreateJar = () => {
    setJarDialog('create');
    setSelectedJar(null);
    setJarName('');
    setJarDescription('');
    setJarTargetAmount('');
    setJarMoveAmount('');
    setJarError(null);
  };

  const openMoveJar = (type: 'deposit' | 'withdraw', jar: GoalJar) => {
    setJarDialog(type);
    setSelectedJar(jar);
    setJarMoveAmount('');
    setJarError(null);
  };

  const closeJarDialog = () => {
    if (jarActionLoading) return;
    setJarDialog(null);
    setSelectedJar(null);
    setJarError(null);
  };

  const handleJarAction = async () => {
    setJarActionLoading(true);
    setJarError(null);

    try {
      if (jarDialog === 'create') {
        const targetAmount = Number(jarTargetAmount);
        if (!jarName.trim() || !Number.isFinite(targetAmount) || targetAmount <= 0) {
          throw new Error('Nhập tên hũ và mục tiêu lớn hơn 0');
        }
        await goalJarsService.create({
          name: jarName.trim(),
          targetAmount,
          description: jarDescription.trim() || undefined,
          icon: 'target',
          color: 'orange',
        });
      }

      if ((jarDialog === 'deposit' || jarDialog === 'withdraw') && selectedJar) {
        const amount = Number(jarMoveAmount);
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error('Nhập số hạt gạo lớn hơn 0');
        }
        if (jarDialog === 'deposit') {
          await goalJarsService.deposit(selectedJar.id, { amount });
        } else {
          await goalJarsService.withdraw(selectedJar.id, { amount });
        }
      }

      await refreshJars();
      closeJarDialog();
    } catch (error: any) {
      setJarError(error?.response?.data?.message || error?.message || 'Thao tác hũ thất bại');
    } finally {
      setJarActionLoading(false);
    }
  };

  const handleArchiveJar = async (jar: GoalJar) => {
    setJarActionLoading(true);
    setJarError(null);
    try {
      await goalJarsService.archive(jar.id);
      await refreshJars();
    } catch (error: any) {
      setJarError(error?.response?.data?.message || 'Không thể lưu trữ hũ này');
    } finally {
      setJarActionLoading(false);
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
      <div className="mx-auto max-w-[1280px] px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-canvas text-ink min-h-screen">
      <div className="mx-auto max-w-[1280px] px-4 py-6">
        {/* Page heading */}
        <h1 className="text-display-lg text-ink mb-2">Hũ mục tiêu</h1>
        <p className="text-body-md text-vv-textMuted mb-6">
          Gom hạt gạo vào từng mục tiêu nhỏ để thấy mỗi đơn mua sắm đang giúp bạn vun vén cuộc sống.
        </p>

        {/* BalanceDisplay */}
        <BalanceDisplay
          amount={availableRice}
          pendingAmount={balance?.pendingCoins}
          unit="hạt gạo"
          subLine={
            <span className="flex items-center justify-center gap-4 text-body-sm text-vv-textMuted">
              <span>Tổng: {(jarSummary?.totalBalance || 0).toLocaleString('vi-VN')}</span>
              <span>Trong hũ: {(jarSummary?.reservedInJars || 0).toLocaleString('vi-VN')}</span>
            </span>
          }
          className="py-10 mb-6"
        />

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-5 rounded-md border border-hairline bg-surface-soft p-1 shadow-card">
            <TabsTrigger value="jars" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Hũ mục tiêu
            </TabsTrigger>
            <TabsTrigger value="rewards" className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              Đổi quà ({rewards.length})
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Lịch sử đổi ({redemptions.length})
            </TabsTrigger>
          </TabsList>

          {/* Jars Tab */}
          <TabsContent value="jars">
            {jarError && (
              <div className="mb-4 rounded-md border border-hairline bg-surface-soft p-4 text-body-sm text-vv-error">
                {jarError}
              </div>
            )}

            {/* Create jar CTA */}
            <div className="mb-6 flex items-center justify-between">
              <p className="text-body-sm text-vv-textMuted">
                {goalJars.length > 0
                  ? `${goalJars.length} hũ đang hoạt động`
                  : 'Bắt đầu với một mục tiêu gần gũi'}
              </p>
              <Button variant="primary" size="sm" className="rounded-full" onClick={openCreateJar}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Tạo hũ mới
              </Button>
            </div>

            {goalJars.length === 0 ? (
              /* Empty state — HostCard style */
              <HostCard
                name="Tạo hũ mục tiêu đầu tiên"
                avatarFallback="🎯"
                stat="Bữa cơm gia đình · Món quà nhỏ · Khoản tiết kiệm"
                description="Đặt tên mục tiêu và số hạt gạo muốn gom. Hạt gạo trong hũ được giữ riêng để tránh tiêu nhầm. Khi đạt mục tiêu, bạn có thể rút ra hoặc đổi quà."
                ctaLabel="Tạo hũ ngay"
                onCta={openCreateJar}
                className="max-w-md mx-auto"
              />
            ) : (
              /* Grid of goal jars using HostCard pattern */
              <div className="grid gap-4 grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3">
                {goalJars.map((jar, index) => {
                  const progress = Math.min(100, Math.round((jar.currentAmount / jar.targetAmount) * 100));
                  const remaining = Math.max(0, jar.targetAmount - jar.currentAmount);
                  return (
                    <motion.div
                      key={jar.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.06 }}
                    >
                      <div className="flex flex-col gap-4 rounded-md border border-hairline bg-canvas p-6 shadow-card h-full">
                        {/* Header */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-surface-soft text-vv-orange">
                            <Target className="h-6 w-6" />
                          </div>
                          <Badge variant={jar.status === 'completed' ? 'success' : 'neutral'} size="sm">
                            {jar.status === 'completed' ? 'Đã đủ hũ' : 'Đang gom'}
                          </Badge>
                        </div>

                        {/* Title & description */}
                        <div>
                          <p className="text-title-md text-ink">{jar.name}</p>
                          <p className="text-body-sm text-vv-textMuted mt-1 line-clamp-2">
                            {jar.description || 'Một hũ nhỏ để vun vén từ hạt gạo mỗi ngày.'}
                          </p>
                        </div>

                        {/* Progress */}
                        <div className="mt-auto">
                          <div className="flex items-end justify-between gap-3 mb-2">
                            <div>
                              <p className="text-display-sm text-ink">{jar.currentAmount.toLocaleString('vi-VN')}</p>
                              <p className="text-caption text-vv-textMuted">/{jar.targetAmount.toLocaleString('vi-VN')} hạt gạo</p>
                            </div>
                            <Badge variant="neutral" size="sm">{progress}%</Badge>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-surface-soft border border-hairline">
                            <div className="h-full rounded-full bg-vv-orange transition-all" style={{ width: `${progress}%` }} />
                          </div>
                          <p className="mt-2 text-body-sm text-vv-textMuted">
                            Còn {remaining.toLocaleString('vi-VN')} hạt gạo nữa
                          </p>
                        </div>

                        {/* Actions */}
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-hairline">
                          <Button variant="primary" size="sm" className="rounded-full" onClick={() => openMoveJar('deposit', jar)} disabled={jar.status === 'archived'}>
                            Bỏ thêm
                          </Button>
                          <Button variant="secondary" size="sm" className="rounded-full" onClick={() => openMoveJar('withdraw', jar)} disabled={jar.currentAmount <= 0 || jar.status === 'archived'}>
                            Rút ra
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Rewards Tab */}
          <TabsContent value="rewards">
            {rewards.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Gift className="h-12 w-12 text-vv-textMuted mb-4" />
                  <p className="text-vv-textMuted">Chưa có quà tặng khả dụng</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3">
                <AnimatePresence>
                  {rewards.map((reward, index) => {
                    const canAfford = availableRice >= reward.coinCost;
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
                          className={`overflow-hidden transition-all duration-300 h-full ${
                            canAfford && !isOutOfStock 
                              ? 'hover:shadow-card hover:border-vv-orange cursor-pointer' 
                              : 'border-hairline bg-canvas'
                          }`}
                          onClick={() => canAfford && !isOutOfStock && setSelectedReward(reward)}
                        >
                          {reward.imageUrl && (
                            <div className="aspect-video bg-surface-soft relative overflow-hidden rounded-t-md">
                              <img 
                                src={reward.imageUrl} 
                                alt={reward.name}
                                className="object-cover w-full h-full"
                              />
                              <Badge 
                                className="absolute top-2 right-2 rounded-full"
                                variant={reward.type.startsWith('voucher_') ? 'hot' : 'neutral'}
                                size="sm"
                              >
                                {typeIcons[reward.type]}
                                <span className="ml-1">{typeLabels[reward.type]}</span>
                              </Badge>
                            </div>
                          )}
                          
                          <CardHeader className="pb-2">
                            <div className="flex items-start justify-between">
                              <CardTitle className="text-title-md line-clamp-2">
                                {reward.name}
                              </CardTitle>
                              {!reward.imageUrl && (
                                <Badge variant="neutral" size="sm">
                                  {typeLabels[reward.type]}
                                </Badge>
                              )}
                            </div>
                            {reward.description && (
                              <CardDescription className="line-clamp-2 text-body-sm">
                                {reward.description}
                              </CardDescription>
                            )}
                          </CardHeader>
                          
                          <CardContent>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-vv-orange font-semibold text-body-sm">
                                <Coins className="h-4 w-4" />
                                {reward.coinCost.toLocaleString()} hạt gạo
                              </div>
                              <span className="text-body-sm text-vv-textMuted">
                                ≈ {Number(reward.vndValue).toLocaleString()}đ
                              </span>
                            </div>
                            
                            {isOutOfStock && (
                              <Badge variant="error" size="sm" className="mt-2">
                                Hết hàng
                              </Badge>
                            )}
                            
                            {reward.stock > 0 && reward.stock <= 10 && (
                              <Badge variant="pending" size="sm" className="mt-2">
                                Còn {reward.stock}
                              </Badge>
                            )}
                          </CardContent>
                          
                          <CardFooter>
                            <Button 
                              className="w-full rounded-full"
                              disabled={!canAfford || isOutOfStock}
                              variant={canAfford && !isOutOfStock ? 'primary' : 'outline'}
                              size="sm"
                            >
                              {isOutOfStock 
                                ? 'Hết hàng' 
                                : canAfford 
                                  ? 'Đổi ngay' 
                                  : `Cần thêm ${(reward.coinCost - availableRice).toLocaleString()} hạt gạo`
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
                  <Clock className="h-12 w-12 text-vv-textMuted mb-4" />
                  <p className="text-vv-textMuted">Chưa có lịch sử đổi quà</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {redemptions.map((redemption) => (
                  <div key={redemption.id} className="flex items-center justify-between rounded-md border border-hairline bg-canvas p-4">
                    <div className="flex items-center gap-4">
                      {statusIcons[redemption.status]}
                      <div>
                        <p className="text-title-md text-ink">
                          Đổi {redemption.coinSpent.toLocaleString()} hạt gạo
                        </p>
                        <p className="text-body-sm text-vv-textMuted">
                          {new Date(redemption.createdAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {redemption.voucherCode && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => copyVoucherCode(redemption.voucherCode!)}
                          className="font-mono rounded-full"
                        >
                          {redemption.voucherCode}
                          <Copy className="ml-2 h-3 w-3" />
                        </Button>
                      )}
                      <Badge variant={redemption.status === 'delivered' ? 'success' : 'neutral'} size="sm">
                        {statusLabels[redemption.status]}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Goal Jar Dialog */}
      <Dialog open={!!jarDialog} onOpenChange={closeJarDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {jarDialog === 'create'
                ? 'Tạo hũ mục tiêu'
                : jarDialog === 'deposit'
                  ? `Bỏ thêm vào ${selectedJar?.name}`
                  : `Rút hạt gạo khỏi ${selectedJar?.name}`}
            </DialogTitle>
            <DialogDescription>
              {jarDialog === 'create'
                ? 'Đặt một mục tiêu nhỏ để bắt đầu gom hạt gạo.'
                : jarDialog === 'deposit'
                  ? `Bạn đang có ${availableRice.toLocaleString('vi-VN')} hạt gạo khả dụng.`
                  : `Hũ này đang có ${(selectedJar?.currentAmount || 0).toLocaleString('vi-VN')} hạt gạo.`}
            </DialogDescription>
          </DialogHeader>

          {jarDialog === 'create' ? (
            <div className="space-y-3">
              <Input placeholder="Tên hũ, ví dụ: Bữa cơm gia đình" value={jarName} onChange={(event) => setJarName(event.target.value)} />
              <Input placeholder="Mục tiêu hạt gạo" inputMode="numeric" value={jarTargetAmount} onChange={(event) => setJarTargetAmount(event.target.value)} />
              <Input placeholder="Mô tả ngắn (tuỳ chọn)" value={jarDescription} onChange={(event) => setJarDescription(event.target.value)} />
            </div>
          ) : (
            <div className="space-y-3">
              <Input placeholder="Số hạt gạo" inputMode="numeric" value={jarMoveAmount} onChange={(event) => setJarMoveAmount(event.target.value)} />
            </div>
          )}

          {jarError && <p className="text-body-sm text-vv-error">{jarError}</p>}

          <DialogFooter>
            <Button variant="outline" onClick={closeJarDialog} disabled={jarActionLoading}>Huỷ</Button>
            <Button onClick={handleJarAction} disabled={jarActionLoading} variant="primary" size="md" className="rounded-full">
              {jarActionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {jarDialog === 'create' ? 'Tạo hũ' : jarDialog === 'deposit' ? 'Bỏ thêm' : 'Rút ra'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Redeem Dialog */}
      <Dialog open={!!selectedReward} onOpenChange={() => !redeeming && closeDialog()}>
        <DialogContent>
          {redeemResult ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {redeemResult.success ? (
                    <>
                      <CheckCircle className="h-6 w-6 text-vv-success" />
                      Đổi quà thành công!
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-6 w-6 text-vv-error" />
                      Đổi quà thất bại
                    </>
                  )}
                </DialogTitle>
                <DialogDescription>{redeemResult.message}</DialogDescription>
              </DialogHeader>
              
              {redeemResult.voucherCode && (
                <div className="bg-surface-soft rounded-md p-4 text-center">
                  <p className="text-body-sm text-vv-textMuted mb-2">Mã voucher của bạn:</p>
                  <div className="flex items-center justify-center gap-2">
                    <code className="text-2xl font-mono font-bold text-vv-orange">
                      {redeemResult.voucherCode}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => copyVoucherCode(redeemResult.voucherCode!)}
                    >
                      {copiedCode ? <Check className="h-5 w-5 text-vv-sprout" /> : <Copy className="h-5 w-5" />}
                    </Button>
                  </div>
                </div>
              )}
              
              <DialogFooter>
                <Button onClick={closeDialog} variant="primary" className="rounded-full">Đóng</Button>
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
                <div className="bg-surface-soft rounded-md p-4">
                  <h3 className="text-title-md text-ink mb-2">{selectedReward.name}</h3>
                  {selectedReward.description && (
                    <p className="text-body-sm text-vv-textMuted mb-3">
                      {selectedReward.description}
                    </p>
                  )}
                  <Separator className="my-3" />
                  <div className="flex justify-between items-center">
                    <span className="text-body-sm text-vv-textMuted">Chi phí:</span>
                    <span className="text-body-sm font-semibold text-vv-orange flex items-center gap-1">
                      <Coins className="h-4 w-4" />
                      {selectedReward.coinCost.toLocaleString()} hạt gạo
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-body-sm text-vv-textMuted">Giá trị:</span>
                    <span className="text-body-sm font-semibold text-ink">
                      {selectedReward.vndValue.toLocaleString()}đ
                    </span>
                  </div>
                  <Separator className="my-3" />
                  <div className="flex justify-between items-center">
                    <span className="text-body-sm text-vv-textMuted">Số dư sau đổi:</span>
                    <span className="text-body-sm font-semibold text-ink">
                      {((balance?.coinBalance || 0) - selectedReward.coinCost).toLocaleString()} hạt gạo
                    </span>
                  </div>
                </div>
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={closeDialog} disabled={redeeming}>
                  Hủy
                </Button>
                <Button onClick={handleRedeem} disabled={redeeming} variant="primary" className="rounded-full">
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
