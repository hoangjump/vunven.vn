'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { formatCurrency, copyToClipboard } from '@/lib/utils';
import toast from 'react-hot-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Copy,
  Share2,
  Users,
  Loader2,
  Link2,
  Coins,
  Trophy,
  ExternalLink,
  ShoppingBag,
  HelpCircle,
  X,
  Gift,
  Calendar,
  Award,
  AlertCircle,
} from 'lucide-react';
import FadeIn from '@/components/animata/effects/fade-in';
import { StaggerContainer, StaggerItem } from '@/components/animata/effects/stagger';

// Leaderboard rewards configuration (1 hạt gạo = 10 VND)
const LEADERBOARD_REWARDS = [
  { rank: '1', xu: 50000, label: 'Top 1' },
  { rank: '2', xu: 30000, label: 'Top 2' },
  { rank: '3', xu: 20000, label: 'Top 3' },
  { rank: '4-10', xu: 5555, label: 'Top 4-10' },
  { rank: '11-100', xu: 1000, label: 'Top 11-100' },
];

// Helper function to get reward for a rank
function getRewardForRank(rank: number): number {
  if (rank === 1) return 50000;
  if (rank === 2) return 30000;
  if (rank === 3) return 20000;
  if (rank >= 4 && rank <= 10) return 5555;
  if (rank >= 11 && rank <= 100) return 1000;
  return 0;
}

// Rules Modal Component
function RulesModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-scrim backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-canvas rounded-md max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-card">
        {/* Header */}
        <div className="sticky top-0 bg-vv-orange text-on-primary p-6 rounded-t-md">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
            title="Đóng"
            aria-label="Đóng modal"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/20 rounded-md">
              <Gift className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-display-md text-on-primary">Thể lệ Share Deal</h2>
              <p className="text-on-primary/80 text-body-sm mt-1">Chia sẻ càng nhiều, thưởng càng lớn!</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Section 1: Share Deal Bonus */}
          <div className="bg-surface-soft rounded-md p-5 border border-hairline">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-surface-strong rounded-sm">
                <Coins className="w-5 h-5 text-ink" />
              </div>
              <h3 className="font-bold text-lg text-ink">1. Share Deal nhận hạt gạo bonus</h3>
            </div>
            <ul className="space-y-3 text-ink">
              <li className="flex gap-2">
                <span className="text-vv-orange mt-1">•</span>
                <span>Khi bạn thấy deal ngon, hãy chia sẻ link cho bạn bè. Nếu họ mua hàng qua link của bạn, bạn sẽ nhận được <strong className="text-primary">hạt gạo bonus</strong>!</span>
              </li>
              <li className="flex gap-2">
                <span className="text-vv-orange mt-1">•</span>
                <span>Đơn hàng của bạn bè càng lớn, <strong>hạt gạo bonus</strong> của bạn càng nhiều.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-vv-orange mt-1">•</span>
                <span className="text-vv-warning bg-surface-soft px-2 py-0.5 rounded">⚠️ Lưu ý: Share Deal chỉ áp dụng cho đơn hàng <strong>Shopee</strong> và <strong>Lazada</strong>.</span>
              </li>
            </ul>
          </div>

          {/* Section 2: Leaderboard */}
          <div className="bg-surface-soft rounded-md p-5 border border-hairline">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-surface-strong rounded-sm">
                <Trophy className="w-5 h-5 text-vv-warning" />
              </div>
              <h3 className="font-bold text-lg text-ink">2. Bảng vàng Share Deal</h3>
            </div>
            <ul className="space-y-3 text-ink">
              <li className="flex gap-2">
                <span className="text-vv-warning mt-1">•</span>
                <span>Vun Vén sẽ xếp hạng người dùng dựa trên <strong>tổng hạt gạo bonus</strong> đã tích lũy được trong tháng.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-vv-warning mt-1">•</span>
                <span>Bảng vàng được tính theo từng tháng và <strong>thưởng hạt gạo</strong> cho các hạng cao!</span>
              </li>
            </ul>
          </div>

          {/* Section 3: Timeline */}
          <div className="bg-surface-soft rounded-md p-5 border border-hairline">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-surface-strong rounded-sm">
                <Calendar className="w-5 h-5 text-vv-success" />
              </div>
              <h3 className="font-bold text-lg text-ink">3. Thời gian</h3>
            </div>
            <ul className="space-y-3 text-ink">
              <li className="flex gap-2">
                <span className="text-vv-success mt-1">•</span>
                <span>Bảng vàng ghi nhận từ <strong>0h ngày 1</strong> đến <strong>23h59 ngày cuối tháng</strong>.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-vv-success mt-1">•</span>
                <span>Dữ liệu được cập nhật mỗi ngày lúc <strong>18h30</strong>.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-vv-success mt-1">•</span>
                <span>Sau khi kết thúc tháng, Vun Vén sẽ rà soát trong <strong>3 ngày</strong>.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-vv-success mt-1">•</span>
                <span>Kết quả và phần thưởng được công bố vào <strong>0h ngày 4 hàng tháng</strong>.</span>
              </li>
            </ul>
          </div>

          {/* Section 4: Rewards */}
          <div className="bg-surface-soft rounded-md p-5 border border-hairline">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-surface-strong rounded-sm">
                <Award className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-bold text-lg text-ink">4. Phần thưởng hàng tháng</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {LEADERBOARD_REWARDS.map((reward) => (
                <div key={reward.rank} className="bg-canvas rounded-sm p-3 text-center border border-hairline shadow-card">
                  <div className="text-body-sm text-vv-textMuted mb-1">{reward.label}</div>
                  <div className="font-bold text-lg text-vv-orange">{reward.xu.toLocaleString()} hạt gạo</div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: Rules */}
          <div className="bg-surface-soft rounded-md p-5 border border-hairline">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-surface-strong rounded-sm">
                <AlertCircle className="w-5 h-5 text-vv-error" />
              </div>
              <h3 className="font-bold text-lg text-ink">5. Quy định</h3>
            </div>
            <ul className="space-y-3 text-ink">
              <li className="flex gap-2">
                <span className="text-vv-error mt-1">•</span>
                <span>hạt gạo bonus chỉ ghi nhận đối với đơn <strong>Shopee</strong> và <strong>Lazada</strong>.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-vv-error mt-1">•</span>
                <span>Chỉ tính hạt gạo từ đơn hàng mua qua <strong>đúng link deal</strong> bạn chia sẻ.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-vv-error mt-1">•</span>
                <span>Hạt gạo trạng thái <strong>chờ duyệt</strong> hoặc <strong>từ chối</strong> sẽ không được tính vào bảng xếp hạng.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-vv-error mt-1">•</span>
                <span>Tự mua hàng qua link của chính mình sẽ <strong>không nhận được bonus</strong>.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-surface-soft p-4 rounded-b-md border-t border-hairline">
          <Button onClick={onClose} className="w-full">
            Đã hiểu, đóng lại
          </Button>
        </div>
      </div>
    </div>
  );
}

// Types
interface ShareDeal {
  id: number;
  shareCode: string;
  platform: string;
  productUrl: string;
  shortenedUrl: string;
  productName?: string;
  productImage?: string;
  itemId?: string;
  shopId?: string;
  status: string;
  totalClicks: number;
  totalConversions: number;
  totalEarningsXu: number;
  createdAt: string;
  expiresAt: string;
}

interface ShareDealStats {
  totalShareDeals: number;
  activeShareDeals: number;
  totalClicks: number;
  totalConversions: number;
  totalEarningsXu: number;
  conversionRate: number;
}

interface LeaderboardEntry {
  rank: number;
  userId: number;
  userName: string;
  totalConversions: number;
  totalEarningsXu: number;
  isCurrentUser: boolean;
}

interface EarningsHistory {
  id: number;
  shareCode: string;
  productName?: string;
  orderAmount: number;
  bonusXu: number;
  status: string;
  createdAt: string;
}

// API calls
async function getFeatureStatus(): Promise<{ enabled: boolean; message: string }> {
  try {
    const response = await api.get('/share-deals/status');
    return response.data.data || response.data;
  } catch {
    // If API fails, assume feature is disabled
    return { enabled: false, message: 'Chức năng Share Deal đang được phát triển. Vui lòng quay lại sau!' };
  }
}

async function getMyStats(): Promise<ShareDealStats> {
  const response = await api.get('/share-deals/stats');
  return response.data.data || response.data;
}

async function getMyLinks(page = 1, limit = 10) {
  const response = await api.get(`/share-deals/my-links?page=${page}&limit=${limit}`);
  return response.data.data || response.data;
}

async function getMyEarnings(page = 1, limit = 10) {
  const response = await api.get(`/share-deals/my-earnings?page=${page}&limit=${limit}`);
  return response.data.data || response.data;
}

async function getLeaderboard(month?: string) {
  const params = month ? `?month=${month}` : '';
  const response = await api.get(`/share-deals/leaderboard${params}`);
  return response.data.data || response.data;
}

export default function ShareDealsPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [activeTab, setActiveTab] = useState('links');
  const [showRulesModal, setShowRulesModal] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  // Check if feature is enabled
  const { data: featureStatus, isLoading: loadingFeature } = useQuery({
    queryKey: ['share-deal-feature-status'],
    queryFn: getFeatureStatus,
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Queries
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['share-deal-stats'],
    queryFn: getMyStats,
    enabled: isAuthenticated,
  });

  const { data: linksData, isLoading: loadingLinks } = useQuery({
    queryKey: ['share-deal-links'],
    queryFn: () => getMyLinks(),
    enabled: isAuthenticated,
  });

  const { data: earningsData, isLoading: loadingEarnings } = useQuery({
    queryKey: ['share-deal-earnings'],
    queryFn: () => getMyEarnings(),
    enabled: isAuthenticated,
  });

  const { data: leaderboardData, isLoading: loadingLeaderboard } = useQuery({
    queryKey: ['share-deal-leaderboard'],
    queryFn: () => getLeaderboard(),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated || !user) {
    return null;
  }

  const handleCopyLink = async (url: string) => {
    const success = await copyToClipboard(url);
    if (success) {
      toast.success('Đã sao chép link!');
    }
  };

  const handleShare = async (url: string, productName?: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: productName || 'Sản phẩm HOT - Vun Vén',
          text: `Xem sản phẩm này đi! Mua qua link để được nhận hạt gạo nhé!`,
          url: url,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      handleCopyLink(url);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-700 border-green-200">Đang hoạt động</Badge>;
      case 'expired':
        return <Badge className="bg-gray-100 text-gray-600 border-gray-200">Hết hạn</Badge>;
      case 'disabled':
        return <Badge className="bg-red-100 text-red-700 border-red-200">Vô hiệu</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getConversionStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-700 border-green-200">Đã duyệt</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Chờ duyệt</Badge>;
      case 'flagged':
        return <Badge className="bg-orange-100 text-orange-700 border-orange-200">Đang xem xét</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-700 border-red-200">Từ chối</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const links = linksData?.data || [];
  const earnings = earningsData?.data || [];
  const leaderboard = leaderboardData?.entries || [];
  const currentUserRank = leaderboardData?.currentUserRank;

  // Show message when feature is disabled
  if (!loadingFeature && featureStatus && !featureStatus.enabled) {
    return (
      <div className="min-h-screen bg-canvas">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <div className="max-w-2xl mx-auto">
            <FadeIn>
              <Card className="border border-hairline shadow-card">
                <CardContent className="pt-10 pb-10 text-center">
                  <div className="w-20 h-20 mx-auto mb-6 bg-surface-soft rounded-full flex items-center justify-center">
                    <AlertCircle className="w-10 h-10 text-vv-warning" />
                  </div>
                  <h1 className="text-display-md text-ink mb-4">
                    🚧 Chức năng đang phát triển
                  </h1>
                  <p className="text-vv-textMuted mb-6 max-w-md mx-auto">
                    {featureStatus.message}
                  </p>
                  <div className="inline-flex items-center gap-2 bg-surface-soft px-4 py-2 rounded-full text-body-sm text-vv-textMuted">
                    <Gift className="w-4 h-4 text-primary" />
                    Sắp ra mắt - Chia sẻ link nhận Hạt gạo thưởng!
                  </div>
                  <div className="mt-6">
                    <Button
                      variant="outline"
                      onClick={() => router.push('/')}
                      className="border-primary text-primary hover:bg-primary hover:text-on-primary"
                    >
                      Quay về trang chủ
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </FadeIn>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Rules Modal */}
      <RulesModal isOpen={showRulesModal} onClose={() => setShowRulesModal(false)} />

      {/* Header */}
      <div className="border-b border-hairline-soft">
        <div className="mx-auto max-w-[1280px] px-4 py-section">
          <FadeIn>
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Share2 className="w-8 h-8 text-primary" />
                <h1 className="text-display-xl text-ink">
                  Share Deal
                </h1>
              </div>
              <p className="text-vv-textMuted text-body-md max-w-2xl mx-auto mb-4">
                Chia sẻ sản phẩm với bạn bè, nhận thêm hạt gạo khi họ mua hàng qua link của bạn!
              </p>
              
              {/* Rules Button */}
              <Button
                variant="outline"
                onClick={() => setShowRulesModal(true)}
                className="border-primary text-primary hover:bg-primary hover:text-on-primary transition-colors"
              >
                <HelpCircle className="w-4 h-4 mr-2" />
                Xem thể lệ &amp; phần thưởng
              </Button>
            </div>
          </FadeIn>

          {/* Stats Cards */}
          <StaggerContainer className="grid grid-cols-2 tablet:grid-cols-4 gap-4 mb-8">
            <StaggerItem>
              <Card className="border border-hairline shadow-card bg-canvas">
                <CardContent className="p-4 text-center">
                  <Link2 className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <div className="text-display-sm text-ink">
                    {loadingStats ? <Loader2 className="animate-spin mx-auto" /> : stats?.totalShareDeals || 0}
                  </div>
                  <div className="text-body-sm font-medium text-vv-textMuted">Links đã tạo</div>
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card className="border border-hairline shadow-card bg-canvas">
                <CardContent className="p-4 text-center">
                  <Users className="w-8 h-8 mx-auto mb-2 text-vv-success" />
                  <div className="text-display-sm text-ink">
                    {loadingStats ? <Loader2 className="animate-spin mx-auto" /> : stats?.totalClicks || 0}
                  </div>
                  <div className="text-body-sm font-medium text-vv-textMuted">Lượt click</div>
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card className="border border-hairline shadow-card bg-canvas">
                <CardContent className="p-4 text-center">
                  <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <div className="text-display-sm text-ink">
                    {loadingStats ? <Loader2 className="animate-spin mx-auto" /> : stats?.totalConversions || 0}
                  </div>
                  <div className="text-body-sm font-medium text-vv-textMuted">Đơn thành công</div>
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card className="border border-hairline shadow-card bg-canvas">
                <CardContent className="p-4 text-center">
                  <Coins className="w-8 h-8 mx-auto mb-2 text-vv-orange" />
                  <div className="text-display-sm text-vv-orange">
                    {loadingStats ? <Loader2 className="animate-spin mx-auto" /> : `${stats?.totalEarningsXu || 0} hạt gạo`}
                  </div>
                  <div className="text-body-sm font-medium text-vv-textMuted">Hạt gạo đã nhận</div>
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 pb-20">
        <div className="mx-auto max-w-[1280px]">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-surface-soft border border-hairline rounded-sm mb-6 shadow-card p-1">
              <TabsTrigger value="links" className="text-vv-textMuted font-medium data-[state=active]:bg-canvas data-[state=active]:text-primary data-[state=active]:shadow-card">
                <Share2 className="w-4 h-4 mr-2" />
                Links của tôi
              </TabsTrigger>
              <TabsTrigger value="earnings" className="text-vv-textMuted font-medium data-[state=active]:bg-canvas data-[state=active]:text-primary data-[state=active]:shadow-card">
                <Coins className="w-4 h-4 mr-2" />
                Lịch sử nhận hạt gạo
              </TabsTrigger>
              <TabsTrigger value="leaderboard" className="text-vv-textMuted font-medium data-[state=active]:bg-canvas data-[state=active]:text-primary data-[state=active]:shadow-card">
                <Trophy className="w-4 h-4 mr-2" />
                Bảng xếp hạng
              </TabsTrigger>
            </TabsList>

            {/* Links Tab */}
            <TabsContent value="links">
              <Card className="bg-canvas border border-hairline shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-ink">
                    <Share2 className="w-5 h-5 text-primary" />
                    Links đã chia sẻ ({links.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingLinks ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                  ) : links.length === 0 ? (
                    <div className="text-center py-8 text-vv-textMuted">
                      <Link2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Bạn chưa chia sẻ link nào</p>
                      <p className="text-body-sm mt-2">Truy cập trang <a href="/merchants" className="text-primary hover:underline">Ưu đãi</a> và click nút &quot;Chia sẻ&quot; trên sản phẩm để bắt đầu!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {links.map((link: ShareDeal) => (
                        <div
                          key={link.id}
                          className="bg-surface-soft rounded-sm p-4 border border-hairline"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-2">
                                {getStatusBadge(link.status)}
                                <span className="text-caption-sm text-vv-textMuted">
                                  {new Date(link.createdAt).toLocaleDateString('vi-VN')}
                                </span>
                              </div>
                              <p className="text-ink font-medium truncate mb-1">
                                {link.productName || 'Sản phẩm Shopee'}
                              </p>
                              <div className="flex items-center gap-2 text-body-sm text-vv-textMuted">
                                <code className="bg-surface-strong px-2 py-1 rounded text-caption-sm text-ink">
                                  {link.shareCode}
                                </code>
                                <span>•</span>
                                <span>{link.totalClicks} clicks</span>
                                <span>•</span>
                                <span>{link.totalConversions} đơn</span>
                                <span>•</span>
                                <span className="text-vv-warning font-medium">{link.totalEarningsXu} hạt gạo</span>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCopyLink(link.shortenedUrl)}
                              >
                                <Copy className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleShare(link.shortenedUrl, link.productName)}
                              >
                                <Share2 className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => window.open(link.productUrl, '_blank')}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Earnings Tab */}
            <TabsContent value="earnings">
              <Card className="bg-canvas border border-hairline shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-ink">
                    <Coins className="w-5 h-5 text-vv-warning" />
                    Lịch sử nhận hạt gạo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingEarnings ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                  ) : earnings.length === 0 ? (
                    <div className="text-center py-8 text-vv-textMuted">
                      <Coins className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Chưa có lượt nhận hạt gạo nào</p>
                      <p className="text-body-sm mt-2">Chia sẻ sản phẩm để bắt đầu kiếm hạt gạo!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {earnings.map((earning: EarningsHistory) => (
                        <div
                          key={earning.id}
                          className="bg-surface-soft rounded-sm p-4 border border-hairline flex items-center justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              {getConversionStatusBadge(earning.status)}
                              <span className="text-caption-sm text-vv-textMuted">
                                {new Date(earning.createdAt).toLocaleDateString('vi-VN')}
                              </span>
                            </div>
                            <p className="text-ink font-medium">
                              {earning.productName || `Share Code: ${earning.shareCode}`}
                            </p>
                            <p className="text-body-sm text-vv-textMuted">
                              Đơn hàng: {formatCurrency(earning.orderAmount)}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-display-sm font-bold text-vv-warning">
                              +{earning.bonusXu} hạt gạo
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Leaderboard Tab */}
            <TabsContent value="leaderboard">
              <Card className="bg-canvas border border-hairline shadow-card">
                <CardHeader>
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <CardTitle className="flex items-center gap-2 text-ink">
                      <Trophy className="w-5 h-5 text-vv-warning" />
                      Bảng xếp hạng tháng này
                    </CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowRulesModal(true)}
                      className="text-primary border-primary/50 hover:bg-primary/10"
                    >
                      <Gift className="w-4 h-4 mr-1" />
                      Xem phần thưởng
                    </Button>
                  </div>
                  
                  {/* Quick rewards preview */}
                  <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-hairline">
                    {LEADERBOARD_REWARDS.slice(0, 3).map((reward) => (
                      <div key={reward.rank} className="flex items-center gap-1 bg-surface-soft px-3 py-1 rounded-full text-body-sm">
                        <span className="text-vv-textMuted">{reward.label}:</span>
                        <span className="font-bold text-vv-warning">{reward.xu.toLocaleString()} hạt gạo</span>
                      </div>
                    ))}
                    <span className="text-vv-textMuted text-body-sm self-center">...</span>
                  </div>
                </CardHeader>
                <CardContent>
                  {loadingLeaderboard ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                  ) : leaderboard.length === 0 ? (
                    <div className="text-center py-8 text-vv-textMuted">
                      <Trophy className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Chưa có dữ liệu bảng xếp hạng</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Current user rank if not in top */}
                      {currentUserRank && !leaderboard.some((e: LeaderboardEntry) => e.isCurrentUser) && (
                        <div className="bg-primary/10 border border-primary/30 rounded-sm p-4 mb-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold text-lg text-primary">
                                #{currentUserRank.rank}
                              </div>
                              <div>
                                <p className="font-medium text-ink">Bạn</p>
                                <p className="text-body-sm text-vv-textMuted">
                                  {currentUserRank.totalConversions} đơn thành công
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-display-sm font-bold text-vv-warning">
                                {currentUserRank.totalEarningsXu} hạt gạo
                              </div>
                              {getRewardForRank(currentUserRank.rank) > 0 && (
                                <div className="text-caption-sm text-vv-success bg-vv-sproutSoft px-2 py-0.5 rounded-full mt-1 inline-block">
                                  🎁 +{getRewardForRank(currentUserRank.rank).toLocaleString()} hạt gạo
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Leaderboard list */}
                      {leaderboard.map((entry: LeaderboardEntry, index: number) => (
                        <div
                          key={entry.userId}
                          className={`rounded-sm p-4 flex items-center justify-between ${
                            entry.isCurrentUser
                              ? 'bg-primary/10 border border-primary/30'
                              : 'bg-surface-soft border border-hairline'
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                                index === 0
                                  ? 'bg-surface-soft text-vv-warning'
                                  : index === 1
                                  ? 'bg-surface-strong text-ink'
                                  : index === 2
                                  ? 'bg-surface-soft text-vv-orange'
                                  : 'bg-surface-strong text-vv-textMuted'
                              }`}
                            >
                              {index < 3 ? ['🥇', '🥈', '🥉'][index] : `#${entry.rank}`}
                            </div>
                            <div>
                              <p className={`font-medium ${entry.isCurrentUser ? 'text-primary' : 'text-ink'}`}>
                                {entry.userName}
                                {entry.isCurrentUser && ' (Bạn)'}
                              </p>
                              <p className="text-body-sm text-vv-textMuted">
                                {entry.totalConversions} đơn thành công
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-display-sm font-bold text-vv-warning">
                              {entry.totalEarningsXu} hạt gạo
                            </div>
                            {getRewardForRank(entry.rank) > 0 && (
                              <div className="text-caption-sm text-vv-success bg-vv-sproutSoft px-2 py-0.5 rounded-full mt-1 inline-block">
                                🎁 +{getRewardForRank(entry.rank).toLocaleString()} hạt gạo
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
