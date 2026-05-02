import Foundation

enum Config: Sendable {
    static let brand = BrandConfig.current
    static let brandId = brand.brandId
    static let sourceApp = brand.sourceApp
    static let apiBaseURL = brand.apiBaseURL
    static let socketBaseURL = brand.socketBaseURL
    static let webBaseURL = brand.webBaseURL
    static let urlScheme = brand.urlScheme
    static let appGroupID = brand.appGroupID
    static let logoAssetName = brand.logoAssetName
    static let pointUnit = brand.pointUnit
    static let rewardActionTitle = brand.rewardActionTitle
    static let trackingSource = brand.trackingSource

    static let googleClientID = "255030238490-ecuef4lsuer4tjercta0j5sp59cjvvui.apps.googleusercontent.com"
    static let bundleID = brand.bundleID
    static let appName = brand.appName
    static let coinRate: Double = 10 // 10 VND = 1 reward point
    static let requestTimeout: TimeInterval = 30
    static let defaultPageSize = 20
    static let minWithdrawal = 10_000 // VND
    static let termsURL = brand.termsURL
    static let privacyPolicyURL = brand.privacyPolicyURL
    static let supportURL = brand.supportURL
    static let accountDeletionURL = brand.accountDeletionURL
    static let platform = "ios"
    static let ecosystemAppKey =
        Bundle.main.object(forInfoDictionaryKey: "TVEcosystemAppKey") as? String ?? ""
}
