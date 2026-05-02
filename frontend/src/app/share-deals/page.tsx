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
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-primary to-primary/80 text-white p-6 rounded-t-2xl">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
            title="Đóng"
            aria-label="Đóng modal"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/20 rounded-xl">
              <Gift className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Thể lệ Share Deal</h2>
              <p className="text-white/80 text-sm mt-1">Chia sẻ càng nhiều, thưởng càng lớn!</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Section 1: Share Deal Bonus */}
          <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Coins className="w-5 h-5 text-blue-600" />
              </div>
              <h3 className="font-bold text-lg text-gray-900">1. Share Deal nhận hạt gạo bonus</h3>
            </div>
            <ul className="space-y-3 text-gray-700">
              <li className="flex gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span>Khi bạn thấy deal ngon, hãy chia sẻ link cho bạn bè. Nếu họ mua hàng qua link của bạn, bạn sẽ nhận được <strong className="text-primary">hạt gạo bonus</strong>!</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span>Đơn hàng của bạn bè càng lớn, <strong>hạt gạo bonus</strong> của bạn càng nhiều.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded">⚠️ Lưu ý: Share Deal chỉ áp dụng cho đơn hàng <strong>Shopee</strong> và <strong>Lazada</strong>.</span>
              </li>
            </ul>
          </div>

          {/* Section 2: Leaderboard */}
          <div className="bg-yellow-50 rounded-xl p-5 border border-yellow-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Trophy className="w-5 h-5 text-yellow-600" />
              </div>
              <h3 className="font-bold text-lg text-gray-900">2. Bảng vàng Share Deal</h3>
            </div>
            <ul className="space-y-3 text-gray-700">
              <li className="flex gap-2">
                <span className="text-yellow-500 mt-1">•</span>
                <span>Vun Vén sẽ xếp hạng người dùng dựa trên <strong>tổng hạt gạo bonus</strong> đã tích lũy được trong tháng.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-yellow-500 mt-1">•</span>
                <span>Bảng vàng được tính theo từng tháng và <strong>thưởng hạt gạo</strong> cho các hạng cao!</span>
              </li>
            </ul>
          </div>

          {/* Section 3: Timeline */}
          <div className="bg-green-50 rounded-xl p-5 border border-green-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-green-100 rounded-lg">
                <Calendar className="w-5 h-5 text-green-600" />
              </div>
              <h3 className="font-bold text-lg text-gray-900">3. Thời gian</h3>
            </div>
            <ul className="space-y-3 text-gray-700">
              <li className="flex gap-2">
                <span className="text-green-500 mt-1">•</span>
                <span>Bảng vàng ghi nhận từ <strong>0h ngày 1</strong> đến <strong>23h59 ngày cuối tháng</strong>.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-green-500 mt-1">•</span>
                <span>Dữ liệu được cập nhật mỗi ngày lúc <strong>18h30</strong>.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-green-500 mt-1">•</span>
                <span>Sau khi kết thúc tháng, Vun Vén sẽ rà soát trong <strong>3 ngày</strong>.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-green-500 mt-1">•</span>
                <span>Kết quả và phần thưởng được công bố vào <strong>0h ngày 4 hàng tháng</strong>.</span>
              </li>
            </ul>
          </div>

          {/* Section 4: Rewards */}
          <div className="bg-purple-50 rounded-xl p-5 border border-purple-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Award className="w-5 h-5 text-purple-600" />
              </div>
              <h3 className="font-bold text-lg text-gray-900">4. Phần thưởng hàng tháng</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {LEADERBOARD_REWARDS.map((reward) => (
                <div key={reward.rank} className="bg-white rounded-lg p-3 text-center border border-purple-100 shadow-sm">
                  <div className="text-sm text-gray-500 mb-1">{reward.label}</div>
                  <div className="font-bold text-lg text-purple-600">{reward.xu.toLocaleString()} hạt gạo</div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: Rules */}
          <div className="bg-red-50 rounded-xl p-5 border border-red-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="font-bold text-lg text-gray-900">5. Quy định</h3>
            </div>
            <ul className="space-y-3 text-gray-700">
              <li className="flex gap-2">
                <span className="text-red-500 mt-1">•</span>
                <span>hạt gạo bonus chỉ ghi nhận đối với đơn <strong>Shopee</strong> và <strong>Lazada</strong>.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-red-500 mt-1">•</span>
                <span>Chỉ tính hạt gạo từ đơn hàng mua qua <strong>đúng link deal</strong> bạn chia sẻ.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-red-500 mt-1">•</span>
                <span>Hạt gạo trạng thái <strong>chờ duyệt</strong> hoặc <strong>từ chối</strong> sẽ không được tính vào bảng xếp hạng.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-red-500 mt-1">•</span>
                <span>Tự mua hàng qua link của chính mình sẽ <strong>không nhận được bonus</strong>.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 p-4 rounded-b-2xl border-t">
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
      <div className="min-h-screen bg-gray-50">
        <div className="pt-20 pb-10 px-4">
          <div className="max-w-2xl mx-auto">
            <FadeIn>
              <Card className="border-2 border-yellow-300 bg-gradient-to-br from-yellow-50 to-orange-50">
                <CardContent className="pt-10 pb-10 text-center">
                  <div className="w-20 h-20 mx-auto mb-6 bg-yellow-100 rounded-full flex items-center justify-center">
                    <AlertCircle className="w-10 h-10 text-yellow-600" />
                  </div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
                    🚧 Chức năng đang phát triển
                  </h1>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto">
                    {featureStatus.message}
                  </p>
                  <div className="inline-flex items-center gap-2 bg-white/70 px-4 py-2 rounded-full text-sm text-gray-500">
                    <Gift className="w-4 h-4 text-primary" />
                    Sắp ra mắt - Chia sẻ link nhận Hạt gạo thưởng!
                  </div>
                  <div className="mt-6">
                    <Button
                      variant="outline"
                      onClick={() => router.push('/')}
                      className="border-primary text-primary hover:bg-primary hover:text-white"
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
    <div className="min-h-screen bg-gray-50">
      {/* Rules Modal */}
      <RulesModal isOpen={showRulesModal} onClose={() => setShowRulesModal(false)} />

      {/* Header */}
      <div className="pt-20 pb-10 px-4">
        <div className="max-w-6xl mx-auto">
          <FadeIn>
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Share2 className="w-8 h-8 text-primary" />
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                  Share Deal
                </h1>
              </div>
              <p className="text-gray-700 max-w-2xl mx-auto mb-4">
                Chia sẻ sản phẩm với bạn bè, nhận thêm hạt gạo khi họ mua hàng qua link của bạn!
              </p>
              
              {/* Rules Button */}
              <Button
                variant="outline"
                onClick={() => setShowRulesModal(true)}
                className="border-primary text-primary hover:bg-primary hover:text-white transition-colors"
              >
                <HelpCircle className="w-4 h-4 mr-2" />
                Xem thể lệ & phần thưởng
              </Button>
            </div>
          </FadeIn>

          {/* Stats Cards */}
          <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StaggerItem>
              <Card className="border-2 border-blue-100 bg-gradient-to-br from-blue-50 to-white shadow-sm">
                <CardContent className="p-4 text-center">
                  <Link2 className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                  <div className="text-2xl font-bold text-gray-900">
                    {loadingStats ? <Loader2 className="animate-spin mx-auto" /> : stats?.totalShareDeals || 0}
                  </div>
                  <div className="text-sm font-medium text-gray-700">Links đã tạo</div>
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card className="border-2 border-green-100 bg-gradient-to-br from-green-50 to-white shadow-sm">
                <CardContent className="p-4 text-center">
                  <Users className="w-8 h-8 mx-auto mb-2 text-green-600" />
                  <div className="text-2xl font-bold text-gray-900">
                    {loadingStats ? <Loader2 className="animate-spin mx-auto" /> : stats?.totalClicks || 0}
                  </div>
                  <div className="text-sm font-medium text-gray-700">Lượt click</div>
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card className="border-2 border-purple-100 bg-gradient-to-br from-purple-50 to-white shadow-sm">
                <CardContent className="p-4 text-center">
                  <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                  <div className="text-2xl font-bold text-gray-900">
                    {loadingStats ? <Loader2 className="animate-spin mx-auto" /> : stats?.totalConversions || 0}
                  </div>
                  <div className="text-sm font-medium text-gray-700">Đơn thành công</div>
                </CardContent>
              </Card>
            </StaggerItem>
            <StaggerItem>
              <Card className="border-2 border-yellow-100 bg-gradient-to-br from-yellow-50 to-white shadow-sm">
                <CardContent className="p-4 text-center">
                  <Coins className="w-8 h-8 mx-auto mb-2 text-yellow-600" />
                  <div className="text-2xl font-bold text-orange-600">
                    {loadingStats ? <Loader2 className="animate-spin mx-auto" /> : `${stats?.totalEarningsXu || 0} hạt gạo`}
                  </div>
                  <div className="text-sm font-medium text-gray-700">Hạt gạo đã nhận</div>
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 pb-20">
        <div className="max-w-6xl mx-auto">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-gray-100 border rounded-lg mb-6 shadow-sm p-1">
              <TabsTrigger value="links" className="text-gray-600 font-medium data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
                <Share2 className="w-4 h-4 mr-2" />
                Links của tôi
              </TabsTrigger>
              <TabsTrigger value="earnings" className="text-gray-600 font-medium data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
                <Coins className="w-4 h-4 mr-2" />
                Lịch sử nhận hạt gạo
              </TabsTrigger>
              <TabsTrigger value="leaderboard" className="text-gray-600 font-medium data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
                <Trophy className="w-4 h-4 mr-2" />
                Bảng xếp hạng
              </TabsTrigger>
            </TabsList>

            {/* Links Tab */}
            <TabsContent value="links">
              <Card className="bg-white border shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-gray-900">
                    <Share2 className="w-5 h-5 text-blue-500" />
                    Links đã chia sẻ ({links.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingLinks ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                  ) : links.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Link2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Bạn chưa chia sẻ link nào</p>
                      <p className="text-sm mt-2">Truy cập trang <a href="/merchants" className="text-primary hover:underline">Ưu đãi</a> và click nút "Chia sẻ" trên sản phẩm để bắt đầu!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {links.map((link: ShareDeal) => (
                        <div
                          key={link.id}
                          className="bg-gray-50 rounded-lg p-4 border border-gray-200"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-2">
                                {getStatusBadge(link.status)}
                                <span className="text-xs text-gray-400">
                                  {new Date(link.createdAt).toLocaleDateString('vi-VN')}
                                </span>
                              </div>
                              <p className="text-gray-900 font-medium truncate mb-1">
                                {link.productName || 'Sản phẩm Shopee'}
                              </p>
                              <div className="flex items-center gap-2 text-sm text-gray-500">
                                <code className="bg-gray-200 px-2 py-1 rounded text-xs text-gray-700">
                                  {link.shareCode}
                                </code>
                                <span>•</span>
                                <span>{link.totalClicks} clicks</span>
                                <span>•</span>
                                <span>{link.totalConversions} đơn</span>
                                <span>•</span>
                                <span className="text-yellow-600 font-medium">{link.totalEarningsXu} hạt gạo</span>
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
              <Card className="bg-white border shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-gray-900">
                    <Coins className="w-5 h-5 text-yellow-500" />
                    Lịch sử nhận hạt gạo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingEarnings ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                  ) : earnings.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Coins className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Chưa có lượt nhận hạt gạo nào</p>
                      <p className="text-sm mt-2">Chia sẻ sản phẩm để bắt đầu kiếm hạt gạo!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {earnings.map((earning: EarningsHistory) => (
                        <div
                          key={earning.id}
                          className="bg-gray-50 rounded-lg p-4 border border-gray-200 flex items-center justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              {getConversionStatusBadge(earning.status)}
                              <span className="text-xs text-gray-400">
                                {new Date(earning.createdAt).toLocaleDateString('vi-VN')}
                              </span>
                            </div>
                            <p className="text-gray-900 font-medium">
                              {earning.productName || `Share Code: ${earning.shareCode}`}
                            </p>
                            <p className="text-sm text-gray-500">
                              Đơn hàng: {formatCurrency(earning.orderAmount)}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-yellow-600">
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
              <Card className="bg-white border shadow-sm">
                <CardHeader>
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <CardTitle className="flex items-center gap-2 text-gray-900">
                      <Trophy className="w-5 h-5 text-yellow-500" />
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
                  <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t">
                    {LEADERBOARD_REWARDS.slice(0, 3).map((reward) => (
                      <div key={reward.rank} className="flex items-center gap-1 bg-yellow-50 px-3 py-1 rounded-full text-sm">
                        <span className="text-gray-600">{reward.label}:</span>
                        <span className="font-bold text-yellow-600">{reward.xu.toLocaleString()} hạt gạo</span>
                      </div>
                    ))}
                    <span className="text-gray-400 text-sm self-center">...</span>
                  </div>
                </CardHeader>
                <CardContent>
                  {loadingLeaderboard ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                  ) : leaderboard.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Trophy className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Chưa có dữ liệu bảng xếp hạng</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Current user rank if not in top */}
                      {currentUserRank && !leaderboard.some((e: LeaderboardEntry) => e.isCurrentUser) && (
                        <div className="bg-primary/10 border border-primary/30 rounded-lg p-4 mb-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold text-lg text-primary">
                                #{currentUserRank.rank}
                              </div>
                              <div>
                                <p className="font-medium text-gray-900">Bạn</p>
                                <p className="text-sm text-gray-500">
                                  {currentUserRank.totalConversions} đơn thành công
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xl font-bold text-yellow-600">
                                {currentUserRank.totalEarningsXu} hạt gạo
                              </div>
                              {getRewardForRank(currentUserRank.rank) > 0 && (
                                <div className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full mt-1 inline-block">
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
                          className={`rounded-lg p-4 flex items-center justify-between ${
                            entry.isCurrentUser
                              ? 'bg-primary/10 border border-primary/30'
                              : 'bg-gray-50 border border-gray-200'
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
                                index === 0
                                  ? 'bg-yellow-100 text-yellow-600'
                                  : index === 1
                                  ? 'bg-gray-200 text-gray-600'
                                  : index === 2
                                  ? 'bg-orange-100 text-orange-600'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {index < 3 ? ['🥇', '🥈', '🥉'][index] : `#${entry.rank}`}
                            </div>
                            <div>
                              <p className={`font-medium ${entry.isCurrentUser ? 'text-primary' : 'text-gray-900'}`}>
                                {entry.userName}
                                {entry.isCurrentUser && ' (Bạn)'}
                              </p>
                              <p className="text-sm text-gray-500">
                                {entry.totalConversions} đơn thành công
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xl font-bold text-yellow-600">
                              {entry.totalEarningsXu} hạt gạo
                            </div>
                            {getRewardForRank(entry.rank) > 0 && (
                              <div className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full mt-1 inline-block">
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
