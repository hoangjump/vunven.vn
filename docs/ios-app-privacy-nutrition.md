# iOS App Privacy Nutrition Inventory

This inventory is based on backend source code and should be used by iOS when filling App Store Connect privacy answers. It is not legal advice; confirm final wording with product/legal before submission.

| Data category | Collected | Linked to user | Third-party tracking | Primary purposes | Retention |
| --- | --- | --- | --- | --- | --- |
| Contact Info: email, phone, fullName | Yes | Yes | No direct third-party tracking from backend | App functionality, account management, developer communications, fraud prevention | Retained while account is active. After account deletion request, retained only as needed for legal/accounting/fraud records. |
| Financial Info: bank account number, bank name, account holder, withdrawal history | Yes | Yes | No | App functionality for withdrawals, fraud prevention, accounting/legal compliance | Retained while account is active and longer where required for accounting/legal obligations. |
| Purchases / Transactions: cashback transactions, order claims, withdrawal requests | Yes | Yes | Affiliate networks/processors may receive transaction identifiers needed for attribution/payment | App functionality, analytics, fraud prevention, accounting/legal compliance | Retained according to financial/accounting retention policy. |
| User Content: social posts/comments, chat messages, support ticket text, uploaded images/attachments | Yes | Yes | No direct third-party tracking from backend | App functionality, moderation/safety, support/developer communications | Retained while content exists, until user/admin deletion, moderation removal, room cleanup, or account deletion policy applies. |
| Identifiers: userId, device/APNs token, OAuth subject id, referral code | Yes | Yes | OAuth providers and push infrastructure receive identifiers required for sign-in/push | App functionality, notifications, fraud prevention, analytics | Retained while account/device integration is active; device tokens can be removed on logout/unregister. |
| Usage Data: clicks/link generation, affiliate source/subId, campaign/deal interactions | Yes | Yes when authenticated or referral/subId is tied to account | Affiliate networks receive attribution parameters for cashback tracking | App functionality, cashback attribution, analytics, fraud prevention, marketing attribution | Retained according to analytics/fraud/transaction retention policy. |
| Diagnostics: request logs, security events, error logs | Yes, if logging is enabled in backend/infra | May be linked via userId, IP, request id, or token subject | No direct third-party tracking from backend | Security, fraud prevention, debugging, service reliability | Retained according to operational log retention policy. |

Suggested App Store Connect stance:
- Data is generally linked to the user when the user is authenticated or when attribution identifiers connect activity back to an account.
- Backend does not appear to sell data or run cross-app third-party advertising tracking by itself, but affiliate attribution parameters are shared with affiliate partners for cashback functionality.
- Use purposes: App Functionality, Fraud Prevention/Security, Analytics, Developer Communications, and Advertising/Marketing only where campaign/affiliate attribution is treated as marketing attribution.
