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
import { TrendingDown, TrendingUp, Minus, Star, MapPin, ShoppingBag } from 'lucide-react';
import { fetchPriceHistory, formatPriceVN, PriceHistoryData } from '@/lib/priceHistory';
import { TedLoader } from '@/components/ui/ted-loader';

interface PriceHistoryInlineProps {
  productUrl: string;
}

// Cute loading with TedLoader
function CuteLoader() {
  return (
    <div className="mt-3 md:mt-4 p-4 md:p-6 bg-surface-soft rounded-md border border-hairline-soft">
      <div className="flex flex-col items-center justify-center py-2 md:py-4">
        <TedLoader size="md" />
        <p className="mt-2 md:mt-3 text-vv-orange font-medium text-sm md:text-base">
          Đang tải lịch sử giá...
        </p>
        <p className="text-xs md:text-sm text-vv-textMuted mt-1">
          Chờ Ted xíu nhé! 🔍
        </p>
      </div>
    </div>
  );
}

export default function PriceHistoryInline({ productUrl }: PriceHistoryInlineProps) {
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
    return <CuteLoader />;
  }

  if (error || !data) {
    return (
      <div className="mt-4 p-4 bg-surface-soft rounded-md border border-hairline-soft">
        <p className="text-vv-textMuted text-center text-sm">
          😅 {error || 'Chưa có dữ liệu lịch sử giá cho sản phẩm này'}
        </p>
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
    <div className="mt-3 md:mt-4 bg-canvas rounded-md border border-hairline-soft overflow-hidden">
      {/* Header */}
      <div className="px-3 md:px-4 py-2 md:py-3 bg-surface-soft border-b border-hairline-soft">
        <div className="flex items-center gap-1.5 md:gap-2">
          <span className="text-lg md:text-xl">📊</span>
          <h3 className="font-semibold text-ink text-sm md:text-base">Lịch sử giá sản phẩm</h3>
        </div>
      </div>

      <div className="p-3 md:p-4">
        {/* Product Info */}
        {product && (
          <div className="mb-3 md:mb-4 p-2.5 md:p-3 bg-surface-soft rounded-md">
            {product.name && (
              <h4 className="font-medium text-ink text-xs md:text-sm line-clamp-2 mb-1.5 md:mb-2">
                {product.name}
              </h4>
            )}
            
            <div className="flex flex-wrap items-center gap-2 md:gap-3 text-sm">
              {/* Current Price */}
              <span className="text-base md:text-lg font-bold text-vv-orange">
                {formatPriceVN(product.priceNumber)}
              </span>
              {product.discount > 0 && (
                <>
                  <span className="text-vv-textMuted line-through text-xs md:text-sm">
                    {formatPriceVN(product.priceBeforeDiscountNumber)}
                  </span>
                  <span className="bg-vv-error text-on-primary px-1.5 py-0.5 rounded-sm text-[10px] md:text-xs font-medium">
                    -{product.discount}%
                  </span>
                </>
              )}
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-2 md:gap-3 mt-1.5 md:mt-2 text-[10px] md:text-xs text-vv-textMuted">
              {product.ratingAvg && (
                <div className="flex items-center gap-1">
                  <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                  <span>{product.ratingAvg} ({product.ratingCount})</span>
                </div>
              )}
              {product.historicalSold && (
                <div className="flex items-center gap-1">
                  <ShoppingBag className="w-3 h-3" />
                  <span>Đã bán {product.historicalSold}</span>
                </div>
              )}
              {product.shopLocation && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>{product.shopLocation}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Price Stats - Compact */}
        <div className="grid grid-cols-4 gap-1.5 md:gap-2 mb-3 md:mb-4">
          <div className="bg-surface-soft rounded-md p-1.5 md:p-2 text-center">
            <p className="text-[8px] md:text-[10px] text-vv-textMuted uppercase">Hiện tại</p>
            <p className="text-[10px] md:text-sm font-bold text-ink">{formatPriceVN(currentPrice)}</p>
            <div className={`flex items-center justify-center gap-0.5 ${trendColor}`}>
              <TrendIcon className="w-2.5 h-2.5 md:w-3 md:h-3" />
              <span className="text-[8px] md:text-[10px]">
                {trend === 'down' ? 'Giảm' : trend === 'up' ? 'Tăng' : 'Ổn định'}
              </span>
            </div>
          </div>
          
          <div className="bg-surface-soft rounded-md p-1.5 md:p-2 text-center">
            <p className="text-[8px] md:text-[10px] text-vv-textMuted uppercase">Thấp</p>
            <p className="text-[10px] md:text-sm font-bold text-vv-success">{formatPriceVN(lowestPrice)}</p>
            {currentPrice === lowestPrice && (
              <span className="text-[8px] md:text-[10px] text-vv-success">🔥 Rẻ!</span>
            )}
          </div>
          
          <div className="bg-surface-soft rounded-md p-1.5 md:p-2 text-center">
            <p className="text-[8px] md:text-[10px] text-vv-textMuted uppercase">Cao</p>
            <p className="text-[10px] md:text-sm font-bold text-vv-error">{formatPriceVN(highestPrice)}</p>
          </div>
          
          <div className="bg-surface-soft rounded-md p-1.5 md:p-2 text-center">
            <p className="text-[8px] md:text-[10px] text-vv-textMuted uppercase">Biến</p>
            <p className="text-[10px] md:text-sm font-bold text-vv-orange">
              {highestPrice > 0 ? Math.round(((highestPrice - lowestPrice) / highestPrice) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* Chart */}
        {chartData.length > 0 ? (
          <div className="h-[140px] md:h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPriceInline" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f47b20" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f47b20" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 8, fill: '#6a6a6a' }}
                  tickLine={false}
                  axisLine={{ stroke: '#dddddd' }}
                />
                <YAxis 
                  tick={{ fontSize: 8, fill: '#6a6a6a' }}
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
                  fill="url(#colorPriceInline)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="bg-surface-soft rounded-md p-3 md:p-4 text-center">
            <p className="text-vv-textMuted text-xs md:text-sm">📈 Chưa có dữ liệu biểu đồ</p>
          </div>
        )}

        {/* Footer */}
        <p className="text-[9px] md:text-[10px] text-vv-textMuted text-center mt-2 md:mt-3">
          Nguồn: vunven.vn • Chỉ mang tính tham khảo
        </p>
      </div>
    </div>
  );
}
