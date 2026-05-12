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
      <div className="container max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="vv-cookpad-page min-h-screen">
      <div className="container mx-auto max-w-6xl px-4 py-6">
        {/* Header */}
        <div className="mb-5 grid gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch">
          <div className="rounded-[1.75rem] border border-vv-border bg-vv-rice p-5 vv-card-shadow md:p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-vv-cream text-vv-orange shadow-sm">
                <Target className="h-7 w-7" />
              </div>
              <div>
                <p className="text-sm font-semibold text-vv-orange">Gom từng chút, đủ từng hũ</p>
                <h1 className="text-3xl font-bold text-vv-soil">Hũ mục tiêu</h1>
              </div>
            </div>
            <p className="max-w-2xl text-vv-muted">
              Gom hạt gạo vào từng mục tiêu nhỏ để thấy mỗi đơn mua sắm đang giúp bạn vun vén cuộc sống.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-sm text-vv-brown">
              <Badge className="rounded-full bg-vv-cream text-vv-soil hover:bg-vv-cream">Bữa cơm gia đình</Badge>
              <Badge className="rounded-full bg-vv-cream text-vv-soil hover:bg-vv-cream">Món quà nhỏ</Badge>
              <Badge className="rounded-full bg-vv-cream text-vv-soil hover:bg-vv-cream">Khoản tiết kiệm</Badge>
            </div>
          </div>

          <div className="vv-rewards-balance-card rounded-[1.75rem] border p-5 md:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="vv-rewards-balance-text text-sm font-bold">Hạt gạo có thể gom</p>
                <p className="vv-rewards-balance-text mt-2 text-4xl font-extrabold">{availableRice.toLocaleString('vi-VN')}</p>
                <p className="vv-rewards-balance-text mt-1 text-sm font-medium">Sẵn sàng bỏ vào hũ hoặc đổi quà</p>
              </div>
              <Coins className="vv-rewards-balance-icon h-8 w-8" />
            </div>
            <Button className="vv-white-cta w-full rounded-2xl hover:bg-vv-cream" onClick={openCreateJar}>
              <PlusCircle className="mr-2 h-5 w-5 text-vv-orange" />
              Tạo hũ mới
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-5 rounded-2xl border border-vv-border bg-vv-rice p-1 shadow-sm">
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

        <TabsContent value="jars">
          <div className="mb-5 grid gap-3 md:grid-cols-3">
            <Card className="border-vv-border bg-vv-rice vv-card-shadow">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-vv-cream text-vv-soil">
                  <Coins className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-vv-muted">Tổng hạt gạo</p>
                  <p className="text-2xl font-bold text-vv-soil">{(jarSummary?.totalBalance || 0).toLocaleString('vi-VN')}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-vv-border bg-vv-rice vv-card-shadow">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-vv-cream text-vv-orange">
                  <PiggyBank className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-vv-muted">Đang nằm trong hũ</p>
                  <p className="text-2xl font-bold text-vv-orange">{(jarSummary?.reservedInJars || 0).toLocaleString('vi-VN')}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-vv-border bg-vv-rice vv-card-shadow">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-vv-sproutSoft text-vv-sprout">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-vv-muted">Có thể gom/đổi</p>
                  <p className="text-2xl font-bold text-vv-sprout">{availableRice.toLocaleString('vi-VN')}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {jarError && (
            <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {jarError}
            </div>
          )}

          {goalJars.length === 0 ? (
            <Card className="overflow-hidden border-vv-border bg-vv-rice vv-card-shadow">
              <CardContent className="grid gap-6 p-0 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="flex flex-col justify-center p-6 md:p-8">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-vv-cream text-vv-orange shadow-sm">
                    <Target className="h-8 w-8" />
                  </div>
                  <h2 className="text-2xl font-bold text-vv-soil">Tạo hũ mục tiêu đầu tiên</h2>
                  <p className="mt-2 max-w-md text-vv-muted">
                    Bắt đầu với một mục tiêu gần gũi: bữa cơm cuối tuần, món quà nhỏ hoặc khoản tiết kiệm tháng này.
                  </p>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <Button className="vv-primary-cta rounded-2xl px-5" onClick={openCreateJar}>
                      Tạo hũ ngay
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                    <Button variant="outline" className="rounded-2xl border-vv-border bg-white text-vv-soil hover:bg-vv-cream" onClick={() => setActiveTab('rewards')}>
                      Xem quà có thể đổi
                    </Button>
                  </div>
                </div>
                <div className="border-t border-vv-border bg-[#f6efe4] p-6 lg:border-l lg:border-t-0 md:p-8">
                  <div className="space-y-4">
                    {[
                      ['1', 'Tạo một hũ nhỏ', 'Đặt tên mục tiêu và số hạt gạo muốn gom.'],
                      ['2', 'Bỏ hạt gạo vào hũ', 'Hạt gạo trong hũ được giữ riêng để tránh tiêu nhầm.'],
                      ['3', 'Đủ hũ thì dùng', 'Khi đạt mục tiêu, bạn có thể rút ra hoặc đổi quà.'],
                    ].map(([step, title, description]) => (
                      <div key={step} className="flex gap-3 rounded-2xl border border-vv-border bg-white/75 p-4">
                        <div className="vv-step-dot flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold">
                          {step}
                        </div>
                        <div>
                          <p className="font-semibold text-vv-soil">{title}</p>
                          <p className="text-sm text-vv-muted">{description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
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
                    <Card className="h-full overflow-hidden border-vv-border bg-white shadow-sm">
                      <CardHeader>
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-vv-cream text-vv-orange">
                            <Target className="h-6 w-6" />
                          </div>
                          <Badge className="bg-vv-cream text-vv-soil hover:bg-vv-cream">
                            {jar.status === 'completed' ? 'Đã đủ hũ' : 'Đang gom'}
                          </Badge>
                        </div>
                        <CardTitle>{jar.name}</CardTitle>
                        <CardDescription>{jar.description || 'Một hũ nhỏ để vun vén từ hạt gạo mỗi ngày.'}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="mb-3 flex items-end justify-between gap-3">
                          <div>
                            <p className="text-2xl font-bold text-gray-950">{jar.currentAmount.toLocaleString('vi-VN')}</p>
                            <p className="text-xs text-muted-foreground">/{jar.targetAmount.toLocaleString('vi-VN')} hạt gạo</p>
                          </div>
                          <Badge className="bg-vv-cream text-vv-soil hover:bg-vv-cream">{progress}%</Badge>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-white/75">
                          <div className="h-full rounded-full bg-vv-orange" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="mt-3 text-xs text-muted-foreground">
                          Còn {remaining.toLocaleString('vi-VN')} hạt gạo để hoàn thành hũ.
                        </p>
                      </CardContent>
                      <CardFooter className="grid grid-cols-2 gap-2">
                        <Button className="vv-primary-cta rounded-xl" onClick={() => openMoveJar('deposit', jar)} disabled={jar.status === 'archived'}>
                          Bỏ thêm
                        </Button>
                        <Button variant="outline" className="rounded-xl" onClick={() => openMoveJar('withdraw', jar)} disabled={jar.currentAmount <= 0 || jar.status === 'archived'}>
                          Rút ra
                        </Button>
                        <Button variant="ghost" className="col-span-2 rounded-xl text-muted-foreground" onClick={() => handleArchiveJar(jar)} disabled={jar.currentAmount > 0 || jarActionLoading}>
                          Lưu trữ hũ rỗng
                        </Button>
                      </CardFooter>
                    </Card>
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
                <Gift className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Chưa có quà tặng khả dụng</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                        className={`overflow-hidden transition-all duration-300 ${
                          canAfford && !isOutOfStock 
                            ? 'hover:shadow-lg hover:border-amber-500/50 cursor-pointer' 
                            : 'border-vv-border bg-white/90'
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

          {jarError && <p className="text-sm text-red-600">{jarError}</p>}

          <DialogFooter>
            <Button variant="outline" onClick={closeJarDialog} disabled={jarActionLoading}>Huỷ</Button>
            <Button onClick={handleJarAction} disabled={jarActionLoading} className="bg-orange-500 hover:bg-orange-600">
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
