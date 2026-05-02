import Foundation

enum HTTPMethod: String {
    case get = "GET"
    case post = "POST"
    case put = "PUT"
    case patch = "PATCH"
    case delete = "DELETE"
}

struct APIEndpoint {
    let path: String
    let method: HTTPMethod
    let body: [String: Any]?
    let queryItems: [URLQueryItem]?
    let headers: [String: String]?
    let retryOnUnauthorized: Bool

    init(
        path: String,
        method: HTTPMethod = .get,
        body: [String: Any]? = nil,
        queryItems: [URLQueryItem]? = nil,
        headers: [String: String]? = nil,
        retryOnUnauthorized: Bool = true
    ) {
        self.path = path
        self.method = method
        self.body = body
        self.queryItems = queryItems
        self.headers = headers
        self.retryOnUnauthorized = retryOnUnauthorized
    }

    var url: URL? {
        var components = URLComponents(string: "\(Config.apiBaseURL)\(path)")
        if let queryItems, !queryItems.isEmpty {
            components?.queryItems = queryItems
        }
        return components?.url
    }
}

private extension APIEndpoint {
    static var ecosystemHeaders: [String: String] {
        guard !Config.ecosystemAppKey.isEmpty else { return [:] }
        return ["X-VunVen-App-Key": Config.ecosystemAppKey]
    }
}

// MARK: - Auth Endpoints
extension APIEndpoint {
    static func login(email: String, password: String) -> APIEndpoint {
        APIEndpoint(path: "/auth/login", method: .post, body: [
            "email": email,
            "password": password,
        ])
    }

    static func reactivateAccount(email: String, password: String) -> APIEndpoint {
        APIEndpoint(path: "/auth/reactivate-account", method: .post, body: [
            "email": email,
            "password": password,
        ])
    }

    static func register(email: String, password: String, fullName: String, referralCode: String? = nil) -> APIEndpoint {
        var body: [String: Any] = [
            "email": email,
            "password": password,
            "fullName": fullName,
        ]
        if let referralCode { body["referralCode"] = referralCode }
        return APIEndpoint(path: "/auth/register", method: .post, body: body)
    }

    static func googleLogin(idToken: String, referralCode: String? = nil) -> APIEndpoint {
        var body: [String: Any] = ["idToken": idToken]
        if let referralCode { body["referralCode"] = referralCode }
        return APIEndpoint(path: "/auth/google", method: .post, body: body)
    }

    static func refreshToken(_ refreshToken: String) -> APIEndpoint {
        APIEndpoint(path: "/auth/refresh", method: .post, body: [
            "refreshToken": refreshToken,
        ])
    }

    static func appleLogin(identityToken: String, fullName: String?, email: String?, referralCode: String? = nil) -> APIEndpoint {
        var body: [String: Any] = ["identityToken": identityToken]
        if let fullName { body["fullName"] = fullName }
        if let email { body["email"] = email }
        if let referralCode { body["referralCode"] = referralCode }
        return APIEndpoint(path: "/auth/apple", method: .post, body: body)
    }

    static let logout = APIEndpoint(path: "/auth/logout", method: .post)
}

// MARK: - User Endpoints
extension APIEndpoint {
    static let me = APIEndpoint(path: "/users/me")
    static let balance = APIEndpoint(path: "/coins/balance")
    static let rank = APIEndpoint(path: "/users/rank")
}

// MARK: - Cashback Endpoints
extension APIEndpoint {
    static func transactions(page: Int = 1, limit: Int = 20, status: String? = nil) -> APIEndpoint {
        var items = [
            URLQueryItem(name: "page", value: "\(page)"),
            URLQueryItem(name: "limit", value: "\(limit)"),
        ]
        if let status { items.append(URLQueryItem(name: "status", value: status)) }
        return APIEndpoint(path: "/cashback/transactions", queryItems: items)
    }

    static let cashbackSummary = APIEndpoint(path: "/cashback/summary")
}

// MARK: - Merchant Endpoints
extension APIEndpoint {
    static func merchants(page: Int = 1, limit: Int = 20, search: String? = nil, categoryId: Int? = nil) -> APIEndpoint {
        var items = [
            URLQueryItem(name: "page", value: "\(page)"),
            URLQueryItem(name: "limit", value: "\(limit)"),
        ]
        if let search { items.append(URLQueryItem(name: "search", value: search)) }
        if let categoryId { items.append(URLQueryItem(name: "categoryId", value: "\(categoryId)")) }
        return APIEndpoint(path: "/merchants", queryItems: items)
    }

    static func featuredMerchants(limit: Int = 10) -> APIEndpoint {
        APIEndpoint(path: "/merchants/featured", queryItems: [
            URLQueryItem(name: "limit", value: "\(limit)"),
        ])
    }

    static func merchantDetail(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/merchants/\(id)")
    }
}

// MARK: - Withdrawal Endpoints
extension APIEndpoint {
    static let withdrawalRequestOTP = APIEndpoint(path: "/withdrawal/request-otp", method: .post)

    static func requestWithdrawal(
        amount: Int,
        method: String,
        accountDetails: [String: Any],
        clientRequestId: String,
        otpCode: String? = nil
    ) -> APIEndpoint {
        var body: [String: Any] = [
            "amount": amount,
            "method": method,
            "accountDetails": accountDetails,
        ]
        if let otpCode, !otpCode.isEmpty {
            body["otp"] = otpCode
        }

        return APIEndpoint(
            path: "/withdrawal/request",
            method: .post,
            body: body,
            headers: [
                "Idempotency-Key": clientRequestId,
            ],
            retryOnUnauthorized: false
        )
    }

    static func withdrawalHistory(page: Int = 1, limit: Int = 20, status: String? = nil) -> APIEndpoint {
        var items = [
            URLQueryItem(name: "page", value: "\(page)"),
            URLQueryItem(name: "limit", value: "\(limit)"),
        ]
        if let status {
            items.append(URLQueryItem(name: "status", value: status))
        }
        return APIEndpoint(path: "/withdrawal/history", queryItems: items)
    }

    static let withdrawalLimits = APIEndpoint(path: "/withdrawal/my-limits")
    static let withdrawalMethods = APIEndpoint(path: "/withdrawal/methods")
}

// MARK: - Referral Endpoints
extension APIEndpoint {
    static let referralStats = APIEndpoint(path: "/referral/stats")
    static let referralMyTier = APIEndpoint(path: "/referral/my-tier")
}

// MARK: - Daily Check-in
extension APIEndpoint {
    static let checkinStatus = APIEndpoint(path: "/daily-checkin/status")
    static let checkinGenerateLink = APIEndpoint(path: "/daily-checkin/generate-link", method: .post)
    static let checkinVerify = APIEndpoint(path: "/daily-checkin/verify", method: .post)
}

// MARK: - Notifications
extension APIEndpoint {
    static func notifications(page: Int = 1, limit: Int = 20) -> APIEndpoint {
        APIEndpoint(path: "/notifications", queryItems: [
            URLQueryItem(name: "page", value: "\(page)"),
            URLQueryItem(name: "limit", value: "\(limit)"),
        ])
    }

    static let unreadCount = APIEndpoint(path: "/notifications/unread-count")

    static func markRead(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/notifications/\(id)/read", method: .put)
    }

    static let markAllRead = APIEndpoint(path: "/notifications/read-all", method: .put)
}

// MARK: - Profile Update
extension APIEndpoint {
    static func updateProfile(fullName: String?, phone: String?) -> APIEndpoint {
        var body: [String: Any] = [:]
        if let fullName { body["fullName"] = fullName }
        if let phone { body["phone"] = phone }
        return APIEndpoint(path: "/users/me", method: .put, body: body)
    }

    static func updateUser(body: [String: Any]) -> APIEndpoint {
        APIEndpoint(path: "/users/me", method: .put, body: body)
    }

    static let deleteCurrentUser = APIEndpoint(path: "/users/me", method: .delete)

    static func blockUser(_ userId: Int) -> APIEndpoint {
        APIEndpoint(path: "/users/\(userId)/block", method: .post)
    }

    static func unblockUser(_ userId: Int) -> APIEndpoint {
        APIEndpoint(path: "/users/\(userId)/block", method: .delete)
    }

    static let blockedUsers = APIEndpoint(path: "/users/blocked")
}

// MARK: - User Devices
extension APIEndpoint {
    static func registerDevice(body: [String: Any]) -> APIEndpoint {
        APIEndpoint(path: "/user-devices/register", method: .post, body: body)
    }

    static let myDevices = APIEndpoint(path: "/user-devices/my")

    static func updateDevicePushToken(deviceId: String, pushToken: String) -> APIEndpoint {
        APIEndpoint(path: "/user-devices/\(deviceId)/push-token", method: .put, body: [
            "pushToken": pushToken,
            "pushProvider": "apns",
        ])
    }

    static func trustDevice(deviceId: String) -> APIEndpoint {
        APIEndpoint(path: "/user-devices/\(deviceId)/trust", method: .put)
    }

    static func untrustDevice(deviceId: String) -> APIEndpoint {
        APIEndpoint(path: "/user-devices/\(deviceId)/untrust", method: .put)
    }

    static func deleteDevice(deviceId: String) -> APIEndpoint {
        APIEndpoint(path: "/user-devices/\(deviceId)", method: .delete)
    }
}

// MARK: - Telegram Bot
extension APIEndpoint {
    static let telegramBotStatus = APIEndpoint(path: "/telegram-bot/status")

    static func telegramBotVerifyCode(_ code: String) -> APIEndpoint {
        APIEndpoint(path: "/telegram-bot/verify-code", method: .post, body: [
            "code": code,
        ])
    }

    static func telegramBotVerifyLinkToken(_ token: String) -> APIEndpoint {
        APIEndpoint(path: "/telegram-bot/link/\(token)")
    }

    static func telegramBotCompleteLink(_ token: String) -> APIEndpoint {
        APIEndpoint(path: "/telegram-bot/link/\(token)", method: .post)
    }

    static func telegramBotUpdateOtpSettings(enabled: Bool) -> APIEndpoint {
        APIEndpoint(path: "/telegram-bot/otp-settings", method: .patch, body: [
            "enabled": enabled,
        ])
    }

    static let telegramBotUnlink = APIEndpoint(path: "/telegram-bot/unlink", method: .delete)
}

// MARK: - Bank Accounts
extension APIEndpoint {
    static let bankAccounts = APIEndpoint(path: "/bank-accounts")

    static func addBankAccount(bankCode: String, bankName: String, bankShortName: String, accountNumber: String, accountHolderName: String) -> APIEndpoint {
        APIEndpoint(path: "/bank-accounts", method: .post, body: [
            "bankCode": bankCode,
            "bankName": bankName,
            "bankShortName": bankShortName,
            "accountNumber": accountNumber,
            "accountHolderName": accountHolderName,
        ])
    }

    static func deleteBankAccount(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/bank-accounts/\(id)", method: .delete)
    }

    static func setDefaultBankAccount(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/bank-accounts/\(id)/set-default", method: .post)
    }
}

// MARK: - Media Upload
extension APIEndpoint {
    static let mediaUpload = APIEndpoint(path: "/media/upload", method: .post)
}

// MARK: - Support Tickets
extension APIEndpoint {
    static func myTickets(page: Int = 1, limit: Int = 20) -> APIEndpoint {
        APIEndpoint(path: "/support-tickets/my", queryItems: [
            URLQueryItem(name: "page", value: "\(page)"),
            URLQueryItem(name: "limit", value: "\(limit)"),
        ])
    }

    static func ticketDetail(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/support-tickets/my/\(id)")
    }

    static func createTicket(subject: String, message: String, category: String, attachments: [String] = []) -> APIEndpoint {
        var body: [String: Any] = [
            "subject": subject,
            "message": message,
            "category": category,
        ]
        if !attachments.isEmpty { body["attachments"] = attachments }
        return APIEndpoint(path: "/support-tickets", method: .post, body: body)
    }

    static func replyTicket(_ id: Int, message: String, attachments: [String] = []) -> APIEndpoint {
        var body: [String: Any] = ["message": message]
        if !attachments.isEmpty { body["attachments"] = attachments }
        return APIEndpoint(path: "/support-tickets/my/\(id)/reply", method: .post, body: body)
    }

    static func closeTicket(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/support-tickets/my/\(id)/close", method: .put)
    }
}

// MARK: - Coin Transactions
extension APIEndpoint {
    static func coinTransactions(page: Int = 1, limit: Int = 20, type: String? = nil) -> APIEndpoint {
        var items = [
            URLQueryItem(name: "page", value: "\(page)"),
            URLQueryItem(name: "limit", value: "\(limit)"),
        ]
        if let type { items.append(URLQueryItem(name: "type", value: type)) }
        return APIEndpoint(path: "/coins/transactions", queryItems: items)
    }

    static func coinCalculate(vnd: Int) -> APIEndpoint {
        APIEndpoint(path: "/coins/calculate", queryItems: [
            URLQueryItem(name: "vnd", value: "\(vnd)"),
        ])
    }
}

// MARK: - Coupons
extension APIEndpoint {
    static let featuredCoupons = APIEndpoint(path: "/platform-coupons/featured")

    static func coupons(page: Int = 1, limit: Int = 20) -> APIEndpoint {
        APIEndpoint(path: "/platform-coupons", queryItems: [
            URLQueryItem(name: "page", value: "\(page)"),
            URLQueryItem(name: "limit", value: "\(limit)"),
        ])
    }

    static func claimCoupon(code: String) -> APIEndpoint {
        APIEndpoint(path: "/platform-coupons/claim", method: .post, body: ["code": code])
    }

    static let myCoupons = APIEndpoint(path: "/platform-coupons/my")
}

// MARK: - Leaderboard
extension APIEndpoint {
    static func leaderboard(limit: Int = 10) -> APIEndpoint {
        APIEndpoint(path: "/users/leaderboard", queryItems: [
            URLQueryItem(name: "limit", value: "\(limit)"),
        ])
    }
}

// MARK: - Missions
extension APIEndpoint {
    static let activeMissions = APIEndpoint(path: "/missions")
    static let mySubmissions = APIEndpoint(path: "/missions/my-submissions")

    static func submitMission(missionId: Int, proofImageUrl: String?, note: String?) -> APIEndpoint {
        var body: [String: Any] = ["missionId": missionId]
        if let proofImageUrl { body["proofImageUrl"] = proofImageUrl }
        if let note { body["note"] = note }
        return APIEndpoint(path: "/missions/submit", method: .post, body: body)
    }
}

// MARK: - Banners
extension APIEndpoint {
    static func banners(platform: String = "ios") -> APIEndpoint {
        APIEndpoint(path: "/banners", queryItems: [
            URLQueryItem(name: "platform", value: platform),
        ])
    }

    static func bannerClick(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/banners/\(id)/click", method: .post)
    }
}

// MARK: - Events
extension APIEndpoint {
    static let activeEvents = APIEndpoint(path: "/events/active")
}

// MARK: - Social Feed
extension APIEndpoint {
    static let feedTags = APIEndpoint(path: "/social-feed/tags")

    static func socialFeed(limit: Int = 20, cursor: Int? = nil, tag: String? = nil) -> APIEndpoint {
        var items = [URLQueryItem(name: "limit", value: "\(limit)")]
        if let cursor { items.append(URLQueryItem(name: "cursor", value: "\(cursor)")) }
        if let tag { items.append(URLQueryItem(name: "tag", value: tag)) }
        return APIEndpoint(path: "/social-feed", queryItems: items)
    }

    static func socialPost(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/social-feed/\(id)")
    }

    static func likePost(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/social-feed/\(id)/like", method: .post)
    }

    static func postComments(_ postId: Int, limit: Int = 20, cursor: Int? = nil) -> APIEndpoint {
        var items = [URLQueryItem(name: "limit", value: "\(limit)")]
        if let cursor { items.append(URLQueryItem(name: "cursor", value: "\(cursor)")) }
        return APIEndpoint(path: "/social-feed/\(postId)/comments", queryItems: items)
    }

    static func addComment(_ postId: Int, content: String, parentId: Int? = nil) -> APIEndpoint {
        var body: [String: Any] = ["content": content]
        if let parentId { body["parentId"] = parentId }
        return APIEndpoint(path: "/social-feed/\(postId)/comments", method: .post, body: body)
    }

    static func votePoll(_ postId: Int, optionIndex: Int) -> APIEndpoint {
        APIEndpoint(path: "/social-feed/\(postId)/poll/vote", method: .post, body: ["optionIndex": optionIndex])
    }

    static func reportContent(targetType: String, targetId: Int, reason: String, note: String?) -> APIEndpoint {
        var body: [String: Any] = [
            "targetType": targetType,
            "targetId": targetId,
            "reason": reason,
        ]
        if let note, !note.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            body["note"] = note
        }
        return APIEndpoint(path: "/moderation/reports", method: .post, body: body)
    }
}

// MARK: - Announcements
extension APIEndpoint {
    static func announcements(limit: Int = 20, page: Int = 1) -> APIEndpoint {
        APIEndpoint(path: "/announcements", queryItems: [
            URLQueryItem(name: "limit", value: "\(limit)"),
            URLQueryItem(name: "page", value: "\(page)"),
        ])
    }

    static func announcement(_ id: Int) -> APIEndpoint {
        APIEndpoint(path: "/announcements/\(id)")
    }
}

// MARK: - Chat Zones
extension APIEndpoint {
    static let chatRooms = APIEndpoint(path: "/chat-zones/rooms")

    static func chatMessages(roomId: Int, limit: Int = 50, cursor: Int? = nil) -> APIEndpoint {
        var items = [URLQueryItem(name: "limit", value: "\(limit)")]
        if let cursor { items.append(URLQueryItem(name: "cursor", value: "\(cursor)")) }
        return APIEndpoint(path: "/chat-zones/rooms/\(roomId)/messages", queryItems: items)
    }

    static func chatOnline(roomId: Int) -> APIEndpoint {
        APIEndpoint(path: "/chat-zones/rooms/\(roomId)/online")
    }
}

// MARK: - Flash Deals (Deal 1K)
extension APIEndpoint {
    static let flashDealTimeSlots = APIEndpoint(
        path: "/flash-deals/time-slots",
        headers: ecosystemHeaders
    )

    static let flashDealSuperCheap = APIEndpoint(
        path: "/flash-deals/super-cheap",
        headers: ecosystemHeaders
    )

    static func flashDealPartner(platform: String? = nil) -> APIEndpoint {
        let items = platform.map { [URLQueryItem(name: "platform", value: $0)] }
        return APIEndpoint(
            path: "/flash-deals/partner",
            queryItems: items,
            headers: ecosystemHeaders
        )
    }

    static func flashDealProducts(startTime: Int, priceRange: String = "ALL", page: Int = 1) -> APIEndpoint {
        APIEndpoint(
            path: "/flash-deals/products",
            queryItems: [
                URLQueryItem(name: "startTime", value: "\(startTime)"),
                URLQueryItem(name: "priceRange", value: priceRange),
                URLQueryItem(name: "page", value: "\(page)"),
                URLQueryItem(name: "limit", value: "20"),
            ],
            headers: ecosystemHeaders
        )
    }

    static let shopeeXu = APIEndpoint(
        path: "/flash-deals/shopee-hat-gao",
        headers: ecosystemHeaders
    )
}

// MARK: - Lazada Deals
extension APIEndpoint {
    static let lazadaCampaigns = APIEndpoint(
        path: "/lazada/campaigns",
        headers: ecosystemHeaders
    )

    static func lazadaProductDetail(itemId: String) -> APIEndpoint {
        APIEndpoint(
            path: "/lazada/products/\(itemId)",
            headers: ecosystemHeaders
        )
    }

    static func lazadaProducts(page: Int = 1, campaign: String? = nil, search: String? = nil) -> APIEndpoint {
        var items = [URLQueryItem(name: "page", value: "\(page)"), URLQueryItem(name: "limit", value: "20")]
        if let campaign { items.append(URLQueryItem(name: "campaign", value: campaign)) }
        if let search { items.append(URLQueryItem(name: "search", value: search)) }
        return APIEndpoint(
            path: "/lazada/products",
            queryItems: items,
            headers: ecosystemHeaders
        )
    }
}

// MARK: - Price History
extension APIEndpoint {
    static func priceHistory(url: String) -> APIEndpoint {
        APIEndpoint(path: "/shopee/price-history", method: .post, body: ["url": url])
    }
}

// MARK: - Link Generator (per-platform endpoints)
extension APIEndpoint {
    static func mobileExtensions(platform: String = "ios", placement: String) -> APIEndpoint {
        APIEndpoint(path: "/mobile/extensions", queryItems: [
            URLQueryItem(name: "platform", value: platform),
            URLQueryItem(name: "placement", value: placement),
        ])
    }

    static func facebookOfferConfig(platform: String = "ios") -> APIEndpoint {
        APIEndpoint(path: "/mobile/extensions/facebook-offer", queryItems: [
            URLQueryItem(name: "platform", value: platform),
        ])
    }

    static func facebookOfferGenerateLink(originalLink: String, region: String = "vn", subId1: String) -> APIEndpoint {
        APIEndpoint(path: "/mobile/extensions/facebook-offer/generate-link", method: .post, body: [
            "originalLink": originalLink,
            "region": region,
            "subId1": subId1,
        ])
    }

    static func generateShopeeLink(url: String) -> APIEndpoint {
        APIEndpoint(path: "/shopee/generate-link", method: .post, body: ["originalLink": url])
    }

    static func generateTikTokLink(url: String) -> APIEndpoint {
        APIEndpoint(path: "/tiktokshop/generate-link", method: .post, body: ["productUrl": url])
    }

    static func generateLazadaLink(url: String) -> APIEndpoint {
        APIEndpoint(path: "/lazada/generate-link", method: .post, body: ["productUrl": url])
    }

    static func accessTradeCampaignLinks(surface: String? = nil) -> APIEndpoint {
        var items: [URLQueryItem] = []
        if let surface { items.append(URLQueryItem(name: "surface", value: surface)) }
        return APIEndpoint(path: "/accesstrade/campaign-links", queryItems: items.isEmpty ? nil : items)
    }

    static func generateAccessTradeCampaignLink(slug: String) -> APIEndpoint {
        APIEndpoint(path: "/accesstrade/campaign-links/generate", method: .post, body: ["slug": slug])
    }

    /// Old unified endpoint (fallback)
    static func generateLink(url: String, platform: String? = nil) -> APIEndpoint {
        var body: [String: Any] = ["url": url]
        if let platform { body["platform"] = platform }
        return APIEndpoint(path: "/tracking/generate", method: .post, body: body)
    }
}

// MARK: - Order Claims
extension APIEndpoint {
    static func submitOrderClaim(orderSn: String, platform: String = "shopee") -> APIEndpoint {
        APIEndpoint(path: "/order-claims", method: .post, body: [
            "orderSn": orderSn,
            "platform": platform,
            "source": "ios",
        ])
    }

    static func myOrderClaims(page: Int = 1, limit: Int = 20) -> APIEndpoint {
        APIEndpoint(path: "/order-claims/my-claims", queryItems: [
            URLQueryItem(name: "page", value: "\(page)"),
            URLQueryItem(name: "limit", value: "\(limit)"),
        ])
    }
}
