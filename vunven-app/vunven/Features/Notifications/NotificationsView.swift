import SwiftUI

@Observable
final class NotificationsViewModel {
    var notifications: [UserNotification] = []
    var unreadCount = 0
    var isLoading = true
    var page = 1
    var hasMore = true

    private let service = NotificationService()

    func load() async {
        isLoading = true
        page = 1
        do {
            notifications = try await service.getNotifications(page: 1)
            unreadCount = try await service.getUnreadCount()
            hasMore = notifications.count >= 20
        } catch {}
        isLoading = false
    }

    func loadMore() async {
        guard hasMore, !isLoading else { return }
        page += 1
        do {
            let more = try await service.getNotifications(page: page)
            notifications.append(contentsOf: more)
            hasMore = more.count >= 20
        } catch { page -= 1 }
    }

    func markRead(_ id: Int) async {
        try? await service.markRead(id)
        if let index = notifications.firstIndex(where: { $0.notificationId == id }) {
            // Create updated notification
            let n = notifications[index]
            let updated = UserNotification(
                notificationId: n.notificationId,
                userId: n.userId,
                title: n.title,
                message: n.message,
                type: n.type,
                isRead: true,
                linkUrl: n.linkUrl,
                metadata: n.metadata,
                createdAt: n.createdAt
            )
            notifications[index] = updated
            unreadCount = max(0, unreadCount - 1)
        }
    }

    func markAllRead() async {
        try? await service.markAllRead()
        notifications = notifications.map {
            UserNotification(
                notificationId: $0.notificationId,
                userId: $0.userId,
                title: $0.title,
                message: $0.message,
                type: $0.type,
                isRead: true,
                linkUrl: $0.linkUrl,
                metadata: $0.metadata,
                createdAt: $0.createdAt
            )
        }
        unreadCount = 0
    }

    func iconName(for notification: UserNotification) -> String {
        if notification.isMissionNotification {
            return notification.title.lowercased().contains("chưa")
                ? "xmark.seal.fill"
                : "checkmark.seal.fill"
        }

        switch notification.type {
        case .cashback: return "dollarsign.circle.fill"
        case .withdrawal: return "arrow.down.circle.fill"
        case .system: return "bell.circle.fill"
        case .promotion: return "gift.circle.fill"
        }
    }

    func iconColor(for notification: UserNotification) -> Color {
        if notification.isMissionNotification {
            return notification.title.lowercased().contains("chưa") ? .tvWarning : .tvSuccess
        }

        switch notification.type {
        case .cashback: return .tvSuccess
        case .withdrawal: return .tvInfo
        case .system: return .tvGray500
        case .promotion: return .tvPrimary
        }
    }

}

struct NotificationsView: View {
    @Environment(DeepLinkRouter.self) private var deepLinkRouter
    @State private var vm = NotificationsViewModel()

    var body: some View {
        List {
            ForEach(vm.notifications) { notification in
                NotificationRow(notification: notification, vm: vm)
                    .listRowSeparator(.hidden)
                    .listRowBackground(notification.isRead ? Color.clear : Color.tvPrimaryLight.opacity(0.3))
                    .contentShape(Rectangle())
                    .onTapGesture {
                        Task { await vm.markRead(notification.notificationId) }
                        open(notification)
                    }
                    .onAppear {
                        if notification.id == vm.notifications.last?.id {
                            Task { await vm.loadMore() }
                        }
                    }
                    .swipeActions(edge: .trailing) {
                        if !notification.isRead {
                            Button {
                                Task { await vm.markRead(notification.notificationId) }
                            } label: {
                                Label("Đã đọc", systemImage: "envelope.open")
                            }
                            .tint(Color.tvInfo)
                        }
                    }
            }
        }
        .listStyle(.plain)
        .background(Color.tvBackground)
        .navigationTitle("Thông báo")
        .toolbar {
            if vm.unreadCount > 0 {
                Button("Đọc tất cả") {
                    Task { await vm.markAllRead() }
                }
                .foregroundStyle(Color.tvPrimary)
            }
        }
        .refreshable { await vm.load() }
        .task { await vm.load() }
        .overlay {
            if vm.isLoading { ProgressView() }
            if vm.notifications.isEmpty && !vm.isLoading {
                EmptyStateView(
                    icon: "bell.slash",
                    title: "Chưa có thông báo",
                    message: "Thông báo sẽ xuất hiện khi có cập nhật mới"
                )
            }
        }
    }

    private func open(_ notification: UserNotification) {
        if let deepLink = notification.metadata?.deepLink,
           let url = URL(string: deepLink),
           let parsed = DeepLink.from(url: url) {
            if case .communityPost(let postId) = parsed {
                deepLinkRouter.openCommunityPost(
                    postId: postId,
                    fallbackImageURL: notification.metadata?.imageUrl
                )
            } else {
                deepLinkRouter.handle(parsed)
            }
            return
        }

        if notification.metadata?.type == "community_post",
           let postIdString = notification.metadata?.postId,
           let postId = Int(postIdString) {
            deepLinkRouter.openCommunityPost(
                postId: postId,
                fallbackImageURL: notification.metadata?.imageUrl
            )
            return
        }

        if notification.metadata?.type == "announcement",
           let announcementIdString = notification.metadata?.announcementId {
            deepLinkRouter.openAnnouncement(announcementId: Int(announcementIdString))
            return
        }

        guard let link = notification.linkUrl?.lowercased() else { return }

        if link.contains("/missions") || link == "missions" {
            deepLinkRouter.selectedTab = 1
        } else if let url = URL(string: link), let parsed = DeepLink.from(url: url) {
            deepLinkRouter.handle(parsed)
        }
    }
}

struct NotificationRow: View {
    let notification: UserNotification
    let vm: NotificationsViewModel

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: vm.iconName(for: notification))
                .font(.title2)
                .foregroundStyle(vm.iconColor(for: notification))

            VStack(alignment: .leading, spacing: 4) {
                Text(notification.title)
                    .font(.subheadline)
                    .fontWeight(notification.isRead ? .regular : .semibold)

                Text(notification.message)
                    .font(.caption)
                    .foregroundStyle(Color.tvGray500)
                    .lineLimit(2)

                if let date = notification.createdAt {
                    Text(date)
                        .font(.caption2)
                        .foregroundStyle(Color.tvGray400)
                }
            }

            Spacer()

            if !notification.isRead {
                Circle()
                    .fill(Color.tvPrimary)
                    .frame(width: 8, height: 8)
            }
        }
        .padding(.vertical, 4)
    }
}

private extension UserNotification {
    var isMissionNotification: Bool {
        let content = "\(title) \(message) \(linkUrl ?? "")".lowercased()
        return content.contains("nhiệm vụ") || content.contains("/missions")
    }
}

#Preview {
    NavigationStack {
        NotificationsView()
    }
}
