'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Users, Coins, Gamepad2, ArrowLeft, Trophy, Play, Loader2, X } from 'lucide-react';
import { eventsApi, type GameEvent, type Minigame, type PlayResult } from '@/lib/events-api';
import LuckyWheel from '@/components/games/LuckyWheel';
import dynamic from 'next/dynamic';
import Link from 'next/link';

// Dynamic import PhaserGame (client-only, no SSR)
const PhaserGame = dynamic(() => import('@/components/games/PhaserGame'), {
  ssr: false,
  loading: () => (
    <div className="h-96 bg-gray-100 rounded-2xl animate-pulse flex items-center justify-center">
      <p className="text-gray-400">Đang tải game engine...</p>
    </div>
  ),
});

// ─── Scene imports ──────────────────────────────────────
// Mỗi game type = 1 Phaser scene file trong components/games/scenes/
// Thêm game mới: tạo scene file → import ở đây → thêm vào SCENE_MAP
import { CatchGameScene, createCatchGameConfig } from '@/components/games/scenes/CatchGameScene';

/** Map gameType → Phaser scene class + config factory */
const SCENE_MAP: Record<string, {
  scene: new () => Phaser.Scene;
  createConfig: (gameConfig?: Record<string, unknown>) => Phaser.Types.Core.GameConfig;
}> = {
  catch_game: { scene: CatchGameScene, createConfig: createCatchGameConfig },
  // memory_match: { scene: MemoryMatchScene, createConfig: createMemoryMatchConfig },
  // bubble_pop: { scene: BubblePopScene, createConfig: createBubblePopConfig },
};

/** Game types sẽ dùng iframe CDN thay vì Phaser baked-in */
const IFRAME_GAME_TYPES = ['custom'];

export default function EventDetailPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [event, setEvent] = useState<GameEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedGame, setSelectedGame] = useState<number | null>(null);

  // Play flow state
  const [playState, setPlayState] = useState<'idle' | 'starting' | 'playing' | 'submitting' | 'result'>('idle');
  const [currentPlayId, setCurrentPlayId] = useState<number>(0);
  const [currentGameConfig, setCurrentGameConfig] = useState<Record<string, unknown>>({});
  const [resultData, setResultData] = useState<{ won: boolean; xuAmount: number; message: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    eventsApi.getEventBySlug(slug).then((data) => {
      setEvent(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [slug]);

  // ─── Lucky Wheel: server decides result immediately ───
  const handleLuckyWheelSpin = async (minigameId: number) => {
    const result = await eventsApi.play(minigameId);
    const r = result.result!;
    return {
      won: r.won,
      xuAmount: r.xuAmount,
      prizeLabel: r.prizeLabel,
      resultData: { index: (r.resultData as { index: number }).index },
    };
  };

  // ─── Phaser games: play() first → get playId → start game → submitScore ───
  const startPhaserGame = useCallback(async (minigame: Minigame) => {
    setErrorMsg(null);
    setPlayState('starting');
    try {
      const playResult = await eventsApi.play(minigame.id);
      setCurrentPlayId(playResult.playId);
      // Merge server gameConfig with minigame gameConfig
      setCurrentGameConfig({
        ...(minigame.gameConfig || {}),
        ...(playResult.gameConfig || {}),
      });
      setPlayState('playing');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        || 'Không thể bắt đầu game. Có thể bạn đã hết lượt hôm nay?';
      setErrorMsg(msg);
      setPlayState('idle');
    }
  }, []);

  const handlePhaserGameEnd = useCallback(async (result: { score: number; data?: Record<string, unknown> }) => {
    if (!currentPlayId) return;
    setPlayState('submitting');
    try {
      const submitResult = await eventsApi.submitScore(currentPlayId, result.score, result.data);
      setResultData({
        won: submitResult.xuReward > 0,
        xuAmount: submitResult.xuReward,
        message: submitResult.message,
      });
      setPlayState('result');
    } catch {
      setResultData({ won: false, xuAmount: 0, message: 'Lỗi khi gửi hạt gạo. Vui lòng thử lại.' });
      setPlayState('result');
    }
  }, [currentPlayId]);

  const resetGame = () => {
    setPlayState('idle');
    setCurrentPlayId(0);
    setCurrentGameConfig({});
    setResultData(null);
    setErrorMsg(null);
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-48 bg-gray-100 rounded-2xl" />
        <div className="h-8 bg-gray-100 rounded w-1/3" />
        <div className="h-4 bg-gray-100 rounded w-2/3" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-400 mb-4">Sự kiện không tồn tại</p>
        <Link href="/" className="text-primary-500 hover:underline">
          ← Về trang chủ
        </Link>
      </div>
    );
  }

  const selectedMinigame = event.minigames.find(m => m.id === selectedGame);

  return (
    <div className="space-y-8">
      {/* Back */}
      <Link href="/" className="inline-flex items-center gap-2 text-gray-500 hover:text-primary-500 transition">
        <ArrowLeft className="w-4 h-4" /> Tất cả sự kiện
      </Link>

      {/* Banner */}
      <div className="h-48 md:h-64 rounded-2xl overflow-hidden bg-gradient-to-br from-primary-400 to-accent relative">
        {event.bannerUrl && (
          <img src={event.bannerUrl} alt={event.name} className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute bottom-6 left-6 text-white">
          <h1 className="text-3xl font-bold mb-2">{event.name}</h1>
          <div className="flex items-center gap-4 text-sm opacity-80">
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {new Date(event.startDate).toLocaleDateString('vi-VN')} -
              {new Date(event.endDate).toLocaleDateString('vi-VN')}
            </span>
            <span className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              {event.totalParticipants} người
            </span>
            <span className="flex items-center gap-1">
              <Coins className="w-4 h-4" />
              {event.maxPlaysPerDay} lượt/ngày
            </span>
          </div>
        </div>
      </div>

      {/* Description */}
      {event.shortDescription && (
        <p className="text-gray-600 text-lg">{event.shortDescription}</p>
      )}

      {/* Minigames */}
      <section>
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <Gamepad2 className="w-6 h-6 text-primary-500" />
          Chọn game
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {event.minigames
            .filter((m) => m.isActive)
            .map((minigame) => (
              <motion.button
                key={minigame.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => { setSelectedGame(minigame.id); resetGame(); }}
                className={`p-5 rounded-2xl text-left transition-all border-2 ${
                  selectedGame === minigame.id
                    ? 'border-primary-500 bg-primary-50 shadow-lg'
                    : 'border-gray-100 bg-white hover:border-primary-200'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">
                    {getGameEmoji(minigame.gameType)}
                  </span>
                  <h3 className="font-bold">{minigame.name}</h3>
                </div>
                {minigame.instructions && (
                  <p className="text-gray-500 text-sm line-clamp-2">{minigame.instructions}</p>
                )}
              </motion.button>
            ))}
        </div>

        {/* Game Area */}
        {selectedMinigame && (
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            {/* ─── Lucky Wheel (server-decided, no play() needed first) ─── */}
            {selectedMinigame.gameType === 'lucky_wheel' && (
              <div className="flex flex-col items-center py-4">
                <h3 className="text-xl font-bold mb-6">{selectedMinigame.name}</h3>
                <LuckyWheel
                  prizes={event.prizes}
                  onSpin={() => handleLuckyWheelSpin(selectedMinigame.id)}
                />
              </div>
            )}

            {/* ─── Phaser template games (play() → game → submitScore) ─── */}
            {selectedMinigame.gameType in SCENE_MAP && (
              <PhaserGameWrapper
                minigame={selectedMinigame}
                playState={playState}
                resultData={resultData}
                errorMsg={errorMsg}
                gameConfig={currentGameConfig}
                onStart={() => startPhaserGame(selectedMinigame)}
                onGameEnd={handlePhaserGameEnd}
                onReset={resetGame}
              />
            )}

            {/* ─── Custom iframe games (CDN-hosted) ─── */}
            {IFRAME_GAME_TYPES.includes(selectedMinigame.gameType) && (
              <CustomGameIframe
                minigame={selectedMinigame}
                playState={playState}
                playId={currentPlayId}
                resultData={resultData}
                errorMsg={errorMsg}
                onStart={() => startPhaserGame(selectedMinigame)}
                onReset={resetGame}
                onScoreSubmit={handlePhaserGameEnd}
              />
            )}

            {/* ─── Coming soon ─── */}
            {selectedMinigame.gameType !== 'lucky_wheel'
              && !(selectedMinigame.gameType in SCENE_MAP)
              && !IFRAME_GAME_TYPES.includes(selectedMinigame.gameType) && (
              <div className="text-center py-8 text-gray-400">
                <p className="text-4xl mb-3">{getGameEmoji(selectedMinigame.gameType)}</p>
                <p>Game &quot;{selectedMinigame.name}&quot; sắp ra mắt!</p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Prizes */}
      {event.prizes.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Trophy className="w-6 h-6 text-accent" />
            Giải thưởng
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {event.prizes.map((prize) => (
              <div
                key={prize.id}
                className="bg-white rounded-xl p-4 text-center border border-gray-100 shadow-sm"
              >
                <div className="text-3xl mb-2">🪙</div>
                <h4 className="font-bold text-sm">{prize.label}</h4>
                {prize.xuAmount > 0 && (
                  <p className="text-accent font-bold mt-1">{prize.xuAmount} hạt gạo</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// Sub-components
// ═══════════════════════════════════════════════════════

function getGameEmoji(gameType: string): string {
  const emojis: Record<string, string> = {
    lucky_wheel: '🎡',
    scratch_card: '🎟️',
    flip_card: '🃏',
    quiz: '❓',
    shake: '📱',
    slot_machine: '🎰',
    catch_game: '🧺',
    memory_match: '🧠',
    bubble_pop: '🫧',
    custom: '🎮',
  };
  return emojis[gameType] ?? '🎮';
}

// ─── Phaser Game Wrapper (handles play/submit lifecycle) ───
function PhaserGameWrapper({
  minigame,
  playState,
  resultData,
  errorMsg,
  gameConfig,
  onStart,
  onGameEnd,
  onReset,
}: {
  minigame: Minigame;
  playState: string;
  resultData: { won: boolean; xuAmount: number; message: string } | null;
  errorMsg: string | null;
  gameConfig: Record<string, unknown>;
  onStart: () => void;
  onGameEnd: (result: { score: number; data?: Record<string, unknown> }) => void;
  onReset: () => void;
}) {
  const sceneEntry = SCENE_MAP[minigame.gameType];
  if (!sceneEntry) return null;

  return (
    <div className="flex flex-col items-center">
      <h3 className="text-xl font-bold mb-2">{minigame.name}</h3>
      {minigame.instructions && (
        <p className="text-gray-500 text-sm mb-4">{minigame.instructions}</p>
      )}

      {/* Error */}
      {errorMsg && (
        <div className="mb-4 px-4 py-3 bg-red-50 text-red-600 rounded-xl text-sm">
          {errorMsg}
        </div>
      )}

      {/* Idle: show Play button */}
      {playState === 'idle' && (
        <button
          onClick={onStart}
          className="px-8 py-4 bg-gradient-to-r from-primary-500 to-orange-500 text-white font-bold rounded-2xl text-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-3"
        >
          <Play className="w-6 h-6" /> Bắt đầu chơi
        </button>
      )}

      {/* Starting: loading */}
      {playState === 'starting' && (
        <div className="flex items-center gap-3 text-gray-500 py-8">
          <Loader2 className="w-6 h-6 animate-spin" /> Đang khởi tạo game...
        </div>
      )}

      {/* Playing: Phaser canvas */}
      {playState === 'playing' && (
        <div className="w-full max-w-md">
          <PhaserGame
            config={sceneEntry.createConfig(gameConfig)}
            onGameEnd={onGameEnd}
          />
        </div>
      )}

      {/* Submitting score */}
      {playState === 'submitting' && (
        <div className="flex items-center gap-3 text-gray-500 py-8">
          <Loader2 className="w-6 h-6 animate-spin" /> Đang tính hạt gạo...
        </div>
      )}

      {/* Result */}
      {playState === 'result' && resultData && (
        <AnimatePresence>
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center py-8"
          >
            <div className="text-6xl mb-4">{resultData.won ? '🎉' : '😢'}</div>
            <h3 className="text-2xl font-bold mb-2">
              {resultData.won ? 'Chúc mừng!' : 'Tiếc quá!'}
            </h3>
            {resultData.won && (
              <p className="text-xl text-orange-500 font-bold mb-2">
                +{resultData.xuAmount} hạt gạo
              </p>
            )}
            <p className="text-gray-500 mb-6">{resultData.message}</p>
            <button
              onClick={onReset}
              className="px-6 py-3 bg-primary-500 text-white font-bold rounded-xl hover:bg-primary-600 transition"
            >
              Chơi lại
            </button>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

// ─── Custom Game Iframe (CDN-hosted games) ───
// Admin uploads game HTML/JS to CDN → sets gameUrl in gameConfig
// Game communicates via postMessage: { type: 'GAME_END', score: 100, data: {} }
function CustomGameIframe({
  minigame,
  playState,
  playId,
  resultData,
  errorMsg,
  onStart,
  onReset,
  onScoreSubmit,
}: {
  minigame: Minigame;
  playState: string;
  playId: number;
  resultData: { won: boolean; xuAmount: number; message: string } | null;
  errorMsg: string | null;
  onStart: () => void;
  onReset: () => void;
  onScoreSubmit: (result: { score: number; data?: Record<string, unknown> }) => void;
}) {
  const gameUrl = (minigame.gameConfig?.gameUrl as string) || '';

  useEffect(() => {
    if (playState !== 'playing' || !gameUrl) return;

    const handleMessage = (event: MessageEvent) => {
      // Only accept messages from CDN game
      if (typeof event.data !== 'object' || event.data?.type !== 'GAME_END') return;
      onScoreSubmit({
        score: Number(event.data.score) || 0,
        data: event.data.data || {},
      });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [playState, gameUrl, onScoreSubmit]);

  if (!gameUrl) {
    return (
      <div className="text-center py-8 text-gray-400">
        <p className="text-4xl mb-3">🔧</p>
        <p>Game custom chưa được cấu hình URL.</p>
        <p className="text-xs mt-2">Admin cần set <code>gameConfig.gameUrl</code> trong minigame settings.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <h3 className="text-xl font-bold mb-2">{minigame.name}</h3>

      {errorMsg && (
        <div className="mb-4 px-4 py-3 bg-red-50 text-red-600 rounded-xl text-sm">{errorMsg}</div>
      )}

      {playState === 'idle' && (
        <button
          onClick={onStart}
          className="px-8 py-4 bg-gradient-to-r from-primary-500 to-orange-500 text-white font-bold rounded-2xl text-lg shadow-lg hover:shadow-xl transition-all flex items-center gap-3"
        >
          <Play className="w-6 h-6" /> Bắt đầu chơi
        </button>
      )}

      {playState === 'starting' && (
        <div className="flex items-center gap-3 text-gray-500 py-8">
          <Loader2 className="w-6 h-6 animate-spin" /> Đang khởi tạo...
        </div>
      )}

      {playState === 'playing' && (
        <div className="w-full max-w-md relative">
          <iframe
            src={`${gameUrl}?playId=${playId}`}
            className="w-full rounded-2xl border-0"
            style={{ height: '667px' }}
            sandbox="allow-scripts allow-same-origin"
            title={minigame.name}
          />
        </div>
      )}

      {playState === 'submitting' && (
        <div className="flex items-center gap-3 text-gray-500 py-8">
          <Loader2 className="w-6 h-6 animate-spin" /> Đang tính hạt gạo...
        </div>
      )}

      {playState === 'result' && resultData && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center py-8"
        >
          <div className="text-6xl mb-4">{resultData.won ? '🎉' : '😢'}</div>
          <h3 className="text-2xl font-bold mb-2">
            {resultData.won ? 'Chúc mừng!' : 'Tiếc quá!'}
          </h3>
          {resultData.won && (
            <p className="text-xl text-orange-500 font-bold mb-2">+{resultData.xuAmount} hạt gạo</p>
          )}
          <p className="text-gray-500 mb-6">{resultData.message}</p>
          <button
            onClick={onReset}
            className="px-6 py-3 bg-primary-500 text-white font-bold rounded-xl hover:bg-primary-600 transition"
          >
            Chơi lại
          </button>
        </motion.div>
      )}
    </div>
  );
}
