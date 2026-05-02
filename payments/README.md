# VunVen Payments Checkout

Frontend riêng cho thanh toán với PayOS Embedded Form.

## URL
- Production: `https://payments.vunven.vn`
- Local: `http://localhost:3005`
- Docker service: `payments`
- Container: `vunven_payments`

## Tech Stack
- Next.js 14 (App Router)
- React 18
- TailwindCSS
- @payos/payos-checkout

## Development

```bash
cd payments
npm install
npm dev
```

## Build

```bash
npm run build
```

## Docker

```bash
docker build -t vunven-payments .
docker run -p 3005:3005 vunven-payments
```

## URL Parameters

- `amount`: Số tiền (VND)
- `description`: Mô tả thanh toán
- `paymentType`: Loại thanh toán (NAP_TIEN, MUA_XU, DICH_VU)
- `token`: Access token (optional)

Example:
```
https://payments.vunven.vn?amount=100000&description=Nạp tiền&paymentType=NAP_TIEN
```
