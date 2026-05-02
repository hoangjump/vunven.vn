import Foundation
import SwiftUI

// MARK: - Models

enum WithdrawalStatus: String, Codable, CaseIterable, Sendable {
    case pending
    case processing
    case completed
    case rejected

    var displayName: String {
        switch self {
        case .pending: return "Chờ xử lý"
        case .processing: return "Đang xử lý"
        case .completed: return "Hoàn thành"
        case .rejected: return "Từ chối"
        }
    }

    var color: Color {
        switch self {
        case .pending: return .tvWarning
        case .processing: return .tvInfo
        case .completed: return .tvSuccess
        case .rejected: return .tvDanger
        }
    }

    var backgroundColor: Color {
        switch self {
        case .pending: return .tvWarningLight
        case .processing: return Color.tvInfo.opacity(0.12)
        case .completed: return .tvSuccessLight
        case .rejected: return .tvDangerLight
        }
    }

    var icon: String {
        switch self {
        case .pending: return "clock.fill"
        case .processing: return "hourglass.circle.fill"
        case .completed: return "checkmark.circle.fill"
        case .rejected: return "xmark.circle.fill"
        }
    }
}

enum WithdrawalMethodType: String, CaseIterable, Identifiable, Sendable, Codable {
    case bankTransfer = "bank_transfer"
    case ewallet
    case paypal
    case unsupported = "__unsupported__"

    var id: String { rawValue }

    var fallbackName: String {
        switch self {
        case .bankTransfer: return "Bank Transfer"
        case .ewallet: return "E-Wallet"
        case .paypal: return "PayPal"
        case .unsupported: return "Unsupported"
        }
    }

    var displayName: String {
        switch self {
        case .bankTransfer: return "Chuyển khoản ngân hàng"
        case .ewallet: return "Ví điện tử"
        case .paypal: return "PayPal"
        case .unsupported: return "Khác"
        }
    }

    var icon: String {
        switch self {
        case .bankTransfer: return "building.columns.fill"
        case .ewallet: return "wallet.pass.fill"
        case .paypal: return "p.circle.fill"
        case .unsupported: return "questionmark.circle.fill"
        }
    }

    var isSupportedByApp: Bool {
        switch self {
        case .bankTransfer, .ewallet:
            return true
        case .paypal, .unsupported:
            return false
        }
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        let rawValue = try container.decode(String.self)
        self = WithdrawalMethodType(rawValue: rawValue) ?? .unsupported
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(rawValue)
    }
}

enum WithdrawalHistoryFilter: String, CaseIterable, Identifiable, Sendable {
    case all
    case pending
    case processing
    case completed
    case rejected

    var id: String { rawValue }

    var queryValue: String? {
        self == .all ? nil : rawValue
    }

    var displayName: String {
        switch self {
        case .all: return "Tất cả"
        case .pending: return "Chờ xử lý"
        case .processing: return "Đang xử lý"
        case .completed: return "Hoàn thành"
        case .rejected: return "Từ chối"
        }
    }
}

struct WithdrawalLimits: Codable, Sendable {
    let rank: String?
    let rankCode: String?
    private let _maxPerRequest: FlexibleDouble?
    private let _dailyLimit: FlexibleDouble?
    private let _monthlyLimit: FlexibleDouble?
    private let _todayWithdrawn: FlexibleDouble?
    private let _monthWithdrawn: FlexibleDouble?
    private let _dailyRemaining: FlexibleDouble?
    private let _monthlyRemaining: FlexibleDouble?

    var maxPerRequest: Double { _maxPerRequest?.value ?? 500_000 }
    var dailyLimit: Double { _dailyLimit?.value ?? 1_000_000 }
    var monthlyLimit: Double { _monthlyLimit?.value ?? 10_000_000 }
    var todayWithdrawn: Double { _todayWithdrawn?.value ?? 0 }
    var monthWithdrawn: Double { _monthWithdrawn?.value ?? 0 }
    var dailyRemaining: Double? { _dailyRemaining?.value }
    var monthlyRemaining: Double? { _monthlyRemaining?.value }

    var remainingTodayValue: Double {
        max(dailyRemaining ?? (dailyLimit - todayWithdrawn), 0)
    }

    var remainingMonthValue: Double {
        max(monthlyRemaining ?? (monthlyLimit - monthWithdrawn), 0)
    }

    var rankDisplayName: String {
        rank ?? "Thành viên"
    }

    enum CodingKeys: String, CodingKey {
        case rank, rankCode
        case _maxPerRequest = "maxPerRequest"
        case _dailyLimit = "dailyLimit"
        case _monthlyLimit = "monthlyLimit"
        case _todayWithdrawn = "todayWithdrawn"
        case _monthWithdrawn = "monthWithdrawn"
        case _dailyRemaining = "dailyRemaining"
        case _monthlyRemaining = "monthlyRemaining"
    }
}

struct WithdrawalMethod: Codable, Identifiable, Sendable {
    let method: WithdrawalMethodType
    let name: String

    var id: String { method.rawValue }

    var displayName: String {
        name.isEmpty ? method.fallbackName : name
    }
}

struct WithdrawalItem: Codable, Identifiable, Sendable {
    let withdrawalId: Int
    let userId: Int?
    private let _amount: FlexibleDouble?
    let method: String?
    let accountDetails: AccountDetails?
    let status: WithdrawalStatus
    let requestedAt: String?
    let processedAt: String?
    let completedAt: String?
    let adminNote: String?

    var id: Int { withdrawalId }
    var amount: Double { _amount?.value ?? 0 }

    var methodType: WithdrawalMethodType {
        WithdrawalMethodType(rawValue: method ?? "") ?? .unsupported
    }

    var hasMeaningfulAccountDetails: Bool {
        accountDetails?.hasDisplayContent == true
    }

    var historyDedupKey: String {
        "\(Int(amount))|\(method ?? "")|\(status.rawValue)|\(requestedAtSecondKey)"
    }

    private var requestedAtSecondKey: String {
        guard let requestedAt else { return "id:\(withdrawalId)" }
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let date = formatter.date(from: requestedAt) {
            return String(Int(date.timeIntervalSince1970))
        }
        formatter.formatOptions = [.withInternetDateTime]
        if let date = formatter.date(from: requestedAt) {
            return String(Int(date.timeIntervalSince1970))
        }
        return requestedAt
    }

    enum CodingKeys: String, CodingKey {
        case withdrawalId, userId, method, accountDetails, status
        case requestedAt, processedAt, completedAt, adminNote
        case _amount = "amount"
    }
}

extension WithdrawalItem {
    init(
        withdrawalId: Int,
        userId: Int?,
        amount: Double,
        method: String?,
        accountDetails: AccountDetails?,
        status: WithdrawalStatus,
        requestedAt: String?,
        processedAt: String?,
        completedAt: String?,
        adminNote: String?
    ) {
        self.withdrawalId = withdrawalId
        self.userId = userId
        self._amount = FlexibleDouble(amount)
        self.method = method
        self.accountDetails = accountDetails
        self.status = status
        self.requestedAt = requestedAt
        self.processedAt = processedAt
        self.completedAt = completedAt
        self.adminNote = adminNote
    }
}

struct AccountDetails: Codable, Sendable {
    let bankName: String?
    let bankAccount: String?
    let accountHolder: String?
    let ewalletType: String?
    let ewalletNumber: String?

    var hasDisplayContent: Bool {
        !compactDisplayParts.isEmpty
    }

    var summaryText: String? {
        let parts = compactDisplayParts
        return parts.isEmpty ? nil : parts.joined(separator: " • ")
    }

    var titleText: String {
        if let bankName, !bankName.isEmpty {
            return bankName
        }
        if let ewalletType, !ewalletType.isEmpty {
            return Self.displayName(for: ewalletType)
        }
        return "Tài khoản nhận"
    }

    var subtitleText: String? {
        if let bankAccount, !bankAccount.isEmpty {
            return bankAccount
        }
        if let ewalletNumber, !ewalletNumber.isEmpty {
            return ewalletNumber
        }
        return nil
    }

    var detailText: String? {
        if let accountHolder, !accountHolder.isEmpty {
            return accountHolder
        }
        return nil
    }

    static func displayName(for ewalletType: String) -> String {
        switch ewalletType.lowercased() {
        case "momo": return "MoMo"
        case "zalopay": return "ZaloPay"
        default: return ewalletType.uppercased()
        }
    }

    private var compactDisplayParts: [String] {
        var parts: [String] = []
        if let bankName, !bankName.isEmpty {
            parts.append(bankName)
        } else if let ewalletType, !ewalletType.isEmpty {
            parts.append(Self.displayName(for: ewalletType))
        }

        if let bankAccount, !bankAccount.isEmpty {
            parts.append(bankAccount)
        } else if let ewalletNumber, !ewalletNumber.isEmpty {
            parts.append(ewalletNumber)
        }

        return parts
    }
}

struct WithdrawalHistoryPage: Codable, Sendable {
    let items: [WithdrawalItem]
    let total: Int
    let page: Int
    let limit: Int
    let totalPages: Int

    static let empty = WithdrawalHistoryPage(items: [], total: 0, page: 1, limit: 20, totalPages: 0)

    init(items: [WithdrawalItem], total: Int, page: Int, limit: Int, totalPages: Int) {
        self.items = items
        self.total = total
        self.page = page
        self.limit = limit
        self.totalPages = totalPages
    }

    private enum CodingKeys: String, CodingKey {
        case items
        case total
        case page
        case limit
        case totalPages
        case data
        case meta
    }

    private enum MetaKeys: String, CodingKey {
        case total
        case page
        case limit
        case totalPages
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)

        if let items = try? container.decode([WithdrawalItem].self, forKey: .items) {
            self.items = items
            self.total = (try? container.decode(Int.self, forKey: .total)) ?? items.count
            self.page = (try? container.decode(Int.self, forKey: .page)) ?? 1
            self.limit = (try? container.decode(Int.self, forKey: .limit)) ?? 20
            self.totalPages = (try? container.decode(Int.self, forKey: .totalPages)) ?? 1
            return
        }

        if let items = try? container.decode([WithdrawalItem].self, forKey: .data) {
            let meta = try? container.nestedContainer(keyedBy: MetaKeys.self, forKey: .meta)
            self.items = items
            self.total = Self.decodeMeta(meta, key: .total) ?? items.count
            self.page = Self.decodeMeta(meta, key: .page) ?? 1
            self.limit = Self.decodeMeta(meta, key: .limit) ?? 20
            self.totalPages = Self.decodeMeta(meta, key: .totalPages) ?? (items.isEmpty ? 0 : 1)
            return
        }

        self = .empty
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(items, forKey: .items)
        try container.encode(total, forKey: .total)
        try container.encode(page, forKey: .page)
        try container.encode(limit, forKey: .limit)
        try container.encode(totalPages, forKey: .totalPages)
    }

    private static func decodeMeta(_ container: KeyedDecodingContainer<MetaKeys>?, key: MetaKeys) -> Int? {
        guard let container else { return nil }
        return try? container.decode(Int.self, forKey: key)
    }
}

actor WithdrawalRequestGate {
    static let shared = WithdrawalRequestGate()

    private var inFlightKeys: Set<String> = []
    private var recentSuccess: [String: Date] = [:]
    private let cooldown: TimeInterval = 5

    func begin(key: String) -> Bool {
        cleanupExpired()

        if inFlightKeys.contains(key) {
            return false
        }

        if let lastSuccessAt = recentSuccess[key],
           Date().timeIntervalSince(lastSuccessAt) < cooldown {
            return false
        }

        inFlightKeys.insert(key)
        return true
    }

    func finish(key: String, succeeded: Bool) {
        inFlightKeys.remove(key)
        if succeeded {
            recentSuccess[key] = Date()
        }
        cleanupExpired()
    }

    private func cleanupExpired() {
        let now = Date()
        recentSuccess = recentSuccess.filter { now.timeIntervalSince($0.value) < cooldown }
    }
}

// MARK: - Service

struct WithdrawalService {
    private static let requestGate = WithdrawalRequestGate.shared

    private struct OTPRequestEnvelope: Codable {
        let success: Bool
        let message: String?
        let error: String?
    }

    private struct WithdrawalRequestEnvelope: Codable {
        let success: Bool
        let message: String?
        let error: String?
    }

    func getLimits() async throws -> WithdrawalLimits {
        try await APIClient.shared.request(.withdrawalLimits)
    }

    func getMethods() async throws -> [WithdrawalMethod] {
        try await APIClient.shared.request(.withdrawalMethods)
    }

    func getBankAccounts() async throws -> [BankAccount] {
        try await APIClient.shared.request(.bankAccounts)
    }

    func requestOTP() async throws -> String {
        let response: OTPRequestEnvelope = try await APIClient.shared.requestDirect(.withdrawalRequestOTP)
        if response.success {
            return response.message ?? "OTP đã được gửi qua Telegram."
        }
        throw APIError.clientError(response.message ?? response.error ?? "Không thể gửi OTP lúc này.")
    }

    func requestWithdrawal(amount: Int, method: WithdrawalMethodType, accountDetails: [String: Any], otpCode: String? = nil) async throws -> WithdrawalItem {
        let clientRequestId = UUID().uuidString.lowercased()
        let requestKey = Self.makeRequestKey(amount: amount, method: method, accountDetails: accountDetails)
        let allowed = await Self.requestGate.begin(key: requestKey)
        guard allowed else {
            #if DEBUG
            print("[Withdrawal] Blocked duplicate request: \(requestKey)")
            #endif
            throw APIError.clientError("Yêu cầu đang được xử lý, vui lòng chờ.")
        }

        var didSucceed = false
        defer {
            Task {
                await Self.requestGate.finish(key: requestKey, succeeded: didSucceed)
            }
        }

        #if DEBUG
        print("[Withdrawal] Sending request: \(requestKey) clientRequestId=\(clientRequestId)")
        #endif

        let response: WithdrawalRequestEnvelope = try await APIClient.shared.requestDirect(
            .requestWithdrawal(
                amount: amount,
                method: method.rawValue,
                accountDetails: accountDetails,
                clientRequestId: clientRequestId,
                otpCode: otpCode
            )
        )
        guard response.success else {
            throw APIError.clientError(response.message ?? response.error ?? "Không thể tạo yêu cầu đổi thưởng.")
        }
        didSucceed = true

        let latestHistory = try? await getHistory(page: 1, limit: 10)
        if let matchedItem = latestHistory?.items.first(where: { item in
            Int(item.amount) == amount && item.methodType == method
        }) {
            #if DEBUG
            print("[Withdrawal] Success request: \(requestKey) clientRequestId=\(clientRequestId) -> #\(matchedItem.withdrawalId)")
            #endif
            return matchedItem
        }

        let fallbackItem = WithdrawalItem(
            withdrawalId: 0,
            userId: nil,
            amount: Double(amount),
            method: method.rawValue,
            accountDetails: decodeAccountDetails(from: accountDetails),
            status: .pending,
            requestedAt: ISO8601DateFormatter().string(from: Date()),
            processedAt: nil,
            completedAt: nil,
            adminNote: response.message
        )

        #if DEBUG
        print("[Withdrawal] Success request: \(requestKey) clientRequestId=\(clientRequestId) -> fallback item")
        #endif

        return fallbackItem
    }

    func getHistory(page: Int = 1, limit: Int = 20, status: String? = nil) async throws -> WithdrawalHistoryPage {
        try await APIClient.shared.request(.withdrawalHistory(page: page, limit: limit, status: status))
    }

    private static func makeRequestKey(amount: Int, method: WithdrawalMethodType, accountDetails: [String: Any]) -> String {
        let detailsString: String
        if let data = try? JSONSerialization.data(withJSONObject: accountDetails, options: [.sortedKeys]),
           let json = String(data: data, encoding: .utf8) {
            detailsString = json
        } else {
            detailsString = accountDetails.description
        }
        return "\(method.rawValue)|\(amount)|\(detailsString)"
    }

    private func decodeAccountDetails(from dictionary: [String: Any]) -> AccountDetails? {
        guard JSONSerialization.isValidJSONObject(dictionary),
              let data = try? JSONSerialization.data(withJSONObject: dictionary) else {
            return nil
        }
        return try? JSONDecoder().decode(AccountDetails.self, from: data)
    }
}
