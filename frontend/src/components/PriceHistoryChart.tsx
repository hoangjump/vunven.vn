'use client';

import React, { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingDown, TrendingUp, Minus, Star, Package, MapPin, Loader2, X, BarChart3, ShoppingBag } from 'lucide-react';
import { fetchPriceHistory, formatPriceVN, PriceHistoryData } from '@/lib/priceHistory';

interface PriceHistoryChartProps {
  productUrl: string;
  onClose?: () => void;
}

export default function PriceHistoryChart({ productUrl, onClose }: PriceHistoryChartProps) {
  const [data, setData] = useState<PriceHistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      const result = await fetchPriceHistory(productUrl);
      
      if (result) {
        setData(result);
      } else {
        setError('Không thể tải lịch sử giá');
      }
      
      setLoading(false);
    };

    if (productUrl) {
      loadData();
    }
  }, [productUrl]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-scrim flex items-center justify-center z-50">
        <div className="bg-canvas rounded-md p-8 max-w-4xl w-full mx-4 max-h-[90vh] overflow-auto shadow-card">
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="w-12 h-12 text-vv-orange animate-spin mb-4" />
            <p className="text-vv-textMuted">Đang tải lịch sử giá...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="fixed inset-0 bg-scrim flex items-center justify-center z-50">
        <div className="bg-canvas rounded-md p-8 max-w-md w-full mx-4 shadow-card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-ink">Lịch sử giá</h3>
            {onClose && (
              <button onClick={onClose} className="p-1 hover:bg-surface-soft rounded-full">
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
          <p className="text-vv-error text-center py-8">{error || 'Không có dữ liệu'}</p>
        </div>
      </div>
    );
  }

  const { product, history, lowestPrice, highestPrice, currentPrice } = data;
  
  // Determine price trend
  const getTrend = () => {
    if (history.length < 2) return 'stable';
    const recentPrice = history[history.length - 1]?.price || 0;
    const previousPrice = history[history.length - 2]?.price || recentPrice;
    if (recentPrice < previousPrice) return 'down';
    if (recentPrice > previousPrice) return 'up';
    return 'stable';
  };

  const trend = getTrend();
  const TrendIcon = trend === 'down' ? TrendingDown : trend === 'up' ? TrendingUp : Minus;
  const trendColor = trend === 'down' ? 'text-vv-success' : trend === 'up' ? 'text-vv-error' : 'text-vv-textMuted';

  // Format data for chart
  const chartData = history.map((item) => ({
    ...item,
    displayPrice: item.price,
  }));

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-canvas shadow-card rounded-md p-3 border border-hairline">
          <p className="text-sm text-vv-textMuted">{payload[0].payload.date}</p>
          <p className="text-lg font-bold text-vv-orange">
            {formatPriceVN(payload[0].value)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="fixed inset-0 bg-scrim flex items-center justify-center z-50 p-4">
      <div className="bg-canvas rounded-md max-w-5xl w-full max-h-[90vh] overflow-auto shadow-card">
        {/* Header */}
        <div className="sticky top-0 bg-canvas border-b border-hairline-soft px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-vv-orange" />
            <h2 className="text-xl font-bold text-ink">Lịch sử giá sản phẩm</h2>
          </div>
          {onClose && (
            <button 
              onClick={onClose} 
              className="p-2 hover:bg-surface-soft rounded-full transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6">
          {/* Product Info */}
          {product && (
            <div className="mb-6 p-4 bg-surface-soft rounded-md border border-hairline-soft">
              {product.name && (
                <h3 className="font-semibold text-ink text-lg mb-3 line-clamp-2">
                  {product.name}
                </h3>
              )}
              
              <div className="flex flex-wrap gap-4 text-sm">
                {/* Current Price */}
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-vv-orange">
                    {formatPriceVN(product.priceNumber)}
                  </span>
                  {product.discount > 0 && (
                    <>
                      <span className="text-vv-textMuted line-through text-base">
                        {formatPriceVN(product.priceBeforeDiscountNumber)}
                      </span>
                      <span className="bg-vv-error text-on-primary px-2 py-0.5 rounded-sm text-xs font-medium">
                        -{product.discount}%
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="flex flex-wrap gap-4 mt-3 text-sm text-vv-textMuted">
                {product.ratingAvg && (
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    <span>{product.ratingAvg}</span>
                    <span className="text-vv-textMuted">({product.ratingCount})</span>
                  </div>
                )}
                {product.historicalSold && (
                  <div className="flex items-center gap-1">
                    <ShoppingBag className="w-4 h-4 text-vv-textMuted" />
                    <span>Đã bán {product.historicalSold}</span>
                  </div>
                )}
                {product.shopLocation && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-vv-textMuted" />
                    <span>{product.shopLocation}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Price Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-surface-soft rounded-md p-4">
              <p className="text-xs text-vv-textMuted uppercase tracking-wide">Giá hiện tại</p>
              <p className="text-xl font-bold text-ink mt-1">{formatPriceVN(currentPrice)}</p>
              <div className={`flex items-center gap-1 mt-1 ${trendColor}`}>
                <TrendIcon className="w-4 h-4" />
                <span className="text-xs">
                  {trend === 'down' ? 'Giảm' : trend === 'up' ? 'Tăng' : 'Ổn định'}
                </span>
              </div>
            </div>
            
            <div className="bg-surface-soft rounded-md p-4">
              <p className="text-xs text-vv-textMuted uppercase tracking-wide">Giá thấp nhất</p>
              <p className="text-xl font-bold text-vv-success mt-1">{formatPriceVN(lowestPrice)}</p>
              {currentPrice === lowestPrice && (
                <span className="text-xs text-vv-success bg-surface-strong px-2 py-0.5 rounded-sm mt-1 inline-block">
                  Đang ở giá tốt!
                </span>
              )}
            </div>
            
            <div className="bg-surface-soft rounded-md p-4">
              <p className="text-xs text-vv-textMuted uppercase tracking-wide">Giá cao nhất</p>
              <p className="text-xl font-bold text-vv-error mt-1">{formatPriceVN(highestPrice)}</p>
            </div>
            
            <div className="bg-surface-soft rounded-md p-4">
              <p className="text-xs text-vv-textMuted uppercase tracking-wide">Biến động</p>
              <p className="text-xl font-bold text-vv-orange mt-1">
                {highestPrice > 0 ? Math.round(((highestPrice - lowestPrice) / highestPrice) * 100) : 0}%
              </p>
              <span className="text-xs text-vv-textMuted">
                Chênh lệch {formatPriceVN(highestPrice - lowestPrice)}
              </span>
            </div>
          </div>

          {/* Chart */}
          {chartData.length > 0 ? (
            <div className="bg-canvas border border-hairline-soft rounded-md p-4">
              <h4 className="text-sm font-medium text-vv-textMuted mb-4">Biểu đồ giá theo thời gian</h4>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f47b20" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f47b20" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 11, fill: '#6a6a6a' }}
                      tickLine={false}
                      axisLine={{ stroke: '#dddddd' }}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#6a6a6a' }}
                      tickLine={false}
                      axisLine={{ stroke: '#dddddd' }}
                      tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke="#f47b20"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorPrice)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="bg-surface-soft rounded-md p-8 text-center">
              <Package className="w-12 h-12 text-vv-textMuted mx-auto mb-3 opacity-50" />
              <p className="text-vv-textMuted">Chưa có dữ liệu lịch sử giá</p>
            </div>
          )}

          {/* Data source */}
          <p className="text-xs text-vv-textMuted text-center mt-4">
            Dữ liệu từ giarevn.com • Chỉ mang tính chất tham khảo
          </p>
        </div>
      </div>
    </div>
  );
}
