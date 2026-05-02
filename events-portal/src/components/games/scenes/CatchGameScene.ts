/**
 * CatchGame Scene — Hứng Điểm Rơi
 *
 * Phaser Scene cho game hứng hạt gạo rơi.
 * User di chuyển giỏ hứng hạt gạo, tránh bom.
 *
 * Config (từ server gameConfig):
 * - duration: thời gian chơi (ms), default 30000
 * - fallSpeed: tốc độ rơi (px/s), default 200
 * - xuPerCoin: hạt gạo mỗi coin, default 1
 * - maxScore: hạt gạo tối đa hợp lệ
 * - minPlayDurationMs: thời gian chơi tối thiểu
 * - scoreThresholds: [{ minScore, hạt gạo }] — bảng quy đổi score → hạt gạo
 */

import Phaser from 'phaser';

interface CatchGameConfig {
  duration: number;
  fallSpeed: number;
  xuPerCoin: number;
}

export class CatchGameScene extends Phaser.Scene {
  private basket!: Phaser.GameObjects.Rectangle;
  private score: number = 0;
  private timeLeft: number = 30;
  private scoreText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private gameConfig: CatchGameConfig = {
    duration: 30000,
    fallSpeed: 200,
    xuPerCoin: 1,
  };
  private gameOver: boolean = false;
  private coinTimer!: Phaser.Time.TimerEvent;
  private bombTimer!: Phaser.Time.TimerEvent;

  constructor() {
    super({ key: 'CatchGameScene' });
  }

  init(data: { gameConfig?: CatchGameConfig }) {
    if (data.gameConfig) {
      this.gameConfig = { ...this.gameConfig, ...data.gameConfig };
    }
    this.score = 0;
    this.timeLeft = Math.floor(this.gameConfig.duration / 1000);
    this.gameOver = false;
  }

  create() {
    const { width, height } = this.scale;

    // Background gradient
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x87ceeb, 0x87ceeb, 0xe0f0ff, 0xe0f0ff, 1);
    bg.fillRect(0, 0, width, height);

    // Ground
    this.add.rectangle(width / 2, height - 15, width, 30, 0x8b4513).setDepth(1);

    // Basket (player)
    this.basket = this.add.rectangle(width / 2, height - 50, 70, 30, 0xf97316);
    this.basket.setDepth(2);

    // UI
    this.scoreText = this.add.text(16, 16, 'Điểm: 0', {
      fontSize: '20px',
      color: '#f97316',
      fontStyle: 'bold',
      backgroundColor: '#ffffff99',
      padding: { x: 8, y: 4 },
    }).setDepth(10);

    this.timeText = this.add.text(width - 16, 16, `⏰ ${this.timeLeft}s`, {
      fontSize: '20px',
      color: '#ef4444',
      fontStyle: 'bold',
      backgroundColor: '#ffffff99',
      padding: { x: 8, y: 4 },
    }).setOrigin(1, 0).setDepth(10);

    // Touch/Mouse input
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.gameOver) {
        this.basket.x = Phaser.Math.Clamp(pointer.x, 35, width - 35);
      }
    });

    // Spawn coins
    this.coinTimer = this.time.addEvent({
      delay: 600,
      callback: () => this.spawnCoin(),
      loop: true,
    });

    // Spawn bombs (after 5 seconds)
    this.bombTimer = this.time.addEvent({
      delay: 1500,
      callback: () => this.spawnBomb(),
      loop: true,
      startAt: 5000,
    });

    // Countdown
    this.time.addEvent({
      delay: 1000,
      callback: () => {
        this.timeLeft--;
        this.timeText.setText(`⏰ ${this.timeLeft}s`);
        if (this.timeLeft <= 0) {
          this.endGame();
        }
      },
      repeat: this.timeLeft - 1,
    });
  }

  private spawnCoin() {
    if (this.gameOver) return;
    const { width } = this.scale;
    const x = Phaser.Math.Between(30, width - 30);
    const coin = this.add.circle(x, -20, 12, 0xfbbf24);
    coin.setData('type', 'coin');

    // Coin label
    const label = this.add.text(x, -20, '🪙', { fontSize: '18px' }).setOrigin(0.5);

    this.tweens.add({
      targets: [coin, label],
      y: this.scale.height + 20,
      duration: (this.scale.height + 40) / this.gameConfig.fallSpeed * 1000,
      onUpdate: () => {
        label.y = coin.y;
        label.x = coin.x;
        // Check collision
        if (this.checkCollision(coin)) {
          this.score += this.gameConfig.xuPerCoin;
          this.scoreText.setText(`Điểm: ${this.score}`);
          this.showFloatingText(coin.x, coin.y, `+${this.gameConfig.xuPerCoin}`, '#f97316');
          coin.destroy();
          label.destroy();
        }
      },
      onComplete: () => {
        coin.destroy();
        label.destroy();
      },
    });
  }

  private spawnBomb() {
    if (this.gameOver) return;
    const { width } = this.scale;
    const x = Phaser.Math.Between(30, width - 30);
    const bomb = this.add.circle(x, -20, 14, 0xef4444);
    bomb.setData('type', 'bomb');

    const label = this.add.text(x, -20, '💣', { fontSize: '20px' }).setOrigin(0.5);

    this.tweens.add({
      targets: [bomb, label],
      y: this.scale.height + 20,
      duration: (this.scale.height + 40) / (this.gameConfig.fallSpeed * 0.8) * 1000,
      onUpdate: () => {
        label.y = bomb.y;
        label.x = bomb.x;
        if (this.checkCollision(bomb)) {
          this.score = Math.max(0, this.score - 3);
          this.scoreText.setText(`Điểm: ${this.score}`);
          this.showFloatingText(bomb.x, bomb.y, '-3', '#ef4444');
          this.cameras.main.shake(200, 0.01);
          bomb.destroy();
          label.destroy();
        }
      },
      onComplete: () => {
        bomb.destroy();
        label.destroy();
      },
    });
  }

  private checkCollision(obj: Phaser.GameObjects.Arc): boolean {
    const dx = Math.abs(obj.x - this.basket.x);
    const dy = Math.abs(obj.y - this.basket.y);
    return dx < 45 && dy < 25;
  }

  private showFloatingText(x: number, y: number, text: string, color: string) {
    const floater = this.add.text(x, y, text, {
      fontSize: '18px',
      color,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(10);

    this.tweens.add({
      targets: floater,
      y: y - 50,
      alpha: 0,
      duration: 800,
      onComplete: () => floater.destroy(),
    });
  }

  private endGame() {
    this.gameOver = true;
    this.coinTimer.destroy();
    this.bombTimer.destroy();

    const { width, height } = this.scale;

    // Game over overlay
    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);
    overlay.setDepth(20);

    this.add.text(width / 2, height / 2 - 40, '🏆 Hết giờ!', {
      fontSize: '32px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(21);

    this.add.text(width / 2, height / 2 + 10, `Điểm: ${this.score} hạt gạo`, {
      fontSize: '24px',
      color: '#fbbf24',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(21);

    // Callback to React
    const onGameEnd = this.game.registry.get('onGameEnd');
    if (onGameEnd) {
      onGameEnd({ score: this.score, data: { timeLeft: this.timeLeft } });
    }
  }
}

/**
 * Tạo Phaser config cho CatchGame
 */
export function createCatchGameConfig(gameConfig?: Partial<CatchGameConfig>): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    width: 375,
    height: 667,
    backgroundColor: '#87ceeb',
    physics: {
      default: 'arcade',
      arcade: { debug: false },
    },
    scene: [CatchGameScene],
  };
}
