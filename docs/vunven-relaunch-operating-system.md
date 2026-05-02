# Vun Ven Relaunch Operating System

Muc tieu: dua Vun Ven tro lai nhu mot san pham moi, gon hon, ro hon, co the ship bang CI/CD ma khong phu thuoc may local.

## Nguyen Tac

- Mot brand duy nhat: Vun Ven.
- Public wording dung `hat gao`, `doi thuong`, `uu dai mua sam`.
- API/internal field co the giu cac ten contract cu neu dang phuc vu tuong thich, nhung UI/copy/public route khong duoc lo ra.
- Moi build/release di qua GitHub Actions.
- Khong sua lan man ngoai relaunch surface.
- Moi thay doi co verification: build, route smoke, DB/migration neu co, App Store/TestFlight neu co.

## He Thong Can Chot

| Vung | Trang thai mong muon |
| --- | --- |
| Backend | Core NestJS giu lai, module nao khong phuc vu relaunch thi dong bang hoac an khoi public surface |
| Frontend | Website chinh tap trung 1 flow: dan link, mua sam, nhan hat gao, doi thuong |
| Admin | Chi giu cac man hinh van hanh can thiet: users, orders, hat gao, withdrawal/reward, CMS/legal, push |
| Staff | Tach vai tro nhan vien: CMS, moderation, support, mission review |
| Events | Chay nhu growth surface phu, khong lam chan release core |
| Payments | Chi bat neu can mua goi/nap dich vu; khong nam tren critical path App Review |
| iOS | Native app la release surface chinh: login, link generator, order claim, hat gao history, doi thuong, delete account |
| Extensions | De phase 2 neu chua can thiet |
| Bots | Chi giu bot notification/support can thiet; bot converter/video/price dua vao ops-only |

## Phase 0: Dong Bang Nen Tang

Muc tieu: repo khong con dau vet brand cu va build duoc tren CI.

- GitHub Actions:
  - Backend/web/admin/staff/events/payments build.
  - iOS TestFlight upload bang workflow `iOS App Store Upload`.
- Search gate:
  - Khong con dau vet brand cu trong source public.
  - Public text khong con don vi diem cu nguoi dung thay.
- Release config:
  - Bundle app: `byvanhoang.com.vunven`.
  - Share extension: `byvanhoang.com.vunven.share`.
  - App Group: `group.com.vunven.shared`.
  - Domain: `vunven.vn`, `api.vunven.vn`.

Done khi:

```sh
npm run build # backend/frontend/admin/staff/events/payments tuong ung
scripts/relaunch-gate.sh
```

## Phase 1: Core Relaunch

Muc tieu: nguoi dung moi co the dung tron 1 vong mua sam.

Backend critical modules:

- `auth`, `users`, `user-devices`
- `merchants`, `categories`
- `tracking`, `url-shortener`
- `shopee`, `accesstrade`, `lazada`
- `coins`, `cashback`, `order-claims`
- `withdrawal`, `bank-accounts`, `rewards`
- `notifications`, `support-tickets`
- `cms`, `platform-config`, `security`

Frontend critical pages:

- Home / dashboard
- Generate link
- Merchants/offers
- Order claim
- Transactions / hat gao history
- Withdrawal/rewards
- Profile/settings
- Support/privacy/terms/account deletion

iOS critical screens:

- Splash/login/register
- Dashboard
- Link generator/share flow
- Order claim
- Hat gao balance/history
- Rewards/withdrawal
- Notification deeplink
- Account deletion

Defer:

- Events/minigames
- Wrapped
- Partner tool
- Payments
- Public social/community neu chua can App Review
- Chrome extensions

## Phase 2: Admin Va Van Hanh

Muc tieu: van hanh duoc khong can sua DB tay.

Admin must-have:

- User lookup + lock/unlock + device/session view
- Order claim review
- Hat gao balance adjustment with audit
- Reward/withdrawal review
- Notification sender
- CMS/legal/support pages
- Platform config editor
- App release config viewer

Staff must-have:

- Support ticket handling
- CMS draft/review
- Mission proof review neu bat missions
- Social moderation neu bat community

Audit rules:

- Moi thao tac admin tao audit row.
- Financial action can idempotency key.
- Reject/approve withdrawal/reward phai co reason.
- Balance mutation khong update truc tiep users, di qua `coins` service.

## Phase 3: Compliance Release

Muc tieu: khong bi App Review bat vi mo ta, account deletion, reward ambiguity.

Required public URLs:

- `https://vunven.vn/privacy`
- `https://vunven.vn/terms`
- `https://vunven.vn/support`
- `https://vunven.vn/account-deletion`
- reward disclaimer neu co dieu kien affiliate

App Review notes:

- Hat gao la diem thuong mua sam, khong mua duoc trong app nhu digital currency.
- Hat gao duoc ghi nhan theo dieu kien affiliate/merchant.
- Doi thuong duoc xu ly thu cong/ban tu dong theo dieu kien.
- Account deletion co trong app va tren web support.

App Store metadata:

- Tranh wording “coin”, “cash”, “rut tien” qua truc dien.
- Dung “hat gao”, “diem thuong mua sam”, “doi thuong”.
- Screenshots phai the hien flow that, khong marketing chung chung.

## Phase 4: Growth Surface

Chi bat sau khi core on dinh:

- Share deals
- Daily check-in
- Missions
- Events/minigames
- Social feed/chat
- Chrome extension
- Telegram/Messenger automation
- Wrapped

Nguyen tac: growth khong duoc lam vo App Review/core order tracking.

## CI/CD Chuan

Required workflows:

- `CI`: build backend/web/admin/staff/events.
- `Deploy`: deploy web/backend sau CI pass.
- `iOS App Store Upload`: manual/tag trigger, upload TestFlight.

GitHub Secrets iOS:

- `APPLE_TEAM_ID`
- `APPSTORE_CONNECT_API_KEY_ID`
- `APPSTORE_CONNECT_API_ISSUER_ID`
- `APPSTORE_CONNECT_API_KEY_BASE64`
- `APPLE_CERTIFICATE_P12_BASE64`
- `APPLE_CERTIFICATE_PASSWORD`
- `CI_KEYCHAIN_PASSWORD`
- `APP_PROVISION_PROFILE_BASE64`
- `SHARE_PROVISION_PROFILE_BASE64`

Branch/tag rule:

- Web/backend deploy: merge `main`.
- iOS TestFlight: manual action or tag `ios-v*`.

## Cutover Checklist

- [ ] Search gate khong con old brand.
- [ ] Backend build pass.
- [ ] Frontend/admin/staff/events/payments build pass.
- [ ] iOS workflow pass va build len TestFlight.
- [ ] Domain + universal links public.
- [ ] Privacy/terms/support/account deletion public.
- [ ] Push notification device token ghi nhan that.
- [ ] Login/register/logout clean.
- [ ] Link generator tao tracking link.
- [ ] Order claim approve cong hat gao.
- [ ] Withdrawal/reward reject refund hat gao.
- [ ] Admin audit action co log.
- [ ] App Review notes san sang.

## Immediate Next Moves

1. Push repo len GitHub.
2. Set GitHub Secrets cho iOS signing.
3. Chay `CI` va `iOS App Store Upload`.
4. Sua loi CI neu co.
5. Dong bang core release scope: chi ship Phase 1 + compliance.
6. Sau TestFlight pass moi bat lai growth surfaces.
