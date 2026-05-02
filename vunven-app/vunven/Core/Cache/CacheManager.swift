import Foundation

nonisolated enum CacheTTL: TimeInterval, Sendable {
    case realtime = 60        // 1 min — Shopee hạt gạo
    case short = 120          // 2 min — Deal 1K
    case medium = 300         // 5 min — user data, Lazada
    case long = 600           // 10 min — leaderboard, merchants
    case banner = 900         // 15 min — banners
    case campaign = 1800      // 30 min — AccessTrade campaigns
}

nonisolated enum CacheScope: Hashable, Sendable {
    case publicData
    case session
    case user(Int)

    var storageComponent: String {
        switch self {
        case .publicData:
            return "public"
        case .session:
            return "session"
        case .user(let userId):
            return "user_\(userId)"
        }
    }

    static func from(storageComponent: String) -> CacheScope? {
        if storageComponent == "public" {
            return .publicData
        }
        if storageComponent == "session" {
            return .session
        }
        if storageComponent.hasPrefix("user_"),
           let userId = Int(storageComponent.replacingOccurrences(of: "user_", with: "")) {
            return .user(userId)
        }
        return nil
    }
}

nonisolated struct CacheDescriptor<Value>: Sendable {
    let baseKey: String
    let scope: CacheScope
    let ttl: CacheTTL
    let version: Int

    init(baseKey: String, scope: CacheScope, ttl: CacheTTL, version: Int = 1) {
        self.baseKey = baseKey
        self.scope = scope
        self.ttl = ttl
        self.version = version
    }

    var fileName: String {
        "v\(version)__\(scope.storageComponent)__\(sanitizedBaseKey).json"
    }

    var versionlessSuffix: String {
        "__\(scope.storageComponent)__\(sanitizedBaseKey).json"
    }

    var sanitizedBaseKey: String {
        let allowed = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: "-_"))
        let sanitized = String(String.UnicodeScalarView(
            baseKey.unicodeScalars.map { allowed.contains($0) ? $0 : "_" }
        ))
        let collapsed = sanitized.replacingOccurrences(of: "__", with: "_")
        let trimmed = collapsed.trimmingCharacters(in: CharacterSet(charactersIn: "_"))
        return trimmed.isEmpty ? "cache" : trimmed
    }
}

nonisolated private struct CacheDiskPayload: Codable, Sendable {
    let version: Int
    let scope: String
    let baseKey: String
    let expiresAt: TimeInterval
    let cachedAt: TimeInterval
    let data: String?
}

nonisolated private struct CacheEntry: Sendable {
    let payload: CacheDiskPayload
    let data: Data?
}

nonisolated enum AppCache {
    static let banners = CacheDescriptor<[Banner]>(
        baseKey: "banners",
        scope: .publicData,
        ttl: .banner
    )

    static let dashboardCampaigns = CacheDescriptor<[AccessTradeCampaignLink]>(
        baseKey: "dashboard_campaigns",
        scope: .publicData,
        ttl: .campaign
    )

    static let dealTimeSlots = CacheDescriptor<FlashDealTimeSlotsResponse>(
        baseKey: "deal_time_slots",
        scope: .publicData,
        ttl: .short
    )

    static let shopeeXu = CacheDescriptor<[ShopeeXuItem]>(
        baseKey: "shopee_xu",
        scope: .publicData,
        ttl: .realtime
    )

    static let lazadaCampaigns = CacheDescriptor<[LazadaCampaign]>(
        baseKey: "lazada_campaigns",
        scope: .publicData,
        ttl: .medium
    )

    static let leaderboard = CacheDescriptor<[LeaderboardUser]>(
        baseKey: "leaderboard",
        scope: .publicData,
        ttl: .long
    )

    static let merchants = CacheDescriptor<[Merchant]>(
        baseKey: "merchants",
        scope: .publicData,
        ttl: .long
    )

    static func dealProducts(startTime: Int, priceRange: String) -> CacheDescriptor<FlashDealProductsResponse> {
        CacheDescriptor(
            baseKey: "deal_products_\(startTime)_\(priceRange)",
            scope: .publicData,
            ttl: .short
        )
    }

    static func lazadaProducts(page: Int, campaign: String?) -> CacheDescriptor<LazadaProductsResponse> {
        CacheDescriptor(
            baseKey: "lazada_products_\(page)_\(campaign ?? "all")",
            scope: .publicData,
            ttl: .medium
        )
    }

    static func userProfile(userId: Int) -> CacheDescriptor<User> {
        CacheDescriptor(
            baseKey: "user_profile",
            scope: .user(userId),
            ttl: .medium
        )
    }

    static func cashbackSummary(userId: Int) -> CacheDescriptor<CashbackSummary> {
        CacheDescriptor(
            baseKey: "cashback_summary",
            scope: .user(userId),
            ttl: .medium
        )
    }

    static func coinBalance(userId: Int) -> CacheDescriptor<CoinBalance> {
        CacheDescriptor(
            baseKey: "coin_balance",
            scope: .user(userId),
            ttl: .medium
        )
    }
}

/// File-based JSON cache with typed descriptors and scoped invalidation.
actor CacheManager {
    static let shared = CacheManager()
    nonisolated static let cacheDirectoryName = "tv_cache"

    private let fileManager = FileManager.default
    private let defaults = UserDefaults.standard
    private let cacheDir: URL
    private var memoryCache: [String: CacheEntry] = [:]

    private static let activeUserIDDefaultsKey = "tv.active_user_id"

    private init() {
        let caches = fileManager.urls(for: .cachesDirectory, in: .userDomainMask).first!
        cacheDir = caches.appendingPathComponent(Self.cacheDirectoryName, isDirectory: true)
        try? fileManager.createDirectory(at: cacheDir, withIntermediateDirectories: true)
        Self.sweepExpiredOnDisk(fileManager: fileManager, cacheDir: cacheDir)
    }

    // MARK: - Public API

    func save<T: Codable>(_ value: T, for descriptor: CacheDescriptor<T>) {
        removeLegacyVersions(for: descriptor)

        let encodedData = try? JSONEncoder().encode(value)
        let cachedAt = Date()
        let expiresAt = cachedAt.addingTimeInterval(descriptor.ttl.rawValue)
        let payload = CacheDiskPayload(
            version: descriptor.version,
            scope: descriptor.scope.storageComponent,
            baseKey: descriptor.baseKey,
            expiresAt: expiresAt.timeIntervalSince1970,
            cachedAt: cachedAt.timeIntervalSince1970,
            data: encodedData?.base64EncodedString()
        )
        let entry = CacheEntry(payload: payload, data: encodedData)
        memoryCache[descriptor.fileName] = entry

        guard let fileData = try? JSONEncoder().encode(payload) else { return }
        try? fileData.write(to: fileURL(for: descriptor))
    }

    func loadFresh<T: Codable>(for descriptor: CacheDescriptor<T>) -> T? {
        load(for: descriptor, allowExpired: false)
    }

    func loadStale<T: Codable>(for descriptor: CacheDescriptor<T>) -> T? {
        load(for: descriptor, allowExpired: true)
    }

    func remove<T: Codable>(for descriptor: CacheDescriptor<T>) {
        removeEntry(fileName: descriptor.fileName)
    }

    func invalidate(scope: CacheScope) {
        let memoryFileNames = Array(memoryCache.keys)
        for fileName in memoryFileNames where scopeForFileName(fileName) == scope {
            removeEntry(fileName: fileName)
        }

        let diskEntries = (try? fileManager.contentsOfDirectory(at: cacheDir, includingPropertiesForKeys: nil)) ?? []
        for url in diskEntries where scopeForFileName(url.lastPathComponent) == scope {
            try? fileManager.removeItem(at: url)
        }
    }

    func clearAll() {
        memoryCache.removeAll()
        try? fileManager.removeItem(at: cacheDir)
        try? fileManager.createDirectory(at: cacheDir, withIntermediateDirectories: true)
        Self.sweepExpiredOnDisk(fileManager: fileManager, cacheDir: cacheDir)
    }

    func sweepExpired() {
        Self.sweepExpiredOnDisk(fileManager: fileManager, cacheDir: cacheDir)
    }

    private static func sweepExpiredOnDisk(fileManager: FileManager, cacheDir: URL) {
        let diskEntries = (try? fileManager.contentsOfDirectory(at: cacheDir, includingPropertiesForKeys: nil)) ?? []
        for url in diskEntries {
            guard let fileData = try? Data(contentsOf: url),
                  let payload = try? JSONDecoder().decode(CacheDiskPayload.self, from: fileData) else {
                try? fileManager.removeItem(at: url)
                continue
            }

            if isExpired(payload.expiresAt) {
                try? fileManager.removeItem(at: url)
            }
        }
    }

    func activeUserID() -> Int? {
        defaults.object(forKey: Self.activeUserIDDefaultsKey) as? Int
    }

    func setActiveUserID(_ userID: Int?) {
        if let userID {
            defaults.set(userID, forKey: Self.activeUserIDDefaultsKey)
        } else {
            defaults.removeObject(forKey: Self.activeUserIDDefaultsKey)
        }
    }

    // MARK: - Helpers

    private func load<T: Codable>(for descriptor: CacheDescriptor<T>, allowExpired: Bool) -> T? {
        removeLegacyVersions(for: descriptor)

        if let entry = memoryCache[descriptor.fileName] {
            guard validate(entry.payload, for: descriptor) else {
                removeEntry(fileName: descriptor.fileName)
                return nil
            }
            if !allowExpired && Self.isExpired(entry.payload.expiresAt) {
                return nil
            }
            return decode(entry.data, as: T.self, fileName: descriptor.fileName)
        }

        let url = fileURL(for: descriptor)
        guard let fileData = try? Data(contentsOf: url) else {
            return nil
        }

        guard let payload = try? JSONDecoder().decode(CacheDiskPayload.self, from: fileData) else {
            removeEntry(fileName: descriptor.fileName)
            return nil
        }

        guard validate(payload, for: descriptor) else {
            removeEntry(fileName: descriptor.fileName)
            return nil
        }

        let entry = CacheEntry(
            payload: payload,
            data: payload.data.flatMap { Data(base64Encoded: $0) }
        )
        memoryCache[descriptor.fileName] = entry

        if !allowExpired && Self.isExpired(payload.expiresAt) {
            return nil
        }

        return decode(entry.data, as: T.self, fileName: descriptor.fileName)
    }

    private func decode<T: Codable>(_ data: Data?, as type: T.Type, fileName: String) -> T? {
        guard let data else {
            removeEntry(fileName: fileName)
            return nil
        }

        guard let decoded = try? JSONDecoder().decode(T.self, from: data) else {
            removeEntry(fileName: fileName)
            return nil
        }
        return decoded
    }

    private func validate<T: Codable>(_ payload: CacheDiskPayload, for descriptor: CacheDescriptor<T>) -> Bool {
        payload.version == descriptor.version &&
        payload.scope == descriptor.scope.storageComponent &&
        payload.baseKey == descriptor.baseKey
    }

    private func removeLegacyVersions<T: Codable>(for descriptor: CacheDescriptor<T>) {
        let memoryFileNames = Array(memoryCache.keys)
        for fileName in memoryFileNames where fileName != descriptor.fileName && fileName.hasSuffix(descriptor.versionlessSuffix) {
            removeEntry(fileName: fileName)
        }

        let diskEntries = (try? fileManager.contentsOfDirectory(at: cacheDir, includingPropertiesForKeys: nil)) ?? []
        for url in diskEntries {
            let fileName = url.lastPathComponent
            guard fileName != descriptor.fileName else { continue }
            guard fileName.hasSuffix(descriptor.versionlessSuffix) else { continue }
            try? fileManager.removeItem(at: url)
        }
    }

    private func removeEntry(fileName: String) {
        memoryCache.removeValue(forKey: fileName)
        try? fileManager.removeItem(at: cacheDir.appendingPathComponent(fileName))
    }

    private func fileURL<T: Codable>(for descriptor: CacheDescriptor<T>) -> URL {
        cacheDir.appendingPathComponent(descriptor.fileName)
    }

    private func scopeForFileName(_ fileName: String) -> CacheScope? {
        let stripped = fileName.replacingOccurrences(of: ".json", with: "")
        let components = stripped.components(separatedBy: "__")
        guard components.count >= 3 else { return nil }
        return CacheScope.from(storageComponent: components[1])
    }

    private static func isExpired(_ expiresAtTimestamp: TimeInterval) -> Bool {
        Date().timeIntervalSince1970 > expiresAtTimestamp
    }
}
