import Foundation

struct User: Codable, Identifiable, Sendable {
    let userId: Int
    let email: String
    let fullName: String
    let phone: String?
    let avatar: String?
    private let _balance: FlexibleDouble?
    private let _coinBalance: FlexibleDouble?
    let isVerified: Bool?
    let referralCode: String?
    let rankCode: String?
    let totalOrders: Int?
    private let _totalCashbackEarned: FlexibleDouble?
    let telegramId: String?
    let telegramUsername: String?
    let telegramLinkUrl: String?
    let withdrawalOTPEnabled: Bool
    let createdAt: String?
    let role: String?

    var id: Int { userId }
    var balance: Double { _balance?.value ?? 0 }
    var coinBalance: Int { Int(_coinBalance?.value ?? 0) }
    var totalCashbackEarned: Double { _totalCashbackEarned?.value ?? 0 }
    var isTelegramLinked: Bool {
        if let telegramId, !telegramId.isEmpty {
            return true
        }
        if let telegramUsername, !telegramUsername.isEmpty {
            return true
        }
        return false
    }

    var displayName: String {
        fullName.isEmpty ? email : fullName
    }

    var rankName: String {
        switch rankCode {
        case "trainee": return "Thực tập"
        case "expert": return "Chuyên gia"
        case "elite": return "Ưu tú"
        case "champion": return "Nhà vô địch"
        case "master": return "Bậc thầy"
        default: return "Thực tập"
        }
    }

    enum CodingKeys: String, CodingKey {
        case userId, email, fullName, phone, avatar
        case _balance = "balance"
        case _coinBalance = "coinBalance"
        case isVerified, referralCode, rankCode
        case totalOrders
        case _totalCashbackEarned = "totalCashbackEarned"
        case telegramId
        case telegramIdSnake = "telegram_id"
        case telegramUserId = "telegramUserId"
        case telegramUserIdSnake = "telegram_user_id"
        case telegramChatId = "telegramChatId"
        case telegramChatIdSnake = "telegram_chat_id"
        case telegramUsername
        case telegramUsernameSnake = "telegram_username"
        case telegramLinkUrl
        case telegramLinkUrlSnake = "telegram_link_url"
        case telegramUrl
        case telegramUrlSnake = "telegram_url"
        case telegramBotUrl
        case telegramBotUrlSnake = "telegram_bot_url"
        case telegramConnectUrl
        case telegramConnectUrlSnake = "telegram_connect_url"
        case withdrawalOTPEnabled
        case withdrawalOTPEnabledSnake = "withdrawal_otp_enabled"
        case otpEnabled
        case otpEnabledSnake = "otp_enabled"
        case twoFactorEnabled
        case twoFactorEnabledSnake = "two_factor_enabled"
        case securityOtpEnabled
        case securityOtpEnabledSnake = "security_otp_enabled"
        case createdAt, role
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        userId = try container.decode(Int.self, forKey: .userId)
        email = try container.decode(String.self, forKey: .email)
        fullName = try container.decode(String.self, forKey: .fullName)
        phone = try container.decodeIfPresent(String.self, forKey: .phone)
        avatar = try container.decodeIfPresent(String.self, forKey: .avatar)
        _balance = try container.decodeIfPresent(FlexibleDouble.self, forKey: ._balance)
        _coinBalance = try container.decodeIfPresent(FlexibleDouble.self, forKey: ._coinBalance)
        isVerified = try container.decodeIfPresent(Bool.self, forKey: .isVerified)
        referralCode = try container.decodeIfPresent(String.self, forKey: .referralCode)
        rankCode = try container.decodeIfPresent(String.self, forKey: .rankCode)
        totalOrders = try container.decodeIfPresent(Int.self, forKey: .totalOrders)
        _totalCashbackEarned = try container.decodeIfPresent(FlexibleDouble.self, forKey: ._totalCashbackEarned)
        createdAt = try container.decodeIfPresent(String.self, forKey: .createdAt)
        role = try container.decodeIfPresent(String.self, forKey: .role)

        if let stringValue = Self.decodeString(container, forKeys: [.telegramId, .telegramIdSnake, .telegramUserId, .telegramUserIdSnake, .telegramChatId, .telegramChatIdSnake]) {
            telegramId = stringValue
        } else if let intValue = Self.decodeInt(container, forKeys: [.telegramId, .telegramIdSnake, .telegramUserId, .telegramUserIdSnake, .telegramChatId, .telegramChatIdSnake]) {
            telegramId = String(intValue)
        } else {
            telegramId = nil
        }

        telegramUsername = Self.decodeString(container, forKeys: [.telegramUsername, .telegramUsernameSnake])
        telegramLinkUrl = Self.decodeString(container, forKeys: [.telegramLinkUrl, .telegramLinkUrlSnake])
            ?? Self.decodeString(container, forKeys: [.telegramUrl, .telegramUrlSnake])
            ?? Self.decodeString(container, forKeys: [.telegramBotUrl, .telegramBotUrlSnake])
            ?? Self.decodeString(container, forKeys: [.telegramConnectUrl, .telegramConnectUrlSnake])

        withdrawalOTPEnabled = Self.decodeBool(container, forKeys: [.withdrawalOTPEnabled, .withdrawalOTPEnabledSnake])
            ?? Self.decodeBool(container, forKeys: [.otpEnabled, .otpEnabledSnake])
            ?? Self.decodeBool(container, forKeys: [.twoFactorEnabled, .twoFactorEnabledSnake])
            ?? Self.decodeBool(container, forKeys: [.securityOtpEnabled, .securityOtpEnabledSnake])
            ?? false
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(userId, forKey: .userId)
        try container.encode(email, forKey: .email)
        try container.encode(fullName, forKey: .fullName)
        try container.encodeIfPresent(phone, forKey: .phone)
        try container.encodeIfPresent(avatar, forKey: .avatar)
        try container.encodeIfPresent(_balance, forKey: ._balance)
        try container.encodeIfPresent(_coinBalance, forKey: ._coinBalance)
        try container.encodeIfPresent(isVerified, forKey: .isVerified)
        try container.encodeIfPresent(referralCode, forKey: .referralCode)
        try container.encodeIfPresent(rankCode, forKey: .rankCode)
        try container.encodeIfPresent(totalOrders, forKey: .totalOrders)
        try container.encodeIfPresent(_totalCashbackEarned, forKey: ._totalCashbackEarned)
        try container.encodeIfPresent(telegramId, forKey: .telegramId)
        try container.encodeIfPresent(telegramUsername, forKey: .telegramUsername)
        try container.encodeIfPresent(telegramLinkUrl, forKey: .telegramLinkUrl)
        try container.encode(withdrawalOTPEnabled, forKey: .withdrawalOTPEnabled)
        try container.encodeIfPresent(createdAt, forKey: .createdAt)
        try container.encodeIfPresent(role, forKey: .role)
    }

    private static func decodeString(_ container: KeyedDecodingContainer<CodingKeys>, forKeys keys: [CodingKeys]) -> String? {
        for key in keys {
            do {
                if let value = try container.decodeIfPresent(String.self, forKey: key) {
                    return value
                }
            } catch {
                continue
            }
        }
        return nil
    }

    private static func decodeInt(_ container: KeyedDecodingContainer<CodingKeys>, forKeys keys: [CodingKeys]) -> Int? {
        for key in keys {
            if let value = try? container.decode(Int.self, forKey: key) {
                return value
            }
        }
        if let stringValue = decodeString(container, forKeys: keys) {
            return Int(stringValue)
        }
        return nil
    }

    private static func decodeBool(_ container: KeyedDecodingContainer<CodingKeys>, forKeys keys: [CodingKeys]) -> Bool? {
        for key in keys {
            if let value = try? container.decode(Bool.self, forKey: key) {
                return value
            }
        }
        if let stringValue = decodeString(container, forKeys: keys) {
            switch stringValue.lowercased() {
            case "true", "1", "yes":
                return true
            case "false", "0", "no":
                return false
            default:
                return nil
            }
        }
        return nil
    }
}
