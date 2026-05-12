'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { coinsService, rewardsService, CoinConfig, CoinStats, Reward, RewardStats } from '@/lib/api';
import AdminLayout from '@/components/layout/AdminLayout';
import RankSettings from '@/components/settings/RankSettings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Coins,
  Settings,
  Gift,
  Users,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  Save,
  Plus,
  Edit,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const defaultCoinStats: CoinStats = {
  totalCoinsIssued: 0,
  totalCoinsRedeemed: 0,
  totalCoinsWithdrawn: 0,
  activeCoins: 0,
  activeUsers: 0,
};

const defaultRewardStats: RewardStats = {
  totalRewards: 0,
  activeRewards: 0,
  totalRedemptions: 0,
  totalCoinsSpent: 0,
};

export default function CoinsAdminPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  
  const [config, setConfig] = useState<CoinConfig | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [stats, setStats] = useState<CoinStats>(defaultCoinStats);
  const [rewardStats, setRewardStats] = useState<RewardStats>(defaultRewardStats);
  const [loadWarnings, setLoadWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editedConfig, setEditedConfig] = useState<Partial<CoinConfig>>({});
  const [activeTab, setActiveTab] = useState('config');
  
  // Reward dialog state
  const [rewardDialog, setRewardDialog] = useState(false);
  const [editingReward, setEditingReward] = useState<Reward | null>(null);
  const [rewardForm, setRewardForm] = useState<Partial<Reward>>({});
  const [savingReward, setSavingReward] = useState(false);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3000);
  };

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    async function fetchData() {
      if (!isAuthenticated) return;
      
      const warnings: string[] = [];

      const [configResult, statsResult, rewardsResult, rewardStatsResult] = await Promise.allSettled([
        coinsService.getConfig(),
        coinsService.getStats(),
        rewardsService.getAll({ limit: 50 }),
        rewardsService.getStats(),
      ]);

      if (configResult.status === 'fulfilled') {
        setConfig(configResult.value);
        setEditedConfig(configResult.value);
      } else {
        console.error('Failed to fetch coin config:', configResult.reason);
        warnings.push('Không tải được cấu hình hạt gạo.');
      }

      if (statsResult.status === 'fulfilled') {
        setStats(statsResult.value);
      } else {
        console.error('Failed to fetch coin stats:', statsResult.reason);
        setStats(defaultCoinStats);
        warnings.push('Không tải được thống kê hạt gạo.');
      }

      if (rewardsResult.status === 'fulfilled') {
        setRewards(rewardsResult.value.rewards || []);
      } else {
        console.error('Failed to fetch rewards:', rewardsResult.reason);
        setRewards([]);
        warnings.push('Không tải được danh sách quà tặng.');
      }

      if (rewardStatsResult.status === 'fulfilled') {
        setRewardStats(rewardStatsResult.value);
      } else {
        console.error('Failed to fetch reward stats:', rewardStatsResult.reason);
        setRewardStats(defaultRewardStats);
        warnings.push('Không tải được thống kê đổi quà.');
      }

      if (warnings.length > 0) {
        showNotification('error', warnings[0]);
      }

      setLoadWarnings(warnings);
      setLoading(false);
    }
    fetchData();
  }, [isAuthenticated]);

  const handleConfigChange = <K extends keyof CoinConfig>(field: K, value: CoinConfig[K]) => {
    setEditedConfig(prev => ({ ...prev, [field]: value }));
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const updated = await coinsService.updateConfig(editedConfig);
      setConfig(updated);
      setEditedConfig(updated);
      showNotification('success', 'Đã lưu cấu hình');
    } catch (error: any) {
      showNotification('error', error?.response?.data?.message || 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const openRewardDialog = (reward?: Reward) => {
    if (reward) {
      setEditingReward(reward);
      setRewardForm(reward);
    } else {
      setEditingReward(null);
      setRewardForm({
        type: 'voucher_shopee',
        isActive: true,
        stock: -1,
      });
    }
    setRewardDialog(true);
  };

  const cashbackRate = Number(editedConfig.cashbackRate || 0);
  const referralBonusVnd = Number(editedConfig.referralBonusCoins || 0) * cashbackRate;
  const refereeBonusVnd = Number(editedConfig.refereeBonusCoins || 0) * cashbackRate;

  const saveReward = async () => {
    setSavingReward(true);
    try {
      if (editingReward) {
        await rewardsService.update(editingReward.id, rewardForm);
        showNotification('success', 'Đã cập nhật quà tặng');
      } else {
        await rewardsService.create(rewardForm);
        showNotification('success', 'Đã tạo quà tặng mới');
      }
      
      // Refresh rewards
      const rewardsData = await rewardsService.getAll({ limit: 50 });
      setRewards(rewardsData.rewards || []);
      setRewardDialog(false);
    } catch (error: any) {
      showNotification('error', error?.response?.data?.message || 'Lưu thất bại');
    } finally {
      setSavingReward(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-dashed bg-white">
          <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg flex items-center gap-2 ${
          notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
        } text-white`}>
          {notification.type === 'success' ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          {notification.message}
        </div>
      )}

      <div className="rounded-2xl border bg-gradient-to-br from-amber-50 via-white to-orange-50 p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-700">
              <Coins className="h-4 w-4" />
              Hệ thống hạt gạo
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              Quản lý cấu hình hạt gạo
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Điều chỉnh tỷ giá quy đổi, logic thưởng giới thiệu và danh mục quà tặng đổi bằng hạt gạo.
            </p>
          </div>
          <div className="rounded-xl bg-white/80 p-4 text-sm shadow-sm ring-1 ring-amber-100">
            <div className="text-muted-foreground">Tỷ giá nhận hiện tại</div>
            <div className="mt-1 text-2xl font-bold text-amber-600">
              {config?.cashbackRate ? `${Number(config.cashbackRate).toLocaleString()}đ` : 'Chưa có'} / hạt
            </div>
          </div>
        </div>
      </div>

      {loadWarnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <div className="mb-1 flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4" />
            Một số dữ liệu chưa tải được
          </div>
          <ul className="list-disc space-y-1 pl-5">
            {loadWarnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Tổng hạt gạo đã phát</CardDescription>
              <ArrowUpRight className="h-4 w-4 text-amber-500" />
            </div>
            <CardTitle className="text-2xl text-amber-600">
              {stats.totalCoinsIssued.toLocaleString()}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Tổng hạt gạo đã rút</CardDescription>
              <ArrowDownRight className="h-4 w-4 text-red-500" />
            </div>
            <CardTitle className="text-2xl text-red-600">
              {stats.totalCoinsWithdrawn.toLocaleString()}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Hạt gạo đổi quà</CardDescription>
              <Gift className="h-4 w-4 text-green-500" />
            </div>
            <CardTitle className="text-2xl text-green-600">
              {rewardStats.totalCoinsSpent.toLocaleString()}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Người dùng có hạt gạo</CardDescription>
              <Users className="h-4 w-4 text-blue-500" />
            </div>
            <CardTitle className="text-2xl">
              {stats.activeUsers.toLocaleString()}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="rounded-2xl border bg-white p-4 shadow-sm">
        <TabsList className="mb-6">
          <TabsTrigger value="config" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Cấu hình tỷ giá
          </TabsTrigger>
          <TabsTrigger value="rank" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Cấu hình Rank
          </TabsTrigger>
          <TabsTrigger value="rewards" className="flex items-center gap-2">
            <Gift className="h-4 w-4" />
            Quản lý quà tặng
          </TabsTrigger>
        </TabsList>

        {/* Config Tab */}
        <TabsContent value="config">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Rate Configuration */}
            <Card>
              <CardHeader>
                <CardTitle>Tỷ giá hạt gạo</CardTitle>
                <CardDescription>
                  Cấu hình quy đổi giữa VND và hạt gạo
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Tỷ giá nhận hạt gạo (VND/hạt gạo)</Label>
                  <Input
                    type="number"
                    value={editedConfig.cashbackRate || ''}
                    onChange={(e) => handleConfigChange('cashbackRate', Number(e.target.value))}
                    placeholder="21.74"
                  />
                  <p className="text-xs text-muted-foreground">
                    User nhận được số hạt gạo = VND hoa hồng ÷ {editedConfig.cashbackRate || '?'}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Tỷ giá đổi thưởng (VND/hạt gạo)</Label>
                  <Input
                    type="number"
                    value={editedConfig.withdrawRate || ''}
                    onChange={(e) => handleConfigChange('withdrawRate', Number(e.target.value))}
                    placeholder="20"
                  />
                  <p className="text-xs text-muted-foreground">
                    User rút được = Số hạt gạo × {editedConfig.withdrawRate || '?'} VND
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Tỷ giá đổi voucher (VND/hạt gạo)</Label>
                  <Input
                    type="number"
                    value={editedConfig.voucherRate || ''}
                    onChange={(e) => handleConfigChange('voucherRate', Number(e.target.value))}
                    placeholder="22.7"
                  />
                  <p className="text-xs text-muted-foreground">
                    Giá trị voucher = Số hạt gạo × {editedConfig.voucherRate || '?'} VND
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Hạt gạo tối thiểu để rút</Label>
                  <Input
                    type="number"
                    value={editedConfig.minWithdrawCoins || ''}
                    onChange={(e) => handleConfigChange('minWithdrawCoins', Number(e.target.value))}
                    placeholder="500"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Thưởng giới thiệu & lưu ý vận hành</CardTitle>
                <CardDescription>
                  Các giá trị bên dưới là hạt gạo, VNĐ tương đương phụ thuộc tỷ giá nhận hiện tại
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <div className="mb-2 font-semibold">Audit nhanh logic hiện tại</div>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>Rank cashback được cấu hình trong tab Rank và áp dụng trước khi cashback VNĐ đổi sang hạt gạo.</li>
                    <li>Hai ô thưởng giới thiệu ở đây là thưởng đăng ký một lần bằng hạt gạo.</li>
                    <li>Hoa hồng giới thiệu theo đơn hàng được tính riêng theo Referral Tiers, dựa trên % cashback VNĐ của người được giới thiệu.</li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Thưởng người giới thiệu khi đăng ký (hạt gạo)</Label>
                  <Input
                    type="number"
                    value={editedConfig.referralBonusCoins || ''}
                    onChange={(e) => handleConfigChange('referralBonusCoins', Number(e.target.value))}
                    placeholder="Nhập số hạt gạo"
                  />
                  <p className="text-xs text-muted-foreground">
                    Người giới thiệu nhận được một lần. Tương đương khoảng {Math.round(referralBonusVnd).toLocaleString()}đ theo tỷ giá nhận hiện tại.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Thưởng người đăng ký qua giới thiệu (hạt gạo)</Label>
                  <Input
                    type="number"
                    value={editedConfig.refereeBonusCoins || ''}
                    onChange={(e) => handleConfigChange('refereeBonusCoins', Number(e.target.value))}
                    placeholder="Nhập số hạt gạo"
                  />
                  <p className="text-xs text-muted-foreground">
                    Người đăng ký mới nhận được một lần. Tương đương khoảng {Math.round(refereeBonusVnd).toLocaleString()}đ theo tỷ giá nhận hiện tại.
                  </p>
                </div>

                <div className="rounded-lg bg-muted p-4 text-sm">
                  <div className="font-semibold">Ví dụ quy đổi</div>
                  <div className="mt-2 flex justify-between gap-3">
                    <span>Tỷ giá nhận:</span>
                    <span className="font-medium">{cashbackRate ? `${cashbackRate.toLocaleString()}đ / hạt` : 'Chưa cấu hình'}</span>
                  </div>
                  <div className="mt-1 flex justify-between gap-3">
                    <span>{Number(editedConfig.referralBonusCoins || 0).toLocaleString()} hạt gạo:</span>
                    <span className="font-medium text-amber-600">≈ {Math.round(referralBonusVnd).toLocaleString()}đ</span>
                  </div>
                </div>

                <Button onClick={saveConfig} disabled={saving} className="w-full">
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Lưu cấu hình
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="rank">
          <RankSettings />
        </TabsContent>

        {/* Rewards Tab */}
        <TabsContent value="rewards">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Danh sách quà tặng</CardTitle>
                <CardDescription>Quản lý voucher và quà đổi bằng hạt gạo</CardDescription>
              </div>
              <Button onClick={() => openRewardDialog()} className="shrink-0">
                <Plus className="mr-2 h-4 w-4" />
                Thêm quà tặng
              </Button>
            </CardHeader>
            <CardContent>
              {rewards.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Chưa có quà tặng nào
                </div>
              ) : (
                <div className="space-y-4">
                  {rewards.map((reward) => (
                    <div
                      key={reward.id}
                      className="flex flex-col gap-4 rounded-xl border p-4 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        {reward.imageUrl && (
                          <img
                            src={reward.imageUrl}
                            alt={reward.name}
                            className="h-16 w-16 flex-none rounded-lg object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <h4 className="truncate font-semibold">{reward.name}</h4>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            <Badge variant="outline">{reward.type}</Badge>
                            <span>{reward.coinCost.toLocaleString()} hạt gạo</span>
                            <span>= {reward.vndValue.toLocaleString()}đ</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 md:justify-end">
                        <Badge variant={reward.isActive ? 'default' : 'secondary'}>
                          {reward.isActive ? 'Đang bật' : 'Đã tắt'}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {reward.stock === -1 ? 'Không giới hạn' : `Còn ${reward.stock}`}
                        </span>
                        <Button variant="ghost" size="icon" onClick={() => openRewardDialog(reward)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Reward Dialog */}
      <Dialog open={rewardDialog} onOpenChange={setRewardDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingReward ? 'Sửa quà tặng' : 'Thêm quà tặng mới'}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Tên quà tặng</Label>
              <Input
                value={rewardForm.name || ''}
                onChange={(e) => setRewardForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Voucher Shopee 50K"
              />
            </div>

            <div className="space-y-2">
              <Label>Mô tả</Label>
              <Textarea
                value={rewardForm.description || ''}
                onChange={(e) => setRewardForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Mô tả chi tiết..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Loại</Label>
                <Select
                  value={rewardForm.type || 'voucher'}
                  onValueChange={(value) => setRewardForm(prev => ({ ...prev, type: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="voucher_shopee">Voucher Shopee</SelectItem>
                    <SelectItem value="voucher_lazada">Voucher Lazada</SelectItem>
                    <SelectItem value="voucher_tiki">Voucher Tiki</SelectItem>
                    <SelectItem value="voucher_grab">Voucher Grab</SelectItem>
                    <SelectItem value="phone_card">Thẻ điện thoại</SelectItem>
                    <SelectItem value="gift">Quà tặng</SelectItem>
                    <SelectItem value="lucky_draw">Vòng quay</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Số lượng</Label>
                <Input
                  type="number"
                  value={rewardForm.stock || ''}
                  onChange={(e) => setRewardForm(prev => ({ ...prev, stock: Number(e.target.value) }))}
                  placeholder="-1 = unlimited"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Hạt gạo cần đổi</Label>
                <Input
                  type="number"
                  value={rewardForm.coinCost || ''}
                  onChange={(e) => setRewardForm(prev => ({ ...prev, coinCost: Number(e.target.value) }))}
                />
              </div>

              <div className="space-y-2">
                <Label>Giá trị (VND)</Label>
                <Input
                  type="number"
                  value={rewardForm.vndValue || ''}
                  onChange={(e) => setRewardForm(prev => ({ ...prev, vndValue: Number(e.target.value) }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>URL hình ảnh</Label>
              <Input
                value={rewardForm.imageUrl || ''}
                onChange={(e) => setRewardForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                placeholder="https://..."
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>Kích hoạt</Label>
              <Switch
                checked={rewardForm.isActive ?? true}
                onCheckedChange={(checked) => setRewardForm(prev => ({ ...prev, isActive: checked }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRewardDialog(false)}>
              Hủy
            </Button>
            <Button onClick={saveReward} disabled={savingReward}>
              {savingReward ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editingReward ? 'Cập nhật' : 'Tạo mới'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </AdminLayout>
  );
}
