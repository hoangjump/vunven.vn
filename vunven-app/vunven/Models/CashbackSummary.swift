import Foundation

struct CashbackSummary: Codable, Sendable {
    private let _pending: FlexibleDouble?
    private let _confirmed: FlexibleDouble?
    private let _approved: FlexibleDouble?
    private let _total: FlexibleDouble?
    private let _balance: FlexibleDouble?

    var pending: Double { _pending?.value ?? 0 }
    var confirmed: Double { _confirmed?.value ?? 0 }
    var approved: Double { _approved?.value ?? 0 }
    var total: Double { _total?.value ?? 0 }
    var balance: Double { _balance?.value ?? 0 }

    enum CodingKeys: String, CodingKey {
        case _pending = "pending"
        case _confirmed = "confirmed"
        case _approved = "approved"
        case _total = "total"
        case _balance = "balance"
    }
}

struct CoinBalance: Sendable {
    let coinBalance: Int
    let pendingCoins: Int
    let totalEarned: Int
    let vndEquivalent: Double
    let config: CoinConfig?
}

extension CoinBalance: Codable {
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        coinBalance = Self.decodeInt(c, .coinBalance)
        pendingCoins = Self.decodeInt(c, .pendingCoins)
        totalEarned = Self.decodeInt(c, .totalEarned)
        vndEquivalent = Self.decodeDouble(c, .vndEquivalent)
        config = try? c.decodeIfPresent(CoinConfig.self, forKey: .config)
    }

    private enum CodingKeys: String, CodingKey {
        case coinBalance, pendingCoins, totalEarned, vndEquivalent, config
    }

    private static func decodeInt(_ c: KeyedDecodingContainer<CodingKeys>, _ key: CodingKeys) -> Int {
        if let v = try? c.decode(Int.self, forKey: key) { return v }
        if let v = try? c.decode(Double.self, forKey: key) { return Int(v) }
        if let s = try? c.decode(String.self, forKey: key), let v = Double(s) { return Int(v) }
        return 0
    }

    private static func decodeDouble(_ c: KeyedDecodingContainer<CodingKeys>, _ key: CodingKeys) -> Double {
        if let v = try? c.decode(Double.self, forKey: key) { return v }
        if let v = try? c.decode(Int.self, forKey: key) { return Double(v) }
        if let s = try? c.decode(String.self, forKey: key), let v = Double(s) { return v }
        return 0
    }
}

struct CoinConfig: Sendable {
    let cashbackRate: Double
    let withdrawRate: Double
    let voucherRate: Double
    let minWithdrawCoins: Int
}

extension CoinConfig: Codable {
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        cashbackRate = Self.d(c, .cashbackRate)
        withdrawRate = Self.d(c, .withdrawRate)
        voucherRate = Self.d(c, .voucherRate)
        minWithdrawCoins = Self.i(c, .minWithdrawCoins)
    }

    private enum CodingKeys: String, CodingKey {
        case cashbackRate, withdrawRate, voucherRate, minWithdrawCoins
    }

    private static func d(_ c: KeyedDecodingContainer<CodingKeys>, _ key: CodingKeys) -> Double {
        if let v = try? c.decode(Double.self, forKey: key) { return v }
        if let s = try? c.decode(String.self, forKey: key), let v = Double(s) { return v }
        return 0
    }

    private static func i(_ c: KeyedDecodingContainer<CodingKeys>, _ key: CodingKeys) -> Int {
        if let v = try? c.decode(Int.self, forKey: key) { return v }
        if let s = try? c.decode(String.self, forKey: key), let v = Int(s) { return v }
        return 0
    }
}
