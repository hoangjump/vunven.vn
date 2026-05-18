# VunVen Status Page

Trang trạng thái hệ thống cho Vun Vén — triển khai trên Cloudflare Pages + Workers.

Giám sát tự động các dịch vụ:
- **API (HCMC)** — `api.vunven.vn`
- **API (SG)** — `sg.vunven.vn`
- **Website** — `vunven.vn`
- **Admin Panel** — `admin.vunven.vn`

## Tính năng

- ✅ Health check mỗi 1 phút (Cron Trigger)
- ✅ Lưu lịch sử 90 ngày trong KV
- ✅ Tính uptime % tự động
- ✅ Giao diện đẹp, responsive, dark/light mode
- ✅ Auto-refresh mỗi 60 giây
- ✅ Không dependency ngoài — single HTML file
- ✅ Bar chart 90 ngày (xanh/vàng/đỏ)

## Cấu trúc

```
status-page/
├── public/
│   └── index.html          # Static status page (served by Pages)
├── src/
│   ├── worker.ts           # Cron health checker + request handler
│   ├── api.ts              # /api/status endpoint
│   └── index.html          # Backup HTML (same as public/)
├── wrangler.toml           # Cloudflare config
├── package.json
├── tsconfig.json
└── README.md
```

## Deploy lên Cloudflare Pages

### Bước 1: Tạo KV Namespace

```bash
# Tạo KV namespace cho production
npx wrangler kv:namespace create STATUS_KV

# Tạo KV namespace cho preview/dev
npx wrangler kv:namespace create STATUS_KV --preview
```

Copy ID từ output và paste vào `wrangler.toml`:
```toml
[[kv_namespaces]]
binding = "STATUS_KV"
id = "YOUR_PRODUCTION_ID"
preview_id = "YOUR_PREVIEW_ID"
```

### Bước 2: Install dependencies

```bash
cd status-page
npm install
```

### Bước 3: Test local

```bash
npm run dev
```

Mở `http://localhost:8787` để xem status page.

### Bước 4: Deploy

**Option A: Deploy as Cloudflare Worker (recommended)**

```bash
npm run deploy
```

Worker sẽ:
- Serve static HTML tại `/`
- Serve API tại `/api/status`
- Chạy cron health check mỗi phút

**Option B: Deploy as Cloudflare Pages + Functions**

1. Tạo project trên Cloudflare Pages dashboard
2. Connect GitHub repo
3. Build settings:
   - Build command: (none)
   - Build output directory: `public`
4. Thêm Functions (Workers) cho API routes

### Bước 5: Cấu hình domain

Trong Cloudflare Dashboard:
1. Vào Workers & Pages → status page project
2. Custom Domains → Add: `status.vunven.vn`
3. DNS sẽ tự động cấu hình

## Environment Variables

| Variable | Default | Mô tả |
|----------|---------|--------|
| `ENDPOINTS` | (xem wrangler.toml) | JSON array các URL cần check |
| `ENDPOINT_NAMES` | (xem wrangler.toml) | JSON array tên hiển thị |
| `CHECK_TIMEOUT_MS` | `10000` | Timeout cho mỗi health check (ms) |

## API

### GET `/api/status`

Trả về JSON:

```json
{
  "overall": "operational",
  "components": [
    {
      "name": "API (HCMC)",
      "status": "operational",
      "uptime": 99.98,
      "responseTime": 120,
      "history": [
        {
          "date": "2024-01-01",
          "status": "up",
          "avg_ms": 120,
          "uptime_percent": 100
        }
      ]
    }
  ],
  "lastChecked": "2024-01-01T00:00:00Z"
}
```

### Status values

| Value | Nghĩa | Điều kiện |
|-------|--------|-----------|
| `operational` | Hoạt động bình thường | HTTP 2xx + response < 3s |
| `degraded` | Chậm/không ổn định | HTTP 2xx + response > 3s, hoặc HTTP 4xx |
| `down` | Ngừng hoạt động | HTTP 5xx hoặc timeout |

## Cách hoạt động

1. **Cron Trigger** chạy mỗi 1 phút
2. Worker ping tất cả endpoints song song
3. Ghi kết quả vào KV:
   - `current_status` — trạng thái hiện tại
   - `history:{name}` — lịch sử 90 ngày (bucket theo ngày)
4. Frontend fetch `/api/status` và render bar chart
5. Mỗi ngày = 1 bar, màu dựa trên uptime %:
   - 🟢 Xanh: ≥ 99.5%
   - 🟡 Vàng: 95% - 99.5%
   - 🔴 Đỏ: < 95%

## Troubleshooting

```bash
# Xem logs realtime
npx wrangler tail

# Test cron manually
curl http://localhost:8787/__scheduled

# Xem KV data
npx wrangler kv:key get --binding STATUS_KV "current_status"
npx wrangler kv:key get --binding STATUS_KV "history:API (HCMC)"
```

## License

Private — VunVen internal use only.
