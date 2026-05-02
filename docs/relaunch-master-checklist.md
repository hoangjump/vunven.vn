# Vun Ven Relaunch Master Checklist

Owner: Codex + Hoang

Status legend:

- `[x]` done
- `[ ]` pending
- `[~]` in progress / needs CI evidence

## Phase 0: Foundation Freeze

- [x] One-brand direction: Vun Ven only.
- [x] iOS GitHub Action added for TestFlight upload.
- [x] Relaunch operating system documented.
- [~] Old brand source gate added to CI.
- [ ] CI run passes on GitHub.
- [ ] iOS App Store Upload workflow passes on GitHub.
- [ ] All required iOS signing secrets set in GitHub.
- [ ] Domain route confirmed: `vunven.vn`, `api.vunven.vn`, `admin.vunven.vn`, `events.vunven.vn`.
- [ ] App Store Connect app exists for `byvanhoang.com.vunven`.
- [ ] App Store provisioning profile exists for app and share extension.

## Phase 1: Public Product Surface

- [ ] Home page tells one flow: paste link, shop, receive hat gao, redeem.
- [ ] Dashboard only shows useful user actions for relaunch.
- [ ] Generate-link flow works for Shopee, Lazada, TikTok/AccessTrade.
- [ ] Order claim flow uses hat gao wording end to end.
- [ ] Transactions/history uses hat gao wording end to end.
- [ ] Rewards/withdrawal page uses `doi thuong`, not finance-first wording.
- [ ] Profile/settings includes account deletion, sessions, devices, support.
- [ ] Legal pages are public and Vun Ven-specific.
- [ ] Public route names avoid legacy words.
- [ ] Public SEO metadata avoids finance/coin wording.

## Phase 2: Backend Core

- [ ] `auth` login/register/refresh/logout smoke tested.
- [ ] `users` profile/balance/session smoke tested.
- [ ] `tracking` and short-link redirect smoke tested.
- [ ] Affiliate link generation smoke tested.
- [ ] Order claim approve/reject tested with DB evidence.
- [ ] Hat gao balance mutation goes through `coins` service only.
- [ ] Reward/withdrawal approve/reject tested with refund path.
- [ ] Notification push metadata routes to correct app screens.
- [ ] Support ticket flow tested.
- [ ] Runtime config moved to admin/platform config where possible.

## Phase 3: Admin And Staff Ops

- [ ] Admin user lookup and balance adjustment audited.
- [ ] Admin order claim review works.
- [ ] Admin reward/withdrawal review works.
- [ ] Admin notification sender works.
- [ ] Admin CMS/legal editor works.
- [ ] Staff support queue works.
- [ ] Staff moderation queue works if social/community is enabled.
- [ ] Ops page shows deploy/build/runtime health.

## Phase 4: iOS Relaunch

- [ ] App target builds on GitHub Actions.
- [ ] Share extension target is signed and embedded.
- [ ] Login/register works on device.
- [ ] Link generator works in app.
- [ ] Share extension creates affiliate link.
- [ ] Order claim works.
- [ ] Hat gao history works.
- [ ] Rewards/withdrawal works.
- [ ] Native push registration works on real iPhone.
- [ ] Notification tap routes correctly.
- [ ] Account deletion flow is review-ready.
- [ ] TestFlight build installed and smoke tested.

## Phase 5: Compliance

- [ ] Privacy URL public.
- [ ] Terms URL public.
- [ ] Support URL public.
- [ ] Account deletion URL public.
- [ ] Reward disclaimer public if required.
- [ ] App Privacy metadata matches actual data collection.
- [ ] App Review notes written.
- [ ] Screenshots and preview copy use Vun Ven and hat gao wording.
- [ ] No submit-for-review automation until manual approval.

## Phase 6: Growth Surfaces

- [ ] Daily check-in reviewed and enabled.
- [ ] Missions reviewed and enabled.
- [ ] Share deals reviewed and enabled.
- [ ] Events portal reviewed and enabled.
- [ ] Social/community reviewed and enabled.
- [ ] Chrome extension reviewed and enabled.
- [ ] Telegram/Messenger bots reviewed and enabled.
- [ ] Wrapped reviewed and enabled.

## Current Rule

Ship Phase 1 + Phase 5 first. Growth surfaces stay optional until core and App Review are clean.

