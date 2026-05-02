'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { coinsService, rewardsService, CoinConfig, Reward } from '@/lib/api';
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
  TrendingUp,
  Users,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  Save,
  Plus,
  Edit,
  Trash2,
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

export default function CoinsAdminPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  
  const [config, setConfig] = useState<CoinConfig | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [rewardStats, setRewardStats] = useState<any>(null);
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

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    async function fetchData() {
      if (!isAuthenticated) return;
      
      try {
        const [configData, statsData, rewardsData, rewardStatsData] = await Promise.all([
          coinsService.getConfig(),
          coinsService.getStats(),
          rewardsService.getAll({ limit: 50 }),
          rewardsService.getStats(),
        ]);
        
        setConfig(configData);
        setEditedConfig(configData);
        setStats(statsData);
        setRewards(rewardsData.rewards || []);
        setRewardStats(rewardStatsData);
      } catch (error) {
        console.error('Failed to fetch coin data:', error);
        showNotification('error', 'Không thể tải dữ liệu');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [isAuthenticated]);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleConfigChange = (field: keyof CoinConfig, value: any) => {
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
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto p-6">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg flex items-center gap-2 ${
          notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'
        } text-white`}>
          {notification.type === 'success' ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          {notification.message}
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-3 mb-2">
          <Coins className="h-8 w-8 text-amber-500" />
          Quản lý Hệ thống hạt gạo
        </h1>
        <p className="text-muted-foreground">
          Cấu hình tỷ giá, phần trăm hoa hồng và quản lý quà tặng
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng Hạt gạo đã phát</CardDescription>
            <CardTitle className="text-2xl text-amber-600">
              {stats?.totalCoinsIssued?.toLocaleString() || 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tổng hạt gạo đã rút</CardDescription>
            <CardTitle className="text-2xl text-red-600">
              {stats?.totalCoinsWithdrawn?.toLocaleString() || 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Hạt gạo đổi quà</CardDescription>
            <CardTitle className="text-2xl text-green-600">
              {rewardStats?.totalCoinsSpent?.toLocaleString() || 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Người dùng có hạt gạo</CardDescription>
            <CardTitle className="text-2xl">
              {stats?.activeUsers?.toLocaleString() || 0}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="config" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Cấu hình tỷ giá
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

            {/* Commission Split - Rank Based */}
            <Card>
              <CardHeader>
                <CardTitle>Cashback theo Rank</CardTitle>
                <CardDescription>
                  User nhận % cashback ngẫu nhiên theo rank của họ
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg space-y-2">
                  <h4 className="font-semibold text-blue-800 dark:text-blue-200">Hệ thống Rank</h4>
                  <div className="text-sm space-y-1 text-blue-700 dark:text-blue-300">
                    <div className="flex justify-between">
                      <span>🥉 Trainee (0-4 đơn):</span>
                      <span className="font-mono">18-25%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>🥈 Bronze (5-19 đơn):</span>
                      <span className="font-mono">22-28%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>🥇 Silver (20-49 đơn):</span>
                      <span className="font-mono">25-32%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>🏆 Gold (50-99 đơn):</span>
                      <span className="font-mono">28-35%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>💎 Master (100+ đơn):</span>
                      <span className="font-mono">32-38%</span>
                    </div>
                  </div>
                  <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                    * % ngẫu nhiên có trọng số, giá trị thấp xuất hiện nhiều hơn
                  </p>
                </div>

                <Separator />

                <div className="bg-muted p-4 rounded-lg space-y-2">
                  <h4 className="font-semibold">Ví dụ: Hoa hồng 100,000đ (Rank Bronze)</h4>
                  <div className="flex justify-between text-sm">
                    <span>Random % (22-28%):</span>
                    <span className="font-semibold text-blue-600">25%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>User nhận (VND):</span>
                    <span className="font-semibold">25,000đ</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Quy đổi (÷{editedConfig.cashbackRate || 10}):</span>
                    <span className="font-semibold text-amber-600">
                      {Math.floor(25000 / (editedConfig.cashbackRate || 10)).toLocaleString()} hạt gạo
                    </span>
                  </div>
                  <div className="flex justify-between text-sm border-t pt-2 mt-2">
                    <span>Platform giữ:</span>
                    <span className="font-semibold text-green-600">75,000đ</span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Thưởng giới thiệu (hạt gạo)</Label>
                  <Input
                    type="number"
                    value={editedConfig.referralBonusCoins || ''}
                    onChange={(e) => handleConfigChange('referralBonusCoins', Number(e.target.value))}
                    placeholder="10"
                  />
                  <p className="text-xs text-muted-foreground">Người giới thiệu nhận được</p>
                </div>

                <div className="space-y-2">
                  <Label>Thưởng được giới thiệu (hạt gạo)</Label>
                  <Input
                    type="number"
                    value={editedConfig.refereeBonusCoins || ''}
                    onChange={(e) => handleConfigChange('refereeBonusCoins', Number(e.target.value))}
                    placeholder="5"
                  />
                  <p className="text-xs text-muted-foreground">Người đăng ký mới nhận được</p>
                </div>

                <Button onClick={saveConfig} disabled={saving} className="w-full">
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Lưu cấu hình
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Rewards Tab */}
        <TabsContent value="rewards">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Danh sách quà tặng</CardTitle>
                <CardDescription>Quản lý voucher và quà đổi bằng hạt gạo</CardDescription>
              </div>
              <Button onClick={() => openRewardDialog()}>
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
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center gap-4">
                        {reward.imageUrl && (
                          <img
                            src={reward.imageUrl}
                            alt={reward.name}
                            className="w-16 h-16 object-cover rounded"
                          />
                        )}
                        <div>
                          <h4 className="font-semibold">{reward.name}</h4>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Badge variant="outline">{reward.type}</Badge>
                            <span>{reward.coinCost.toLocaleString()} hạt gạo</span>
                            <span>= {reward.vndValue.toLocaleString()}đ</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge variant={reward.isActive ? 'default' : 'secondary'}>
                          {reward.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {reward.stock === -1 ? 'Unlimited' : `${reward.stock} left`}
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
  );
}
