import Foundation

struct BankAccount: Codable, Identifiable, Sendable {
    let bankAccountId: Int
    let userId: Int?
    let bankCode: String
    let bankName: String
    let bankShortName: String?
    let bankLogo: String?
    let accountNumber: String
    let accountHolderName: String
    let isDefault: Bool?
    let isVerified: Bool?

    var id: Int { bankAccountId }

    var displayName: String { bankShortName ?? bankName }

    var logoURL: URL? {
        if let bankLogo, let url = URL(string: bankLogo) { return url }
        return URL(string: "https://cdn.vietqr.io/img/\(bankCode).png")
    }
}
