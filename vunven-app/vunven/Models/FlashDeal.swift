import Foundation

// MARK: - Deal 1K

struct FlashDealTimeSlotsResponse: Codable, Sendable {
    let timeSlots: [FlashDealTimeSlot]
    let defaultStartTime: Int?
}

struct FlashDealTimeSlot: Codable, Sendable, Identifiable {
    let startTime: Int
    let endTime: Int
    let startTimeDisplay: String
    let endTimeDisplay: String
    var id: Int { startTime }
}

struct FlashDealProductsResponse: Codable, Sendable {
    let products: [FlashDealProduct]
    let hasNext: Bool?
    let currentTime: Int?
    let defaultStartTime: Int?
}

struct FlashDealProduct: Identifiable, Sendable {
    let id: Int
    let itemId: String
    let shopId: String
    let productName: String
    let stock: Int
    let imageUrl: String
    let discountPercent: Int
    let priceBeforeDiscount: Int
    let priceAfterDiscount: Int
    let price: String
    let ratingStar: Double
    let startTime: Int
    let endTime: Int

    var ratingDisplay: String {
        ratingStar > 0 ? String(format: "%.1f", ratingStar) : ""
    }

    var fullImageUrl: String {
        if imageUrl.isEmpty { return "" }
        if imageUrl.hasPrefix("http") { return imageUrl }
        return "https://down-vn.img.susercontent.com/file/\(imageUrl)"
    }

    var productUrl: String {
        "\(Config.apiBaseURL)/flash-deals/go/\(shopId)/\(itemId)"
    }
}

extension FlashDealProduct: Codable {
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = (try? c.decode(Int.self, forKey: .id)) ?? 0
        itemId = (try? c.decode(String.self, forKey: .itemId)) ?? ""
        shopId = (try? c.decode(String.self, forKey: .shopId)) ?? ""
        productName = (try? c.decode(String.self, forKey: .productName)) ?? ""
        stock = (try? c.decode(Int.self, forKey: .stock)) ?? 0
        imageUrl = (try? c.decode(String.self, forKey: .imageUrl)) ?? ""
        discountPercent = (try? c.decode(Int.self, forKey: .discountPercent)) ?? 0
        priceBeforeDiscount = (try? c.decode(Int.self, forKey: .priceBeforeDiscount)) ?? 0
        priceAfterDiscount = (try? c.decode(Int.self, forKey: .priceAfterDiscount)) ?? 0
        price = (try? c.decode(String.self, forKey: .price)) ?? "0"

        // ratingStar can cause "Number not representable" crash — safe decode
        if let d = try? c.decode(Double.self, forKey: .ratingStar) {
            ratingStar = d
        } else if let s = try? c.decode(String.self, forKey: .ratingStar), let d = Double(s) {
            ratingStar = d
        } else {
            ratingStar = 0
        }

        startTime = (try? c.decode(Int.self, forKey: .startTime)) ?? 0
        endTime = (try? c.decode(Int.self, forKey: .endTime)) ?? 0
    }

    private enum CodingKeys: String, CodingKey {
        case id, itemId, shopId, productName, stock, imageUrl
        case discountPercent, priceBeforeDiscount, priceAfterDiscount, price
        case ratingStar, startTime, endTime
    }
}

// MARK: - Shopee hạt gạo

struct ShopeeXuItem: Codable, Identifiable, Sendable {
    let drawId: Int?
    let sessionId: Int?
    let userId: Int?
    let shopId: String?
    let userName: String?
    let startTime: Int?
    let slot: Int?
    let maxcoin: Int?
    let viewer_count: FlexibleDouble?

    var id: Int { drawId ?? 0 }
    var viewerCount: Int { Int(viewer_count?.value ?? 0) }

    var liveURLString: String? {
        guard let rawValue = shopId?.trimmingCharacters(in: .whitespacesAndNewlines),
              !rawValue.isEmpty else {
            return nil
        }

        let lowercased = rawValue.lowercased()
        guard lowercased.contains("shopee.vn") || lowercased.contains("shp.ee") else {
            return nil
        }

        return rawValue
    }

    var affiliateRedirectURL: URL? {
        guard let liveURLString else { return nil }

        var components = URLComponents(string: "\(Config.apiBaseURL)/flash-deals/go")
        components?.queryItems = [
            URLQueryItem(name: "url", value: liveURLString),
        ]
        return components?.url
    }
}

// MARK: - Lazada

struct LazadaCampaign: Codable, Sendable {
    let name: String
    let count: Int?

    var displayName: String {
        switch name {
        case "Ban_Chay": return "Bán Chạy"
        case "Bonus_TMALL": return "TMALL"
        case "Tro_Gia": return "Trợ Giá"
        default: return name.replacingOccurrences(of: "_", with: " ")
        }
    }
}

struct LazadaProductsResponse: Codable, Sendable {
    let products: [LazadaProduct]
    let total: Int?
    let page: Int?
}

struct LazadaProduct: Codable, Identifiable, Sendable {
    let id: Int
    let itemId: String?
    let title: String?
    let imageUrl: String?
    let price: String?
    let discountPercent: String?
    let commission: String?
    let soldCount: String?
    let campaignId: String?
    let link: String?
    let affiliateLink: String?

    var goUrl: String {
        "\(Config.apiBaseURL)/lazada/go/\(itemId ?? "")"
    }
}
