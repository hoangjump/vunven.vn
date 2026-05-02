# VunVen Ops Data Inventory

This document is the operational source of truth for user lifecycle data used by backend, admin, staff portal, and iOS privacy review.

| Stage | System provides | Data recorded | Linked to user | Admin visibility | Retention |
|---|---|---|---|---|---|
| Visitor public | Deal pages, blog, affiliate redirect, anonymous session | IP, user-agent, referrer, anonymous session id, route, click/deal interaction, rate limit/security reject reason | No by default | Aggregated unless linked by authenticated action | Server log retention |
| Registration/login | Email/password, OAuth, JWT/refresh sessions | userId, email, phone, fullName, OAuth subject id, password hash, login IP, device info, refresh token id, failed login count | Yes | No raw password/token | Account lifetime plus security retention |
| iOS device | Push notification, trusted device | APNs token, device id/name/model, platform, app version, trusted status, last seen | Yes | Device metadata only; push token hidden | Until logout/device removal/account cleanup |
| Cashback/affiliate | Link generation, tracking, claims, cashback, withdrawal | merchant/campaign, subId, click id, order claim, cashback transaction, withdrawal request, bank account metadata | Yes | Financial data masked except super_admin | Accounting/legal/fraud retention |
| Social/UGC | Posts, comments, reactions, chat | content, image attachments, author id, timestamps, report/block relation | Yes | Moderation roles | Until deleted/moderated; reports retained |
| Support | Ticket, reply, attachment | ticket text, reply text, status, priority, assigned staff, linked user | Yes | Support roles | Customer support history |
| Notifications | In-app/push/email if enabled | notification payload, delivery target, read status, preference | Yes | Notification metadata | Notification history |
| Security | Abuse detection, IP control, alerts | login history, suspicious IP/device, blocked IP, whitelist IP, security event, admin resolution | Yes | Security/admin roles | Abuse prevention and incident review |
| Account lifecycle | Deletion, suspension, reactivation | accountStatus, deletionRequestedAt, scheduledDeletionAt, retained legal/financial records | Yes | Admin/support with masking | 30-day deletion grace; legal/financial retained |
| Admin actions | Moderation, support, user ops | admin id, action type, target id, state/note, request id, IP, user-agent, createdAt | Yes | Super admin audit review | Accountability/security audit |

Masking policy:

- Raw secrets, passwords, access tokens, refresh tokens, API tokens, and push tokens must never be returned by API.
- Bank account number and payout metadata are masked for non-`super_admin` roles.
- Staff portal receives operational data only by explicit permission modules.

Live machine-readable version:

- `GET /api/v1/admin/ops/data-inventory`
