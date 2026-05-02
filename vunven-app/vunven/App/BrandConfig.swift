import Foundation

struct BrandConfig: Sendable {
    let brandId: String
    let sourceApp: String
    let appName: String
    let bundleID: String
    let apiBaseURL: String
    let socketBaseURL: String
    let webBaseURL: String
    let urlScheme: String
    let appGroupID: String
    let logoAssetName: String
    let pointUnit: String
    let rewardActionTitle: String
    let trackingSource: String
    let primaryHex: String
    let supportURL: URL
    let termsURL: URL
    let privacyPolicyURL: URL
    let accountDeletionURL: URL

    static let current = BrandConfig(
        brandId: "vunven",
        sourceApp: "vunven-ios",
        appName: "Vun Vén",
        bundleID: "byvanhoang.com.vunven",
        apiBaseURL: "https://api.vunven.vn/api/v1",
        socketBaseURL: "https://api.vunven.vn",
        webBaseURL: "https://vunven.vn",
        urlScheme: "vunven",
        appGroupID: "group.com.vunven.shared",
        logoAssetName: "LogoVunVen",
        pointUnit: "hạt gạo",
        rewardActionTitle: "Đổi thưởng",
        trackingSource: "VunVen",
        primaryHex: "#B9683A",
        supportURL: URL(string: "https://vunven.vn/support")!,
        termsURL: URL(string: "https://vunven.vn/terms")!,
        privacyPolicyURL: URL(string: "https://vunven.vn/privacy")!,
        accountDeletionURL: URL(string: "https://vunven.vn/account-deletion")!
    )
}
