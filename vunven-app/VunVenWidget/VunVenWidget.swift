import WidgetKit
import SwiftUI

private enum WidgetBrand {
    static let appName = "Vun Vén"
    static let brandId = "vunven"
    static let sourceApp = "vunven-ios-widget"
    static let apiBaseURL = "https://api.vunven.vn/api/v1"
    static let bundleID = "byvanhoang.com.vunven"
    static let pointUnit = "hạt gạo"
    static let primary = Color(red: 185/255, green: 104/255, blue: 58/255)
}

// MARK: - Timeline Provider

struct BalanceEntry: TimelineEntry {
    let date: Date
    let coinBalance: Int
    let vndBalance: Double
    let rankName: String
    let isPlaceholder: Bool

    static let placeholder = BalanceEntry(
        date: .now,
        coinBalance: 0,
        vndBalance: 0,
        rankName: "---",
        isPlaceholder: true
    )
}

struct BalanceProvider: TimelineProvider {
    func placeholder(in context: Context) -> BalanceEntry {
        .placeholder
    }

    func getSnapshot(in context: Context, completion: @escaping (BalanceEntry) -> Void) {
        if context.isPreview {
            completion(BalanceEntry(
                date: .now,
                coinBalance: 15_000,
                vndBalance: 150_000,
                rankName: "Chuyên gia",
                isPlaceholder: false
            ))
        } else {
            fetchBalance { entry in
                completion(entry)
            }
        }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<BalanceEntry>) -> Void) {
        fetchBalance { entry in
            // Refresh every 30 minutes
            let nextUpdate = Calendar.current.date(byAdding: .minute, value: 30, to: .now)!
            let timeline = Timeline(entries: [entry], policy: .after(nextUpdate))
            completion(timeline)
        }
    }

    private func fetchBalance(completion: @escaping (BalanceEntry) -> Void) {
        // Read token from shared Keychain (App Group)
        guard let token = readTokenFromKeychain() else {
            completion(.placeholder)
            return
        }

        var request = URLRequest(url: URL(string: "\(WidgetBrand.apiBaseURL)/users/me")!)
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        request.setValue("ios", forHTTPHeaderField: "X-Platform")
        request.setValue(WidgetBrand.brandId, forHTTPHeaderField: "X-App-Brand")
        request.setValue(WidgetBrand.sourceApp, forHTTPHeaderField: "X-Source-App")

        URLSession.shared.dataTask(with: request) { data, _, error in
            guard let data, error == nil else {
                completion(.placeholder)
                return
            }

            do {
                let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
                let userData = json?["data"] as? [String: Any]

                let coinBalance = userData?["coinBalance"] as? Int ?? 0
                let balance = userData?["balance"] as? Double ?? 0
                let rankCode = userData?["rankCode"] as? String ?? "trainee"

                let rankName: String = {
                    switch rankCode {
                    case "trainee": return "Thực tập"
                    case "expert": return "Chuyên gia"
                    case "elite": return "Ưu tú"
                    case "champion": return "Vô địch"
                    case "master": return "Bậc thầy"
                    default: return "Thực tập"
                    }
                }()

                completion(BalanceEntry(
                    date: .now,
                    coinBalance: coinBalance,
                    vndBalance: balance,
                    rankName: rankName,
                    isPlaceholder: false
                ))
            } catch {
                completion(.placeholder)
            }
        }.resume()
    }

    private func readTokenFromKeychain() -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: WidgetBrand.bundleID,
            kSecAttrAccount as String: "accessToken",
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        guard status == errSecSuccess, let data = result as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
}

// MARK: - Small Widget View

struct SmallBalanceView: View {
    let entry: BalanceEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Image(systemName: "dollarsign.arrow.circlepath")
                    .font(.caption)
                    .foregroundStyle(WidgetBrand.primary)
                Text(WidgetBrand.appName)
                    .font(.caption2)
                    .fontWeight(.bold)
                    .foregroundStyle(WidgetBrand.primary)
            }

            Spacer()

            if entry.isPlaceholder {
                Text("Đăng nhập để xem")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            } else {
                VStack(alignment: .leading, spacing: 2) {
                    Text(formatXu(entry.coinBalance))
                        .font(.title2)
                        .fontWeight(.bold)
                        .minimumScaleFactor(0.6)
                    Text(WidgetBrand.pointUnit)
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .padding(14)
    }

    private func formatXu(_ value: Int) -> String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = "."
        return formatter.string(from: NSNumber(value: value)) ?? "\(value)"
    }
}

// MARK: - Medium Widget View

struct MediumBalanceView: View {
    let entry: BalanceEntry

    var body: some View {
        HStack(spacing: 16) {
            // Left: points balance
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Image(systemName: "dollarsign.arrow.circlepath")
                        .foregroundStyle(WidgetBrand.primary)
                    Text(WidgetBrand.appName)
                        .font(.caption)
                        .fontWeight(.bold)
                        .foregroundStyle(WidgetBrand.primary)
                }

                Spacer()

                if entry.isPlaceholder {
                    Text("Đăng nhập")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                } else {
                    Text(formatXu(entry.coinBalance))
                        .font(.title)
                        .fontWeight(.bold)
                        .minimumScaleFactor(0.5)
                    Text(WidgetBrand.pointUnit)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }

            if !entry.isPlaceholder {
                Divider()

                // Right: VND + Rank
                VStack(alignment: .leading, spacing: 8) {
                    Spacer()
                    Label {
                        Text(formatVND(entry.vndBalance))
                            .font(.subheadline)
                            .fontWeight(.semibold)
                    } icon: {
                        Image(systemName: "banknote")
                            .font(.caption)
                            .foregroundStyle(.green)
                    }

                    Label {
                        Text(entry.rankName)
                            .font(.subheadline)
                            .fontWeight(.medium)
                    } icon: {
                        Image(systemName: "star.fill")
                            .font(.caption)
                            .foregroundStyle(.yellow)
                    }
                }
            }

            Spacer()
        }
        .padding(14)
    }

    private func formatXu(_ value: Int) -> String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = "."
        return formatter.string(from: NSNumber(value: value)) ?? "\(value)"
    }

    private func formatVND(_ value: Double) -> String {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = "."
        formatter.maximumFractionDigits = 0
        return (formatter.string(from: NSNumber(value: value)) ?? "\(Int(value))") + "d"
    }
}

// MARK: - Widget Configuration

struct VunVenBalanceWidget: Widget {
    let kind = "VunVenBalanceWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: BalanceProvider()) { entry in
            if #available(iOS 17.0, *) {
                Group {
                    switch entry.date { // Use WidgetFamily from context
                    default:
                        SmallBalanceView(entry: entry)
                    }
                }
                .containerBackground(.fill.tertiary, for: .widget)
            }
        }
        .configurationDisplayName("Số dư Vun Vén")
        .description("Xem số dư hạt gạo và VND nhanh")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// MARK: - Widget Bundle

@main
struct VunVenWidgetBundle: WidgetBundle {
    var body: some Widget {
        VunVenBalanceWidget()
    }
}

// MARK: - Preview

#Preview("Small", as: .systemSmall) {
    VunVenBalanceWidget()
} timeline: {
    BalanceEntry(date: .now, coinBalance: 15_420, vndBalance: 154_200, rankName: "Chuyên gia", isPlaceholder: false)
}

#Preview("Medium", as: .systemMedium) {
    VunVenBalanceWidget()
} timeline: {
    BalanceEntry(date: .now, coinBalance: 15_420, vndBalance: 154_200, rankName: "Chuyên gia", isPlaceholder: false)
}
