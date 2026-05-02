'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { EventPrize } from '@/lib/events-api';

interface LuckyWheelProps {
  prizes: EventPrize[];
  onSpin: () => Promise<{ won: boolean; xuAmount: number; prizeLabel: string; resultData: { index: number } }>;
  disabled?: boolean;
}

/**
 * LuckyWheel — Vòng quay may mắn
 *
 * Cách hoạt động:
 * 1. User bấm "Quay" → gọi API (server tính kết quả)
 * 2. Server trả về index giải trúng
 * 3. Client animate vòng quay dừng đúng vị trí
 *
 * Anti-cheat: Client KHÔNG tính kết quả, chỉ hiển thị animation.
 */
export default function LuckyWheel({ prizes, onSpin, disabled = false }: LuckyWheelProps) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<{ won: boolean; xuAmount: number; prizeLabel: string } | null>(null);

  const segmentAngle = 360 / prizes.length;

  const handleSpin = async () => {
    if (spinning || disabled) return;

    setSpinning(true);
    setResult(null);

    try {
      // Gọi API → server tính kết quả
      const spinResult = await onSpin();

      // Tính góc quay để dừng đúng vị trí
      const targetIndex = spinResult.resultData.index;
      const targetAngle = 360 - (targetIndex * segmentAngle + segmentAngle / 2);
      const totalRotation = rotation + 360 * 5 + targetAngle; // 5 vòng + dừng đúng chỗ

      setRotation(totalRotation);

      // Đợi animation xong → hiển thị kết quả
      setTimeout(() => {
        setResult({
          won: spinResult.won,
          xuAmount: spinResult.xuAmount,
          prizeLabel: spinResult.prizeLabel,
        });
        setSpinning(false);
      }, 4000);
    } catch (error) {
      setSpinning(false);
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setResult({ won: false, xuAmount: 0, prizeLabel: msg ?? 'Có lỗi xảy ra' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Wheel */}
      <div className="relative w-80 h-80">
        {/* Arrow indicator */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-10 text-3xl">
          🔻
        </div>

        {/* Spinning wheel */}
        <div
          className="w-full h-full rounded-full border-4 border-accent shadow-lg"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? 'transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
          }}
        >
          <svg viewBox="0 0 300 300" className="w-full h-full">
            {prizes.map((prize, i) => {
              const startAngle = (i * segmentAngle * Math.PI) / 180;
              const endAngle = ((i + 1) * segmentAngle * Math.PI) / 180;
              const midAngle = (startAngle + endAngle) / 2;

              const x1 = 150 + 140 * Math.cos(startAngle);
              const y1 = 150 + 140 * Math.sin(startAngle);
              const x2 = 150 + 140 * Math.cos(endAngle);
              const y2 = 150 + 140 * Math.sin(endAngle);

              const textX = 150 + 90 * Math.cos(midAngle);
              const textY = 150 + 90 * Math.sin(midAngle);

              const largeArcFlag = segmentAngle > 180 ? 1 : 0;

              return (
                <g key={i}>
                  <path
                    d={`M 150 150 L ${x1} ${y1} A 140 140 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                    fill={prize.color ?? (i % 2 === 0 ? '#f97316' : '#fbbf24')}
                    stroke="white"
                    strokeWidth="1"
                  />
                  <text
                    x={textX}
                    y={textY}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="white"
                    fontSize="10"
                    fontWeight="bold"
                    transform={`rotate(${(midAngle * 180) / Math.PI}, ${textX}, ${textY})`}
                  >
                    {prize.label.length > 12 ? prize.label.substring(0, 12) + '...' : prize.label}
                  </text>
                </g>
              );
            })}
            {/* Center circle */}
            <circle cx="150" cy="150" r="25" fill="white" stroke="#f97316" strokeWidth="3" />
            <text x="150" y="155" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#f97316">
              🪙
            </text>
          </svg>
        </div>
      </div>

      {/* Spin button */}
      <button
        onClick={handleSpin}
        disabled={spinning || disabled}
        className={`px-8 py-3 rounded-full font-bold text-lg shadow-lg transition-all ${
          spinning || disabled
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : 'bg-gradient-to-r from-primary-500 to-accent text-white hover:scale-105 coin-glow'
        }`}
      >
        {spinning ? '🎰 Đang quay...' : '🎯 QUAY NGAY'}
      </button>

      {/* Result modal */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setResult(null)}
          >
            <motion.div
              initial={{ y: 50 }}
              animate={{ y: 0 }}
              className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-6xl mb-4">{result.won ? '🎉' : '😢'}</div>
              <h3 className="text-2xl font-bold mb-2">
                {result.won ? 'Chúc mừng!' : 'Tiếc quá!'}
              </h3>
              <p className="text-gray-600 mb-2">{result.prizeLabel}</p>
              {result.won && result.xuAmount > 0 && (
                <p className="text-3xl font-bold text-accent animate-bounce-coin">
                  +{result.xuAmount} hạt gạo 🪙
                </p>
              )}
              <button
                onClick={() => setResult(null)}
                className="mt-6 px-6 py-2 bg-primary-500 text-white rounded-full hover:bg-primary-600"
              >
                OK
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
