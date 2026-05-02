'use client';

import { useEffect, useRef, useState } from 'react';
import type Phaser from 'phaser';

interface PhaserGameProps {
  /** Phaser game config */
  config: Phaser.Types.Core.GameConfig;
  /** Callback khi game kết thúc */
  onGameEnd?: (result: { score: number; data?: Record<string, unknown> }) => void;
  /** CSS class cho container */
  className?: string;
}

/**
 * PhaserGame — Wrapper component cho Phaser 3
 *
 * Cách dùng:
 * ```tsx
 * <PhaserGame
 *   config={catchGameConfig}
 *   onGameEnd={({ score }) => submitScore(playId, score)}
 * />
 * ```
 *
 * Lưu ý:
 * - Phaser chỉ chạy client-side → component này phải 'use client'
 * - Dynamic import Phaser để tránh SSR issues
 * - Cleanup game instance khi unmount để tránh memory leak
 */
export default function PhaserGame({ config, onGameEnd, className = '' }: PhaserGameProps) {
  const gameRef = useRef<Phaser.Game | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Dynamic import Phaser (chỉ load client-side)
    import('phaser')
      .then((PhaserModule) => {
        if (!containerRef.current) return;

        // Inject container vào config
        const gameConfig: Phaser.Types.Core.GameConfig = {
          ...config,
          parent: containerRef.current,
          // Ensure responsive
          scale: {
            mode: PhaserModule.Scale.FIT,
            autoCenter: PhaserModule.Scale.CENTER_BOTH,
            width: config.width ?? 375,
            height: config.height ?? 667,
            ...config.scale,
          },
          // Performance
          render: {
            antialias: true,
            pixelArt: false,
            ...config.render,
          },
          physics: config.physics ?? {
            default: 'arcade',
            arcade: { gravity: { x: 0, y: 300 }, debug: false },
          },
        };

        // Truyền callback qua Phaser registry
        gameConfig.callbacks = {
          ...gameConfig.callbacks,
          postBoot: (game: Phaser.Game) => {
            game.registry.set('onGameEnd', onGameEnd);
          },
        };

        gameRef.current = new PhaserModule.Game(gameConfig);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load Phaser:', err);
        setError('Không thể tải game. Vui lòng thử lại.');
        setLoading(false);
      });

    return () => {
      // Cleanup khi unmount
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) {
    return (
      <div className={`flex items-center justify-center h-96 bg-gray-100 rounded-2xl ${className}`}>
        <div className="text-center">
          <p className="text-red-500 mb-2">❌ {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-2xl z-10">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Đang tải game...</p>
          </div>
        </div>
      )}
      <div ref={containerRef} className="rounded-2xl overflow-hidden" />
    </div>
  );
}
