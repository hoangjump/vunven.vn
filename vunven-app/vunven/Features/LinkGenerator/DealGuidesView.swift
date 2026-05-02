import SwiftUI

@Observable
@MainActor
final class DealGuidesViewModel {
    var announcements: [Announcement] = []
    var isLoading = false
    var errorMessage: String?

    func load() async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }

        do {
            let response: AnnouncementListResponse = try await APIClient.shared.request(
                .announcements(limit: 30, page: 1)
            )
            announcements = response.data
        } catch {
            announcements = []
            errorMessage = "Chưa tải được hướng dẫn. Kéo xuống để thử lại."
        }
    }
}

struct DealGuidesView: View {
    @State private var vm = DealGuidesViewModel()
    @State private var selectedAnnouncement: Announcement?

    var body: some View {
        ScrollView(showsIndicators: false) {
            LazyVStack(spacing: 12) {
                headerCard

                if let errorMessage = vm.errorMessage, !vm.isLoading {
                    errorCard(errorMessage)
                }

                ForEach(vm.announcements) { announcement in
                    Button {
                        selectedAnnouncement = announcement
                    } label: {
                        announcementRow(announcement)
                    }
                    .buttonStyle(.plain)
                }

                if vm.isLoading {
                    ProgressView()
                        .tint(Color.tvPrimary)
                        .padding(.vertical, 28)
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 10)
            .padding(.bottom, 100)
        }
        .background(Color.tvBackground)
        .refreshable { await vm.load() }
        .task {
            if vm.announcements.isEmpty {
                await vm.load()
            }
        }
        .overlay {
            if vm.announcements.isEmpty && !vm.isLoading && vm.errorMessage == nil {
                EmptyStateView(
                    icon: "megaphone",
                    title: "Chưa có hướng dẫn",
                    message: "Các thông báo và hướng dẫn mới sẽ xuất hiện tại đây"
                )
            }
        }
        .sheet(item: $selectedAnnouncement) { announcement in
            AnnouncementDeepLinkSheet(announcementId: announcement.id) {
                selectedAnnouncement = nil
            }
        }
    }

    private var headerCard: some View {
        HStack(alignment: .top, spacing: 12) {
            ZStack {
                RoundedRectangle(cornerRadius: 18)
                    .fill(Color.tvPrimaryLight)
                Image(systemName: "sparkles")
                    .font(.system(size: 20, weight: .semibold))
                    .foregroundStyle(Color.tvPrimary)
            }
            .frame(width: 52, height: 52)

            VStack(alignment: .leading, spacing: 5) {
                Text("Hướng dẫn & thông báo")
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(Color.tvGray900)

                Text("Cập nhật cách săn deal, mã ưu đãi và thông báo mới từ \(Config.appName).")
                    .font(.system(size: 13))
                    .foregroundStyle(Color.tvGray500)
                    .fixedSize(horizontal: false, vertical: true)
            }

            Spacer(minLength: 0)
        }
        .padding(16)
        .tvCard()
    }

    private func announcementRow(_ announcement: Announcement) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top, spacing: 12) {
                Text(announcement.icon ?? iconForType(announcement.type))
                    .font(.system(size: 24))
                    .frame(width: 44, height: 44)
                    .background(colorForType(announcement.type).opacity(0.12))
                    .clipShape(RoundedRectangle(cornerRadius: 15))

                VStack(alignment: .leading, spacing: 5) {
                    HStack(spacing: 6) {
                        Text(announcement.title)
                            .font(.system(size: 15, weight: .semibold))
                            .foregroundStyle(Color.tvGray900)
                            .lineLimit(2)

                        if announcement.isPinned == true {
                            Image(systemName: "pin.fill")
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundStyle(Color.tvPrimary)
                        }
                    }

                    Text(announcement.content.htmlToPlainText())
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvGray500)
                        .lineLimit(3)
                        .fixedSize(horizontal: false, vertical: true)

                    if let date = announcement.publishedAt ?? announcement.createdAt {
                        Text(formatAnnouncementDate(date))
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(Color.tvGray400)
                    }
                }

                Spacer(minLength: 0)

                Image(systemName: "chevron.right")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(Color.tvGray400)
                    .padding(.top, 4)
            }
        }
        .padding(14)
        .tvCard()
    }

    private func errorCard(_ message: String) -> some View {
        HStack(spacing: 10) {
            Image(systemName: "exclamationmark.triangle.fill")
                .foregroundStyle(Color.tvWarning)
            Text(message)
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(Color.tvGray500)
            Spacer()
        }
        .padding(14)
        .background(Color.tvWarning.opacity(0.08))
        .clipShape(RoundedRectangle(cornerRadius: 16))
    }

    private func iconForType(_ type: String?) -> String {
        switch type {
        case "promo": return "🎁"
        case "warning": return "⚠️"
        case "maintenance": return "🛠️"
        case "update": return "✨"
        default: return "📢"
        }
    }

    private func colorForType(_ type: String?) -> Color {
        switch type {
        case "promo": return Color.tvPrimary
        case "warning": return Color.tvWarning
        case "maintenance": return Color.tvInfo
        case "update": return Color.tvSuccess
        default: return Color.tvGray500
        }
    }

    private func formatAnnouncementDate(_ isoDate: String) -> String {
        let precise = ISO8601DateFormatter()
        precise.formatOptions = [.withInternetDateTime, .withFractionalSeconds]

        let fallback = ISO8601DateFormatter()
        fallback.formatOptions = [.withInternetDateTime]

        guard let date = precise.date(from: isoDate) ?? fallback.date(from: isoDate) else {
            return isoDate
        }

        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "vi_VN")
        formatter.dateFormat = "HH:mm dd/MM/yyyy"
        return formatter.string(from: date)
    }
}

#Preview {
    DealGuidesView()
}
