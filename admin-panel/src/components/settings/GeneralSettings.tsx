'use client';

import { useState, useEffect } from 'react';
import {
  RefreshCw, AlertCircle, CheckCircle, XCircle,
  Coins, Bot, ShoppingBag, Database, Clock,
  ArrowUpDown, ArrowDownToLine, Gift, Trophy
} from 'lucide-react';
import { adminService } from '@/lib/api';

interface BotWebhook {
  url?: string;
  hasCustomCertificate?: boolean;
  pendingUpdateCount?: number;
  lastErrorDate?: string | null;
  lastErrorMessage?: string | null;
  error?: string;
}

interface TelegramBot {
  name: string;
  hasToken: boolean;
  webhook: BotWebhook | null;
}

interface CoinConfig {
  cashbackRate?: number;
  withdrawRate?: number;
  minWithdrawCoins?: number;
  maxWithdrawCoins?: number | null;
  referralBonusCoins?: number;
  refereeBonusCoins?: number;
}

interface RankConfig {
  name: string;
  nameVi: string;
  cashbackMin: number;
  cashbackMax: number;
  avgCashback: number;
  companyRetention: number;
}

interface OrderStats {
  total: number;
  pending: number;
  approved: number;
  completed: number;
  rejected: number;
}

interface ShopeeSyncStatus {
  lastSyncAt: string | null;
  lastSyncStatus: string;
  lastSyncError: string | null;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  orders: OrderStats;
}

interface SystemInfo {
  nodeEnv: string;
  minWithdrawalAmount: string;
  frontendUrl: string;
  apiUrl: string;
}

interface SystemStatus {
  coinConfig: CoinConfig;
  rankConfigs: RankConfig[];
  telegramBots: TelegramBot[];
  shopeeSyncStatus: ShopeeSyncStatus;
  systemInfo: SystemInfo;
}

function StatusBadge({ status }: { status: 'ok' | 'warning' | 'error' | 'off' }) {
  const styles = {
    ok: 'bg-green-100 text-green-700',
    warning: 'bg-yellow-100 text-yellow-700',
    error: 'bg-red-100 text-red-700',
    off: 'bg-gray-100 text-gray-500',
  };
  const labels = { ok: 'Hoạt động', warning: 'Cảnh báo', error: 'Lỗi', off: 'Tắt' };
  const icons = {
    ok: <CheckCircle className="h-3 w-3" />,
    warning: <AlertCircle className="h-3 w-3" />,
    error: <XCircle className="h-3 w-3" />,
    off: <XCircle className="h-3 w-3" />,
  };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}>
      {icons[status]}
      {labels[status]}
    </span>
  );
}

function getBotStatus(bot: TelegramBot): 'ok' | 'warning' | 'error' | 'off' {
  if (!bot.hasToken) return 'off';
  if (!bot.webhook) return 'error';
  if (bot.webhook.error) return 'error';
  if (!bot.webhook.url) return 'off';
  if (bot.webhook.lastErrorMessage) return 'warning';
  return 'ok';
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

function formatVND(amount: number | string): string {
  const num = typeof amount === 'string' ? parseInt(amount) : amount;
  return new Intl.NumberFormat('vi-VN').format(num) + ' ₫';
}

export default function GeneralSettings() {
  const [data, setData] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reRegistering, setReRegistering] = useState(false);
  const [reRegisterResult, setReRegisterResult] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminService.getSystemStatus();
      setData(res.data || res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải trạng thái hệ thống';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleReRegisterWebhooks = async () => {
    try {
      setReRegistering(true);
      setReRegisterResult(null);
      const res = await adminService.reRegisterWebhooks();
      const results = (res.data || res) as Array<{ name: string; success: boolean; message: string }>;
      const summary = results.map(r => `${r.success ? '✅' : '❌'} ${r.name}`).join('  |  ');
      setReRegisterResult(summary);
      // Refresh status after re-registration
      await fetchStatus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể đăng ký lại webhook';
      setReRegisterResult(`❌ ${msg}`);
    } finally {
      setReRegistering(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw className="h-6 w-6 text-blue-500 animate-spin" />
        <span className="ml-2 text-gray-500">Đang tải trạng thái hệ thống...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Trạng thái hệ thống</h2>
          <p className="text-gray-500 text-sm mt-1">Tổng quan cấu hình và trạng thái các dịch vụ</p>
        </div>
        <button
          onClick={fetchStatus}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded">
          <div className="flex items-center">
            <AlertCircle className="h-4 w-4 text-red-500 mr-2" />
            <span className="text-red-700 text-sm">{error}</span>
          </div>
        </div>
      )}

      {data && (
        <>
          {/* Coin Config */}
          <div className="bg-white rounded-lg border p-5">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Coins className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Cấu hình hạt gạo & Đổi thưởng</h3>
                <p className="text-xs text-gray-500">Tỷ lệ quy đổi, giới hạn rút, thưởng giới thiệu</p>
              </div>
            </div>

            {Object.keys(data.coinConfig).length === 0 ? (
              <p className="text-sm text-gray-400 italic">Chưa có cấu hình coin_config trong DB</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-1 mb-1">
                    <ArrowUpDown className="h-3 w-3 text-gray-400" />
                    <h4 className="text-xs font-medium text-gray-500">Quy đổi VNĐ → hạt gạo</h4>
                  </div>
                  <p className="font-semibold text-gray-900">{data.coinConfig.cashbackRate ?? '—'} VNĐ = 1 hạt gạo</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-1 mb-1">
                    <ArrowDownToLine className="h-3 w-3 text-gray-400" />
                    <h4 className="text-xs font-medium text-gray-500">Quy đổi hạt gạo → VNĐ</h4>
                  </div>
                  <p className="font-semibold text-gray-900">1 hạt gạo = {data.coinConfig.withdrawRate ?? '—'} VNĐ</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-1 mb-1">
                    <Coins className="h-3 w-3 text-gray-400" />
                    <h4 className="text-xs font-medium text-gray-500">Rút tối thiểu</h4>
                  </div>
                  <p className="font-semibold text-gray-900">
                    {data.coinConfig.minWithdrawCoins?.toLocaleString('vi-VN') ?? '—'} hạt gạo
                    <span className="text-xs text-gray-400 ml-1">
                      = {((data.coinConfig.minWithdrawCoins ?? 0) * (data.coinConfig.withdrawRate ?? 10)).toLocaleString('vi-VN')}₫
                    </span>
                  </p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-1 mb-1">
                    <Coins className="h-3 w-3 text-gray-400" />
                    <h4 className="text-xs font-medium text-gray-500">Rút tối đa</h4>
                  </div>
                  <p className="font-semibold text-gray-900">
                    {data.coinConfig.maxWithdrawCoins
                      ? data.coinConfig.maxWithdrawCoins.toLocaleString('vi-VN') + ' hạt gạo'
                      : 'Không giới hạn'}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-1 mb-1">
                    <Gift className="h-3 w-3 text-gray-400" />
                    <h4 className="text-xs font-medium text-gray-500">Thưởng giới thiệu</h4>
                  </div>
                  <p className="font-semibold text-gray-900">
                    {data.coinConfig.referralBonusCoins?.toLocaleString('vi-VN') ?? '—'} hạt gạo
                  </p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-1 mb-1">
                    <Gift className="h-3 w-3 text-gray-400" />
                    <h4 className="text-xs font-medium text-gray-500">Thưởng người được mời</h4>
                  </div>
                  <p className="font-semibold text-gray-900">
                    {data.coinConfig.refereeBonusCoins?.toLocaleString('vi-VN') ?? '—'} hạt gạo
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Rank Cashback Config */}
          <div className="bg-white rounded-lg border p-5">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Trophy className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Cashback theo Rank</h3>
                <p className="text-xs text-gray-500">Mức hạt gạo thưởng được random trong khoảng min–max theo rank user</p>
              </div>
            </div>

            {data.rankConfigs.length === 0 ? (
              <p className="text-sm text-gray-400 italic">Chưa có cấu hình rank</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="pb-2 font-medium text-gray-500 text-xs">Rank</th>
                      <th className="pb-2 font-medium text-gray-500 text-xs text-center">Cashback User</th>
                      <th className="pb-2 font-medium text-gray-500 text-xs text-center">TB thực tế</th>
                      <th className="pb-2 font-medium text-gray-500 text-xs text-center">Công ty giữ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rankConfigs.map((rank, idx) => (
                      <tr key={idx} className="border-b last:border-0">
                        <td className="py-2.5">
                          <span className="font-medium text-gray-900">{rank.nameVi}</span>
                          <span className="text-gray-400 text-xs ml-1">({rank.name})</span>
                        </td>
                        <td className="py-2.5 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                            {rank.cashbackMin}% – {rank.cashbackMax}%
                          </span>
                        </td>
                        <td className="py-2.5 text-center font-semibold text-blue-600">{rank.avgCashback}%</td>
                        <td className="py-2.5 text-center text-gray-500">{rank.companyRetention}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-700">
                💡 Tỷ lệ cashback được <strong>random trong khoảng min–max</strong> mỗi đơn, theo rank của user.
                Chỉnh sửa chi tiết ở tab <strong>Cấu hình Rank</strong>.
              </p>
            </div>
          </div>

          {/* Telegram Bots */}
          <div className="bg-white rounded-lg border p-5">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Bot className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Telegram Bots</h3>
                  <p className="text-xs text-gray-500">Trạng thái webhook và kết nối các bot Telegram</p>
                </div>
              </div>
              <button
                onClick={handleReRegisterWebhooks}
                disabled={reRegistering}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50 text-xs font-medium"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${reRegistering ? 'animate-spin' : ''}`} />
                {reRegistering ? 'Đang đăng ký...' : 'Đăng ký lại webhook'}
              </button>
            </div>

            {reRegisterResult && (
              <div className="mb-3 p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-700">
                {reRegisterResult}
              </div>
            )}

            <div className="space-y-3">
              {data.telegramBots.map((bot, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900 text-sm">{bot.name}</h4>
                    <StatusBadge status={getBotStatus(bot)} />
                  </div>
                  {!bot.hasToken ? (
                    <p className="text-xs text-gray-400">Token chưa được cấu hình</p>
                  ) : bot.webhook && !bot.webhook.error ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-500">Webhook: </span>
                        <span className="text-gray-700 break-all">
                          {bot.webhook.url || <span className="text-gray-400 italic">Chưa set</span>}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500">Pending: </span>
                        <span className={`font-medium ${(bot.webhook.pendingUpdateCount ?? 0) > 0 ? 'text-yellow-600' : 'text-gray-700'}`}>
                          {bot.webhook.pendingUpdateCount ?? 0} updates
                        </span>
                      </div>
                      {bot.webhook.lastErrorMessage && (
                        <div className="col-span-2">
                          <span className="text-red-500">Lỗi gần nhất: </span>
                          <span className="text-red-600">{bot.webhook.lastErrorMessage}</span>
                          {bot.webhook.lastErrorDate && (
                            <span className="text-gray-400 ml-1">({formatDate(bot.webhook.lastErrorDate)})</span>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-red-400">Không thể kết nối Telegram API</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Shopee Sync */}
          <div className="bg-white rounded-lg border p-5">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 bg-orange-100 rounded-lg">
                <ShoppingBag className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Shopee Sync</h3>
                <p className="text-xs text-gray-500">Trạng thái đồng bộ đơn hàng Shopee</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-1 mb-1">
                  <Clock className="h-3 w-3 text-gray-400" />
                  <h4 className="text-xs font-medium text-gray-500">Lần sync cuối</h4>
                </div>
                <p className="font-semibold text-gray-900 text-sm">
                  {formatDate(data.shopeeSyncStatus.lastSyncAt)}
                </p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500 mb-1">Trạng thái</h4>
                <StatusBadge
                  status={
                    data.shopeeSyncStatus.lastSyncStatus === 'success' ? 'ok'
                    : data.shopeeSyncStatus.lastSyncStatus === 'failed' ? 'error'
                    : data.shopeeSyncStatus.lastSyncStatus === 'in_progress' ? 'warning'
                    : 'off'
                  }
                />
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500 mb-1">Auto Sync</h4>
                <p className="font-semibold text-gray-900 text-sm">
                  {data.shopeeSyncStatus.autoSyncEnabled
                    ? `Mỗi ${data.shopeeSyncStatus.syncIntervalMinutes} phút`
                    : 'Tắt'}
                </p>
              </div>
            </div>

            {data.shopeeSyncStatus.lastSyncError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-xs text-red-600">
                  <strong>Lỗi sync:</strong> {data.shopeeSyncStatus.lastSyncError}
                </p>
              </div>
            )}

            {/* Order Stats */}
            <h4 className="text-sm font-medium text-gray-700 mb-2">Thống kê đơn hàng Shopee</h4>
            <div className="grid grid-cols-5 gap-2">
              <div className="p-2 bg-blue-50 rounded-lg text-center">
                <p className="text-lg font-bold text-blue-700">
                  {data.shopeeSyncStatus.orders.total.toLocaleString('vi-VN')}
                </p>
                <p className="text-[10px] text-blue-500">Tổng</p>
              </div>
              <div className="p-2 bg-yellow-50 rounded-lg text-center">
                <p className="text-lg font-bold text-yellow-700">
                  {data.shopeeSyncStatus.orders.pending.toLocaleString('vi-VN')}
                </p>
                <p className="text-[10px] text-yellow-500">Pending</p>
              </div>
              <div className="p-2 bg-green-50 rounded-lg text-center">
                <p className="text-lg font-bold text-green-700">
                  {data.shopeeSyncStatus.orders.approved.toLocaleString('vi-VN')}
                </p>
                <p className="text-[10px] text-green-500">Approved</p>
              </div>
              <div className="p-2 bg-emerald-50 rounded-lg text-center">
                <p className="text-lg font-bold text-emerald-700">
                  {data.shopeeSyncStatus.orders.completed.toLocaleString('vi-VN')}
                </p>
                <p className="text-[10px] text-emerald-500">Completed</p>
              </div>
              <div className="p-2 bg-red-50 rounded-lg text-center">
                <p className="text-lg font-bold text-red-700">
                  {data.shopeeSyncStatus.orders.rejected.toLocaleString('vi-VN')}
                </p>
                <p className="text-[10px] text-red-500">Rejected</p>
              </div>
            </div>
          </div>

          {/* System Info */}
          <div className="bg-white rounded-lg border p-5">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Database className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Thông tin hệ thống</h3>
                <p className="text-xs text-gray-500">Cấu hình server và môi trường</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500">Môi trường</h4>
                <p className="font-semibold text-gray-900">{data.systemInfo.nodeEnv}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500">Min đổi thưởng</h4>
                <p className="font-semibold text-gray-900">
                  {formatVND(data.systemInfo.minWithdrawalAmount)}
                </p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500">Frontend</h4>
                <p className="font-semibold text-gray-900 text-xs break-all">
                  {data.systemInfo.frontendUrl || '—'}
                </p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500">API</h4>
                <p className="font-semibold text-gray-900 text-xs break-all">
                  {data.systemInfo.apiUrl || '—'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500">Database</h4>
                <p className="font-semibold text-gray-900">PostgreSQL 15</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500">Cache</h4>
                <p className="font-semibold text-gray-900">Redis 7</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500">Backend</h4>
                <p className="font-semibold text-gray-900">NestJS</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500">Admin Panel</h4>
                <p className="font-semibold text-gray-900">Next.js 14</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
