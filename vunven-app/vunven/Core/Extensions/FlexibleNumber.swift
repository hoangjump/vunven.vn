import Foundation

/// Decodes a value that can be either a JSON number or a string number
/// Backend sometimes returns "0.00" (string) instead of 0.00 (number) for decimal columns
struct FlexibleDouble: Codable, Sendable {
    let value: Double

    init(_ value: Double) {
        self.value = value
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if let doubleVal = try? container.decode(Double.self) {
            value = doubleVal
        } else if let stringVal = try? container.decode(String.self), let parsed = Double(stringVal) {
            value = parsed
        } else {
            value = 0
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(value)
    }
}
