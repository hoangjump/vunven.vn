# Cloudflare R2 + CDN — Hướng dẫn sử dụng

> Tài liệu này bao gồm: setup R2 bucket, deploy CDN Worker, upload ảnh, **upload game HTML5**.

---

## Tổng quan Kiến trúc

```
┌─────────────────────────────────────────────────────────┐
│  Admin / Frontend / Events Portal                        │
│  POST /api/v1/media/*  (multipart/form-data)            │
└───────────────┬─────────────────────────────────────────┘
                ↓
┌─────────────────────────────────────────────────────────┐
│  NestJS Backend (MediaController)                        │
│  ├── /media/avatar   — Avatar (Sharp → WebP variants)   │
│  ├── /media/blog     — Blog ảnh (Sharp → multi-size)    │
│  ├── /media/upload   — Ảnh chung (Sharp → WebP)         │
│  ├── /media/game     — Game file (RAW, no processing)   │
│  └── /media/game/batch — Multi-file game upload         │
└───────────────┬─────────────────────────────────────────┘
                ↓
┌─────────────────────────────────────────────────────────┐
│  Cloudflare R2 Bucket: vunven-cashback                    │
│  ├── avatar/2026/02/...   — Ảnh avatar                  │
│  ├── blog/2026/02/...     — Ảnh blog                    │
│  ├── general/...          — Ảnh chung                   │
│  └── games/               — Game files (HTML5)          │
│      ├── vong-quay-tet/index.html                       │
│      ├── vong-quay-tet/game.js                          │
│      └── catch-hat-gao/index.html                            │
└───────────────┬─────────────────────────────────────────┘
                ↓
┌─────────────────────────────────────────────────────────┐
│  Cloudflare Worker: cdn.vunven.vn                        │
│  ├── Ảnh: Auto format negotiation (AVIF → WebP → JPG)  │
│  ├── Game: Serve trực tiếp HTML/JS/CSS + CORS           │
│  └── Cache: 1 năm, ETag, 304 Not Modified               │
└─────────────────────────────────────────────────────────┘
```

---

## Chi phí

| Thành phần | Chi phí |
|-----------|---------|
| R2 Storage | 10GB FREE, sau đó $0.015/GB |
| R2 Bandwidth | **MIỄN PHÍ** (egress free!) |
| Workers | 100k requests/ngày FREE |
| Sharp | Miễn phí (npm package) |

**Dự kiến: $0/tháng** cho dưới 50,000 ảnh + vài game HTML5.

---

## 🔧 Setup ban đầu (1 lần)

### Bước 1: Tạo R2 Bucket

1. Đăng nhập [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Sidebar trái → **R2 Object Storage**
3. Click **Create bucket**
   - Name: `vunven-cashback`
   - Location hint: `Asia Pacific (APAC)`
4. Click **Create bucket**

### Bước 2: Tạo R2 API Token

1. R2 page → **Manage R2 API Tokens**
2. Click **Create API token**
   - Name: `VunVen Backend`
   - Permissions: **Object Read & Write**
   - Specify bucket: `vunven-cashback`
3. Click **Create API Token**
4. **LƯU LẠI** (chỉ hiện 1 lần):
   - Account ID
   - Access Key ID
   - Secret Access Key

### Bước 3: Cấu hình Backend .env

```env
# Cloudflare R2 Storage
R2_ACCOUNT_ID=your-account-id
R2_ACCESS_KEY_ID=your-access-key-id
R2_SECRET_ACCESS_KEY=your-secret-access-key
R2_BUCKET_NAME=vunven-cashback
R2_PUBLIC_URL=https://cdn.vunven.vn
```

### Bước 4: Setup Custom Domain cho R2

1. R2 → `vunven-cashback` bucket → tab **Settings**
2. **Custom Domains** → **Connect Domain**
3. Nhập: `cdn.vunven.vn`
4. Cloudflare tự tạo DNS record + SSL cert

### Bước 5: Deploy CDN Worker

```bash
# Cài wrangler (nếu chưa có)
npm install -g wrangler

# Login Cloudflare
wrangler login

# Deploy worker
cd cloudflare/workers
wrangler deploy
```

Worker sẽ bind vào R2 bucket `vunven-cashback`.

> ⚠️ `wrangler deploy` không tự gán custom domain nếu DNS record đã tồn tại.
> Gán domain `cdn.vunven.vn` thủ công qua Dashboard (xem Cách 2 bên dưới).

**Nếu không dùng wrangler CLI**, deploy bằng Dashboard:

1. Cloudflare Dashboard → **Workers & Pages**
2. Click **Create** → **Create Worker**
3. Đặt tên: `vunven-cdn-worker`
4. Click **Deploy** (với code mặc định trước)
5. Vào worker → **Edit Code** → Copy toàn bộ nội dung file `cloudflare/workers/cdn-worker.ts` paste vào
6. Click **Save and deploy**
7. Tab **Settings** → **Bindings** → **Add binding**:
   - Type: **R2 Bucket**
   - Variable name: `BUCKET`
   - R2 bucket: `vunven-cashback`
8. Tab **Settings** → **Domains & Routes** → **Add** → **Custom Domain**:
   - Domain: `cdn.vunven.vn`
9. **Save** → Worker sẽ serve content trên `cdn.vunven.vn`

### Bước 6: Build Backend

```bash
docker-compose build backend && docker-compose up -d backend
```

---

## 📸 API: Upload Ảnh

### Upload Avatar
```bash
curl -X POST https://api.vunven.vn/api/v1/media/avatar \
  -H "Authorization: Bearer <token>" \
  -F "file=@avatar.jpg"
```

Response:
```json
{
  "success": true,
  "data": {
    "mediaId": 1,
    "url": "https://cdn.vunven.vn/avatar/2026/02/1_1707123456_abc_avatar.webp",
    "variants": {
      "thumbnail": { "url": "...", "width": 48, "height": 48 },
      "small": { "url": "...", "width": 96, "height": 96 },
      "medium": { "url": "...", "width": 200, "height": 200 }
    }
  }
}
```

### Upload Blog Image
```bash
curl -X POST https://api.vunven.vn/api/v1/media/blog \
  -H "Authorization: Bearer <token>" \
  -F "file=@photo.jpg" \
  -F "alt=Mô tả ảnh"
```

### Upload Ảnh chung
```bash
curl -X POST https://api.vunven.vn/api/v1/media/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@banner.png" \
  -F "type=banner"
```

Type: `avatar` | `blog` | `merchant` | `banner` | `general`

---

## 🎮 API: Upload Game HTML5

> **Dành cho admin**. Upload file game lên CDN, dùng cho minigame custom trên events.vunven.vn.

### Upload 1 file game
```bash
curl -X POST https://api.vunven.vn/api/v1/media/game \
  -H "Authorization: Bearer <admin-token>" \
  -F "file=@game.html" \
  -F "gameName=vong-quay-tet"
```

Response:
```json
{
  "success": true,
  "data": {
    "url": "https://cdn.vunven.vn/games/vong-quay-tet/game.html",
    "key": "games/vong-quay-tet/game.html",
    "size": 45320,
    "filename": "game.html",
    "contentType": "text/html"
  }
}
```

### Upload nhiều file (game phức tạp)
```bash
curl -X POST https://api.vunven.vn/api/v1/media/game/batch \
  -H "Authorization: Bearer <admin-token>" \
  -F "files=@index.html" \
  -F "files=@game.js" \
  -F "files=@style.css" \
  -F "files=@assets/coin.png" \
  -F "gameName=catch-hat-gao-tet"
```

Response:
```json
{
  "success": true,
  "data": {
    "files": [
      { "url": "https://cdn.vunven.vn/games/catch-hat-gao-tet/index.html", "key": "...", "filename": "index.html" },
      { "url": "https://cdn.vunven.vn/games/catch-hat-gao-tet/game.js", "key": "...", "filename": "game.js" },
      { "url": "https://cdn.vunven.vn/games/catch-hat-gao-tet/style.css", "key": "...", "filename": "style.css" }
    ],
    "gameUrl": "https://cdn.vunven.vn/games/catch-hat-gao-tet/index.html",
    "folder": "games/catch-hat-gao-tet"
  }
}
```

**File types cho phép:** HTML, JS, CSS, JSON, ZIP (max 50MB/file, max 20 files/batch)

### R2 folder structure cho games

```
vunven-cashback/
└── games/
    ├── vong-quay-tet/
    │   └── index.html          ← game đơn giản (1 file)
    ├── catch-hat-gao-tet/
    │   ├── index.html          ← entry point
    │   ├── game.js             ← game logic
    │   ├── style.css           ← styling
    │   └── assets/
    │       ├── coin.png
    │       └── bomb.png
    └── memory-game/
        ├── index.html
        └── phaser.min.js       ← Phaser CDN cũng upload được
```

---

## 🎮 Cách tạo game HTML5 cho events.vunven.vn

### Yêu cầu kỹ thuật

Game HTML5 chạy trong `<iframe>` trên events portal. Chỉ cần 1 yêu cầu duy nhất:

**Khi game kết thúc, gửi kết quả về parent:**

```javascript
// Gửi khi game end
window.parent.postMessage({
  type: 'GAME_END',
  score: 150,           // Điểm số
  data: {               // Optional: dữ liệu bổ sung
    timeLeft: 5,
    combo: 3
  }
}, '*');
```

### Template game đơn giản (1 file HTML)

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Game Tết</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: sans-serif; background: #1a1a2e; color: white;
           display: flex; flex-direction: column; align-items: center;
           justify-content: center; height: 100vh; }
    #score { font-size: 2rem; margin-bottom: 1rem; }
    #game-area { width: 300px; height: 400px; background: #16213e;
                 border-radius: 16px; position: relative; overflow: hidden; }
    .coin { position: absolute; font-size: 24px; cursor: pointer;
            transition: transform 0.1s; }
    .coin:active { transform: scale(0.8); }
    #start-btn { margin-top: 1rem; padding: 12px 32px; font-size: 1.1rem;
                 background: #f97316; color: white; border: none;
                 border-radius: 12px; cursor: pointer; }
  </style>
</head>
<body>
  <div id="score">Hạt gạo: 0</div>
  <div id="timer">⏰ 15s</div>
  <div id="game-area"></div>
  <button id="start-btn" onclick="startGame()">🎮 Bắt đầu</button>

  <script>
    let score = 0;
    let timeLeft = 15;
    let gameInterval, timerInterval;
    const area = document.getElementById('game-area');

    function startGame() {
      score = 0; timeLeft = 15;
      document.getElementById('start-btn').style.display = 'none';
      updateUI();

      gameInterval = setInterval(spawnCoin, 800);
      timerInterval = setInterval(() => {
        timeLeft--;
        updateUI();
        if (timeLeft <= 0) endGame();
      }, 1000);
    }

    function spawnCoin() {
      const coin = document.createElement('div');
      coin.className = 'coin';
      coin.textContent = '🪙';
      coin.style.left = Math.random() * 260 + 'px';
      coin.style.top = Math.random() * 360 + 'px';
      coin.onclick = () => { score++; coin.remove(); updateUI(); };
      area.appendChild(coin);
      setTimeout(() => coin.remove(), 2000);
    }

    function updateUI() {
      document.getElementById('score').textContent = 'Hạt gạo: ' + score;
      document.getElementById('timer').textContent = '⏰ ' + timeLeft + 's';
    }

    function endGame() {
      clearInterval(gameInterval);
      clearInterval(timerInterval);
      area.innerHTML = '<div style="text-align:center;padding-top:150px">' +
        '<div style="font-size:3rem">🏆</div>' +
        '<div style="font-size:1.5rem;margin-top:1rem">Điểm: ' + score + '</div></div>';

      // ⭐ BẮT BUỘC: Gửi kết quả về events portal
      window.parent.postMessage({
        type: 'GAME_END',
        score: score,
        data: { timeLeft: timeLeft }
      }, '*');
    }
  </script>
</body>
</html>
```

### Flow đầy đủ: Từ code → user chơi

```
1. Code game HTML5 (hoặc dùng template trên)
2. Admin panel → Events → Chọn event → Thêm minigame
3. Chọn type: 🔧 Custom Game
4. Kéo thả file game vào vùng upload
   → File auto-upload lên cdn.vunven.vn/games/{tên}/
   → URL auto-fill vào Game Config
5. Lưu minigame
6. User vào events.vunven.vn → chọn event → chọn game
7. Bấm "Bắt đầu" → iframe load game từ CDN
8. Chơi xong → game gửi postMessage → server tính hạt gạo
```

---

## �️ Phaser.js — Tạo game template mới

> Game template = Phaser scene được **build sẵn** trong events portal, không cần upload CDN.
> Dùng cho game reusable (catch_game, memory_match, bubble_pop...).

### Architecture

```
events-portal/src/
├── app/events/[slug]/page.tsx      ← SCENE_MAP registry + game lifecycle
├── components/games/
│   ├── PhaserGame.tsx              ← Generic Phaser wrapper (dynamic import)
│   ├── LuckyWheel.tsx              ← Lucky wheel (CSS/SVG, không dùng Phaser)
│   └── scenes/
│       ├── CatchGameScene.ts       ← 🧺 Hứng hạt gạo
│       ├── MemoryMatchScene.ts     ← 🧠 Lật thẻ (thêm sau)
│       └── BubblePopScene.ts       ← 🫧 Bắn bong bóng (thêm sau)
```

### 3 loại game

| Loại | gameType | Cách hoạt động |
|------|----------|----------------|
| **Lucky Wheel** | `lucky_wheel` | CSS/SVG, server quyết định kết quả ngay lập tức |
| **Phaser Template** | `catch_game`, `memory_match`... | Phaser scene build sẵn, play() → game → submitScore |
| **Custom (iframe)** | `custom` | Upload HTML5 game lên CDN, load trong iframe |

### Tạo Phaser scene mới (step-by-step)

**Ví dụ: tạo game "Memory Match" (lật thẻ nhớ)**

#### 1. Tạo scene file

```typescript
// events-portal/src/components/games/scenes/MemoryMatchScene.ts
import Phaser from 'phaser';

interface MemoryConfig {
  pairs: number;       // Số cặp thẻ
  duration: number;    // ms
  xuPerPair: number;
}

export class MemoryMatchScene extends Phaser.Scene {
  private score = 0;
  private config: MemoryConfig = { pairs: 8, duration: 60000, xuPerPair: 2 };

  constructor() {
    super({ key: 'MemoryMatchScene' });
  }

  init(data: { gameConfig?: Partial<MemoryConfig> }) {
    if (data.gameConfig) {
      this.config = { ...this.config, ...data.gameConfig };
    }
    this.score = 0;
  }

  create() {
    // Game logic ở đây...
    // Xem CatchGameScene.ts làm reference
  }

  // ⭐ BẮT BUỘC: Khi game end, gọi callback về React
  private endGame() {
    const onGameEnd = this.game.registry.get('onGameEnd');
    if (onGameEnd) {
      onGameEnd({ score: this.score, data: { /* extra data */ } });
    }
  }
}

// ⭐ BẮT BUỘC: Export config factory
export function createMemoryMatchConfig(): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    width: 375,
    height: 667,
    backgroundColor: '#1a1a2e',
    scene: [MemoryMatchScene],
  };
}
```

#### 2. Đăng ký trong SCENE_MAP

```typescript
// events-portal/src/app/events/[slug]/page.tsx

// Thêm import
import { MemoryMatchScene, createMemoryMatchConfig } from '@/components/games/scenes/MemoryMatchScene';

// Thêm vào SCENE_MAP
const SCENE_MAP = {
  catch_game: { scene: CatchGameScene, createConfig: createCatchGameConfig },
  memory_match: { scene: MemoryMatchScene, createConfig: createMemoryMatchConfig }, // ← THÊM
};
```

#### 3. Tạo minigame trên Admin

- Admin → Events → Chọn event → Thêm minigame
- Game Type: chọn type tương ứng (VD: `memory_match`)
- Game Config (JSON):
  ```json
  {
    "pairs": 8,
    "duration": 60000,
    "xuPerPair": 2
  }
  ```
- Build lại events portal: `docker-compose build events-portal && docker-compose up -d events-portal`

### Quy tắc Phaser scene

| Quy tắc | Chi tiết |
|---------|----------|
| Scene key | Phải unique, format `PascalCaseScene` |
| `init(data)` | Nhận `gameConfig` từ server, reset state |
| `endGame()` | **BẮT BUỘC** gọi `this.game.registry.get('onGameEnd')` |
| Export | Phải export cả **Scene class** + **createConfig factory** |
| Canvas size | Mặc định 375×667 (mobile-first) |
| Physics | `Phaser.AUTO` + arcade (nếu cần) |

### Play lifecycle

```
User bấm "Bắt đầu"
  → POST /minigames/:id/play     → nhận playId + gameConfig
  → Phaser scene init(gameConfig) → game chạy
  → Game end → onGameEnd({ score, data })
  → POST /minigames/plays/:playId/submit-score
  → Hiển thị kết quả (hạt gạo nhận được)
```

### CatchGameScene — Reference

Game hứng hạt gạo đã có sẵn, xem code tại:
- Scene: `events-portal/src/components/games/scenes/CatchGameScene.ts` (254 dòng)
- Config: `{ duration: 30000, fallSpeed: 200, xuPerCoin: 1 }`
- Gameplay: Di chuyển giỏ hứng 🪙, tránh 💣

---

## 🌐 Custom Game (iframe) — Upload lên CDN

> Dùng cho game do bên ngoài code, hoặc game phức tạp không muốn build vào events portal.

### Cách hoạt động

```
Admin upload game files → CDN (cdn.vunven.vn/games/ten-game/)
  → Events portal load trong <iframe>
  → Game gửi postMessage khi end
  → Events portal submit score về server
```

### postMessage Protocol

```javascript
// Game gửi về parent (events portal)
window.parent.postMessage({
  type: 'GAME_END',      // BẮT BUỘC: đúng string này
  score: 150,            // BẮT BUỘC: số điểm
  data: {                // Tùy chọn: dữ liệu bổ sung
    timeLeft: 5,
    combo: 3
  }
}, '*');
```

### So sánh: Phaser Template vs Custom iframe

| | Phaser Template | Custom iframe |
|---|---|---|
| Code ở đâu | Trong events-portal repo | Upload CDN riêng |
| Build | Cần build events-portal | Không cần build |
| Performance | Tốt hơn (no iframe) | Có overhead iframe |
| Khi nào dùng | Game reusable, cần Phaser | Game 1 lần, outsource |
| Admin config | `gameType` = tên scene | `gameType` = `custom`, set `gameUrl` |

---

## �🔄 Re-deploy CDN Worker

Khi cập nhật code `cloudflare/workers/cdn-worker.ts`:

### Cách 1: Wrangler CLI (khuyên dùng)
```bash
cd cloudflare/workers
wrangler deploy
```

### Cách 2: Dashboard (nếu không có wrangler)
1. Cloudflare Dashboard → **Workers & Pages** → `vunven-cdn-worker`
2. Click **Edit Code**
3. Copy toàn bộ nội dung file `cloudflare/workers/cdn-worker.ts` → Paste vào editor
4. Click **Save and deploy**

> **Lưu ý:** Worker code là TypeScript, Cloudflare Worker editor chấp nhận TS trực tiếp.

---

## Frontend: Sử dụng ảnh

### OptimizedImage Component
```tsx
import { BlogImage, AvatarImage } from '@/components/ui/OptimizedImage';

<BlogImage src={post.featuredImage} variants={post.imageVariants} alt={post.title} priority />
<AvatarImage src={user.avatarUrl} variants={user.avatarVariants} name={user.fullName} size="md" />
```

### Admin: ImageUpload Component
```tsx
import { ImageUpload } from '@/components/media';

<ImageUpload
  value={bannerUrl}
  onChange={(url) => setBannerUrl(url)}
  type="banner"
  aspectRatio="16/9"
/>
```

### Admin: GameFileUpload Component
```tsx
import { GameFileUpload } from '@/components/media';

<GameFileUpload
  value={gameUrl}
  onChange={(url) => setGameUrl(url)}
  gameName="ten-game"
/>
```

---

## Image Optimization Stats

| Format | Size | Giảm |
|--------|------|------|
| Original JPEG | 500KB | — |
| WebP | 175KB | **-65%** |
| AVIF | 125KB | **-75%** |

---

## Troubleshooting

### Upload failed
- Kiểm tra R2 credentials trong `.env`
- Kiểm tra bucket permissions (Object Read & Write)
- Ảnh: max 10MB, Game: max 50MB

### Game không load trong iframe
- Kiểm tra CDN Worker đã deploy bản mới (hỗ trợ HTML/JS content-type)
- Kiểm tra file `index.html` đã upload đúng
- Mở URL game trực tiếp trong browser để test: `https://cdn.vunven.vn/games/ten-game/index.html`
- Kiểm tra browser console cho CORS errors

### Ảnh không hiển thị
- Kiểm tra CDN domain đã setup
- Kiểm tra R2 public access enabled
- Clear browser cache

### Sharp install failed
```bash
# macOS
brew install vips

# Ubuntu
apt-get install libvips-dev

# Rebuild
npm rebuild sharp
```

---

## Monitoring

- **R2**: Cloudflare Dashboard → R2 → Analytics (storage, requests)
- **Worker**: Workers & Pages → Analytics (requests/day, CPU time)
- **Game plays**: admin.vunven.vn → Events → xem stats

---

## File Reference

| File | Mô tả |
|------|-------|
| `cloudflare/workers/cdn-worker.ts` | CDN Worker code (format negotiation + game serving) |
| `cloudflare/workers/wrangler.toml` | Worker config (bucket binding, domain) |
| `backend/src/modules/media/media.controller.ts` | Upload endpoints (avatar, blog, game) |
| `backend/src/modules/media/r2-storage.service.ts` | R2 SDK client (S3-compatible) |
| `backend/src/modules/media/image-processing.service.ts` | Sharp image processing |
| `admin-panel/src/components/media/ImageUpload.tsx` | Admin image upload component |
| `admin-panel/src/components/media/GameFileUpload.tsx` | Admin game file upload component |
