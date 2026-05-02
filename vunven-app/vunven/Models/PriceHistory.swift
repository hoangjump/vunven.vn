import Foundation

struct PriceHistoryResponse: Codable, Sendable {
    let success: Bool?
    let product: PriceProduct?
    let history: PriceHistoryData?
    let cached: Bool?
}

struct PriceProduct: Codable, Sendable {
    let name: String?
    private let _price: FlexibleDouble?
    private let _price_before_discount: FlexibleDouble?
    let rating_avg: String?
    private let _historical_sold: FlexibleDouble?
    let shop_location: String?
    let image: String?

    var price: Int { Int(_price?.value ?? 0) }
    var price_before_discount: Int { Int(_price_before_discount?.value ?? 0) }
    var historical_sold: Int { Int(_historical_sold?.value ?? 0) }

    enum CodingKeys: String, CodingKey {
        case name
        case _price = "price"
        case _price_before_discount = "price_before_discount"
        case rating_avg
        case _historical_sold = "historical_sold"
        case shop_location, image
    }
}

struct PriceHistoryData: Codable, Sendable {
    let prices: [FlexibleDouble]?
    let ts: [FlexibleDouble]?
    private let _price: FlexibleDouble?

    var price: Int { Int(_price?.value ?? 0) }
    var priceValues: [Int] { prices?.map { Int($0.value) } ?? [] }
    var tsValues: [Int] { ts?.map { Int($0.value) } ?? [] }

    enum CodingKeys: String, CodingKey {
        case prices, ts
        case _price = "price"
    }
}
