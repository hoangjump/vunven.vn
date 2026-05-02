import Testing
import Foundation
@testable import vunven

private struct CacheTestPayload: Codable, Equatable {
    let value: String
}

private func cacheFileURL<T>(for descriptor: CacheDescriptor<T>) -> URL {
    FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first!
        .appendingPathComponent(CacheManager.cacheDirectoryName, isDirectory: true)
        .appendingPathComponent(descriptor.fileName)
}

private func writeCacheFile<T: Codable>(
    for descriptor: CacheDescriptor<T>,
    value: T,
    expiresAt: Date,
    version: Int? = nil
) throws {
    let directory = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first!
        .appendingPathComponent(CacheManager.cacheDirectoryName, isDirectory: true)
    try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)

    let encoded = try JSONEncoder().encode(value).base64EncodedString()
    let payload: [String: Any] = [
        "version": version ?? descriptor.version,
        "scope": descriptor.scope.storageComponent,
        "baseKey": descriptor.baseKey,
        "expiresAt": expiresAt.timeIntervalSince1970,
        "cachedAt": Date().timeIntervalSince1970,
        "data": encoded,
    ]
    let data = try JSONSerialization.data(withJSONObject: payload)
    try data.write(to: cacheFileURL(for: descriptor))
}

// MARK: - FlexibleDouble Tests

@MainActor
struct FlexibleDoubleTests {

    @Test func decodeFromNumber() throws {
        let json = #"{"value": 150000.50}"#.data(using: .utf8)!
        struct Wrapper: Codable { let value: FlexibleDouble }
        let result = try JSONDecoder().decode(Wrapper.self, from: json)
        #expect(result.value.value == 150000.50)
    }

    @Test func decodeFromString() throws {
        let json = #"{"value": "0.00"}"#.data(using: .utf8)!
        struct Wrapper: Codable { let value: FlexibleDouble }
        let result = try JSONDecoder().decode(Wrapper.self, from: json)
        #expect(result.value.value == 0.0)
    }

    @Test func decodeFromLargeString() throws {
        let json = #"{"value": "109033215"}"#.data(using: .utf8)!
        struct Wrapper: Codable { let value: FlexibleDouble }
        let result = try JSONDecoder().decode(Wrapper.self, from: json)
        #expect(result.value.value == 109033215)
    }
}

// MARK: - User Model Tests

@MainActor
struct UserModelTests {

    @Test func decodeFullUser() throws {
        let json = """
        {
            "userId": 8,
            "email": "test@gmail.com",
            "fullName": "Hoàng Văn (Jump)",
            "balance": "0.00",
            "coinBalance": "109033215",
            "isVerified": true,
            "referralCode": "REFU5HZX08Z",
            "rankCode": "elite",
            "totalOrders": 48,
            "totalCashbackEarned": "0.00",
            "role": "user"
        }
        """.data(using: .utf8)!

        let user = try JSONDecoder().decode(User.self, from: json)
        #expect(user.userId == 8)
        #expect(user.email == "test@gmail.com")
        #expect(user.balance == 0.0)
        #expect(user.coinBalance == 109033215)
        #expect(user.rankCode == "elite")
        #expect(user.rankName == "Ưu tú")
        #expect(user.totalCashbackEarned == 0.0)
    }

    @Test func decodeMinimalUser() throws {
        let json = """
        {
            "userId": 8,
            "email": "test@gmail.com",
            "fullName": "Test User",
            "balance": "150000.00",
            "isVerified": true,
            "role": "user"
        }
        """.data(using: .utf8)!

        let user = try JSONDecoder().decode(User.self, from: json)
        #expect(user.userId == 8)
        #expect(user.balance == 150000.0)
        #expect(user.coinBalance == 0)
        #expect(user.rankCode == nil)
        #expect(user.rankName == "Thực tập")
    }

    @Test func displayName() throws {
        let json = #"{"userId":1,"email":"a@b.com","fullName":"","balance":"0"}"#.data(using: .utf8)!
        let user = try JSONDecoder().decode(User.self, from: json)
        #expect(user.displayName == "a@b.com")
    }
}

// MARK: - AuthResponse Tests

@MainActor
struct AuthResponseTests {

    @Test func decodeLoginResponse() throws {
        let json = """
        {
            "success": true,
            "data": {
                "accessToken": "eyJ...",
                "refreshToken": "eyJ...",
                "expiresIn": 3600,
                "user": {
                    "userId": 8,
                    "email": "test@gmail.com",
                    "fullName": "Test",
                    "balance": "0.00",
                    "isVerified": true,
                    "referralCode": "ABC123",
                    "role": "user"
                }
            },
            "message": "Login successful"
        }
        """.data(using: .utf8)!

        let response = try JSONDecoder().decode(APIResponse<AuthResponse>.self, from: json)
        #expect(response.success == true)
        #expect(response.data?.accessToken == "eyJ...")
        #expect(response.data?.user.userId == 8)
        #expect(response.data?.user.balance == 0.0)
    }
}

// MARK: - Merchant Model Tests

@MainActor
struct MerchantModelTests {

    @Test func decodeWithStringCommissionRate() throws {
        let json = """
        {
            "merchantId": 1,
            "merchantName": "Shopee",
            "commissionRate": "5.00",
            "isActive": true,
            "isFeatured": true
        }
        """.data(using: .utf8)!

        let merchant = try JSONDecoder().decode(Merchant.self, from: json)
        #expect(merchant.merchantId == 1)
        #expect(merchant.commissionRate == 5.0)
        #expect(merchant.displayRate == 5.0)
    }
}

// MARK: - Transaction Model Tests

@MainActor
struct TransactionModelTests {

    @Test func decodeTransaction() throws {
        let json = """
        {
            "transactionId": 223,
            "orderAmount": "187320.00",
            "cashbackAmount": "2157.45",
            "cashbackRate": "19.26",
            "status": "approved"
        }
        """.data(using: .utf8)!

        let tx = try JSONDecoder().decode(Transaction.self, from: json)
        #expect(tx.transactionId == 223)
        #expect(tx.orderAmount == 187320.0)
        #expect(tx.cashbackAmount == 2157.45)
        #expect(tx.status == .approved)
        #expect(tx.status.displayName == "Đã duyệt")
    }
}

// MARK: - CashbackSummary Tests

@MainActor
struct CashbackSummaryTests {

    @Test func decodeWithStringValues() throws {
        let json = """
        {
            "pending": "50000",
            "confirmed": "30000.50",
            "approved": "120000",
            "total": "200000.50",
            "balance": "150000"
        }
        """.data(using: .utf8)!

        let summary = try JSONDecoder().decode(CashbackSummary.self, from: json)
        #expect(summary.pending == 50000)
        #expect(summary.confirmed == 30000.50)
        #expect(summary.total == 200000.50)
    }
}

// MARK: - CheckinStatus Tests

@MainActor
struct CheckinStatusTests {

    @Test func decodeWeekDays() throws {
        let json = """
        {
            "today": "2026-04-01",
            "checkedInToday": false,
            "currentStreak": 3,
            "completedToday": 0,
            "maxMissions": 8,
            "missionXu": 5,
            "weekDays": [
                {"date":"2026-03-31","dayLabel":"T2","checked":true,"isToday":false,"hạt gạo":5,"bonusXu":0},
                {"date":"2026-04-01","dayLabel":"T3","checked":false,"isToday":true,"hạt gạo":0,"bonusXu":0}
            ]
        }
        """.data(using: .utf8)!

        let status = try JSONDecoder().decode(CheckinStatus.self, from: json)
        #expect(status.checkedInToday == false)
        #expect(status.currentStreak == 3)
        #expect(status.maxMissions == 8)
        #expect(status.weekDays?.count == 2)
        #expect(status.weekDays?[0].checked == true)
        #expect(status.weekDays?[1].isToday == true)
    }
}

// MARK: - SupportTicket Tests

@MainActor
struct SupportTicketTests {

    @Test func decodeTicket() throws {
        let json = """
        {
            "id": 15,
            "ticketNumber": "TV-A8C5UC",
            "subject": "Không nhận hạt gạo",
            "category": "cashback",
            "priority": "normal",
            "status": "waiting_user",
            "attachments": ["https://cdn.vunven.vn/img.jpg"],
            "createdAt": "2026-04-01T10:00:00.000Z",
            "replies": [
                {
                    "id": 1,
                    "message": "Xin chào",
                    "isStaff": false,
                    "attachments": [],
                    "createdAt": "2026-04-01T10:00:00.000Z"
                }
            ]
        }
        """.data(using: .utf8)!

        let ticket = try JSONDecoder().decode(SupportTicket.self, from: json)
        #expect(ticket.ticketNumber == "TV-A8C5UC")
        #expect(ticket.statusDisplay == "Chờ phản hồi")
        #expect(ticket.categoryDisplay == "Hoàn tiền")
        #expect(ticket.attachments?.count == 1)
        #expect(ticket.replies?.count == 1)
    }
}

// MARK: - Currency Format Tests

@MainActor
struct CurrencyFormatTests {

    @Test func vndFormat() {
        #expect(50000.0.vnd == "50.000đ")
        #expect(0.0.vnd == "0đ")
        #expect(1500000.0.vnd == "1.500.000đ")
    }

    @Test func xuFormat() {
        #expect(5000.0.riceGrains == "5.000 hạt gạo")
        #expect(109033215.riceGrains == "109.033.215 hạt gạo")
    }

    @Test func compactFormat() {
        #expect(1500000.0.compact == "1.5M")
        #expect(50000.0.compact == "50K")
        #expect(500.0.compact == "500")
    }

    @Test func coinConversion() {
        #expect(50000.0.toXu == 5000.0)
        #expect(5000.0.toVND == 50000.0)
    }
}

// MARK: - API Endpoint Tests

@MainActor
struct APIEndpointTests {

    @Test func authEndpoints() {
        let login = APIEndpoint.login(email: "a@b.com", password: "123")
        #expect(login.path == "/auth/login")
        #expect(login.method == .post)

        #expect(APIEndpoint.logout.path == "/auth/logout")
        #expect(APIEndpoint.me.path == "/users/me")
    }

    @Test func transactionEndpoints() {
        let tx = APIEndpoint.transactions(page: 2, limit: 10, status: "pending")
        #expect(tx.path == "/cashback/transactions")
        #expect(tx.queryItems?.count == 3)
    }

    @Test func supportTicketEndpoints() {
        let create = APIEndpoint.createTicket(subject: "Test", message: "Hello", category: "general", attachments: ["url1"])
        #expect(create.path == "/support-tickets")
        #expect(create.method == .post)

        let reply = APIEndpoint.replyTicket(5, message: "Reply", attachments: [])
        #expect(reply.path == "/support-tickets/my/5/reply")

        let close = APIEndpoint.closeTicket(5)
        #expect(close.path == "/support-tickets/my/5/close")
        #expect(close.method == .put)
    }

    @Test func bankAccountEndpoints() {
        #expect(APIEndpoint.bankAccounts.path == "/bank-accounts")

        let setDefault = APIEndpoint.setDefaultBankAccount(3)
        #expect(setDefault.path == "/bank-accounts/3/set-default")
    }

    @Test func leaderboardEndpoint() {
        let lb = APIEndpoint.leaderboard(limit: 20)
        #expect(lb.path == "/users/leaderboard")
    }
}

// MARK: - Rank Tests

@MainActor
struct RankTests {

    @Test func rankNames() throws {
        let codes = ["trainee", "expert", "elite", "champion", "master"]
        let expected = ["Thực tập", "Chuyên gia", "Ưu tú", "Nhà vô địch", "Bậc thầy"]

        for (code, name) in zip(codes, expected) {
            let json = """
            {"userId":1,"email":"a@b.com","fullName":"T","rankCode":"\(code)"}
            """.data(using: .utf8)!
            let user = try JSONDecoder().decode(User.self, from: json)
            #expect(user.rankName == name)
        }
    }
}

// MARK: - Cache Manager Tests

@MainActor
struct CacheManagerTests {

    @Test func saveAndLoadFresh() async throws {
        let cache = CacheManager.shared
        let descriptor = CacheDescriptor<CacheTestPayload>(
            baseKey: "cache_fresh_\(UUID().uuidString)",
            scope: .publicData,
            ttl: .medium
        )
        let payload = CacheTestPayload(value: "fresh")

        await cache.remove(for: descriptor)
        await cache.save(payload, for: descriptor)

        let loaded = await cache.loadFresh(for: descriptor)

        #expect(loaded == payload)
        await cache.remove(for: descriptor)
    }

    @Test func loadFreshReturnsNilButLoadStaleReturnsExpiredData() async throws {
        let cache = CacheManager.shared
        let descriptor = CacheDescriptor<CacheTestPayload>(
            baseKey: "cache_expired_\(UUID().uuidString)",
            scope: .publicData,
            ttl: .medium
        )
        let payload = CacheTestPayload(value: "expired")

        await cache.remove(for: descriptor)
        try writeCacheFile(
            for: descriptor,
            value: payload,
            expiresAt: Date(timeIntervalSinceNow: -30)
        )

        let fresh = await cache.loadFresh(for: descriptor)
        let stale = await cache.loadStale(for: descriptor)

        #expect(fresh == nil)
        #expect(stale == payload)
        await cache.remove(for: descriptor)
    }

    @Test func versionMismatchDeletesEntry() async throws {
        let cache = CacheManager.shared
        let descriptor = CacheDescriptor<CacheTestPayload>(
            baseKey: "cache_version_\(UUID().uuidString)",
            scope: .publicData,
            ttl: .medium,
            version: 2
        )

        await cache.remove(for: descriptor)
        try writeCacheFile(
            for: descriptor,
            value: CacheTestPayload(value: "stale-version"),
            expiresAt: Date(timeIntervalSinceNow: 60),
            version: 1
        )

        let loaded = await cache.loadFresh(for: descriptor)

        #expect(loaded == nil)
        #expect(FileManager.default.fileExists(atPath: cacheFileURL(for: descriptor).path) == false)
    }

    @Test func corruptedFileIsRemoved() async throws {
        let cache = CacheManager.shared
        let descriptor = CacheDescriptor<CacheTestPayload>(
            baseKey: "cache_corrupt_\(UUID().uuidString)",
            scope: .publicData,
            ttl: .medium
        )
        let url = cacheFileURL(for: descriptor)

        await cache.remove(for: descriptor)
        try "not-json".data(using: .utf8)!.write(to: url)

        let loaded = await cache.loadStale(for: descriptor)

        #expect(loaded == nil)
        #expect(FileManager.default.fileExists(atPath: url.path) == false)
    }

    @Test func clearAllRemovesDiskAndMemory() async throws {
        let cache = CacheManager.shared
        let descriptor = CacheDescriptor<CacheTestPayload>(
            baseKey: "cache_clear_\(UUID().uuidString)",
            scope: .publicData,
            ttl: .medium
        )

        await cache.save(CacheTestPayload(value: "clear"), for: descriptor)
        await cache.clearAll()

        let loaded = await cache.loadStale(for: descriptor)
        #expect(loaded == nil)
        #expect(FileManager.default.fileExists(atPath: cacheFileURL(for: descriptor).path) == false)
    }

    @Test func invalidateScopeOnlyRemovesMatchingEntries() async throws {
        let cache = CacheManager.shared
        let publicDescriptor = CacheDescriptor<CacheTestPayload>(
            baseKey: "cache_public_\(UUID().uuidString)",
            scope: .publicData,
            ttl: .medium
        )
        let userDescriptor = CacheDescriptor<CacheTestPayload>(
            baseKey: "cache_user_\(UUID().uuidString)",
            scope: .user(99),
            ttl: .medium
        )

        await cache.save(CacheTestPayload(value: "public"), for: publicDescriptor)
        await cache.save(CacheTestPayload(value: "user"), for: userDescriptor)

        await cache.invalidate(scope: .publicData)

        let publicValue = await cache.loadStale(for: publicDescriptor)
        let userValue = await cache.loadStale(for: userDescriptor)

        #expect(publicValue == nil)
        #expect(userValue == CacheTestPayload(value: "user"))

        await cache.remove(for: userDescriptor)
    }
}

// MARK: - Auth Cache Lifecycle Tests

@MainActor
struct AuthCacheLifecycleTests {

    @Test func logoutClearsCacheAndActiveUser() async throws {
        let cache = CacheManager.shared
        let descriptor = CacheDescriptor<CacheTestPayload>(
            baseKey: "logout_cache_\(UUID().uuidString)",
            scope: .publicData,
            ttl: .medium
        )

        await cache.save(CacheTestPayload(value: "persisted"), for: descriptor)
        await cache.setActiveUserID(42)

        let authManager = AuthManager()
        await authManager.logout()

        let cached = await cache.loadStale(for: descriptor)
        let activeUserId = await cache.activeUserID()

        #expect(cached == nil)
        #expect(activeUserId == nil)
    }
}
