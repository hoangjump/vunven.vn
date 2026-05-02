import Foundation
import SwiftUI

struct Announcement: Codable, Identifiable, Sendable {
    let id: Int
    let title: String
    let content: String
    let type: String?
    let icon: String?
    let isPinned: Bool?
    let isActive: Bool?
    let source: String?
    let publishedAt: String?
    let createdAt: String?
    let updatedAt: String?
    let likeCount: Int?
    let commentCount: Int?
    let isLiked: Bool?
}

struct AnnouncementListResponse: Codable, Sendable {
    let data: [Announcement]
    let total: Int?
    let page: Int?
    let totalPages: Int?
}

struct CommunityPostDeepLinkSheet: View {
    let postId: Int
    let fallbackImageURL: String?
    let onClose: () -> Void

    @State private var post: SocialPost?
    @State private var isLoading = true
    @State private var isUnavailable = false

    var body: some View {
        NavigationStack {
            Group {
                if isLoading {
                    loadingView(title: "Đang tải bài viết...")
                } else if isUnavailable {
                    unavailableView
                } else if let post {
                    ScrollView(showsIndicators: false) {
                        VStack(alignment: .leading, spacing: 16) {
                            postHeader(post)

                            if let content = post.content, !content.isEmpty {
                                LinkedText(content: content)
                            }

                            mediaGallery(for: post)

                            HStack(spacing: 18) {
                                metric("heart", "\(post.likesCount ?? 0)", "Yêu thích")
                                metric("bubble.left", "\(post.commentsCount ?? 0)", "Bình luận")
                                Spacer()
                            }
                        }
                        .padding(18)
                    }
                    .background(Color.tvBackground)
                }
            }
            .navigationTitle("Bài viết")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Đóng", action: onClose)
                }
            }
            .task { await loadPost() }
        }
        .presentationDetents([.medium, .large])
    }

    private func loadPost() async {
        isLoading = true
        defer { isLoading = false }

        do {
            let result: SocialPost = try await APIClient.shared.request(.socialPost(postId))
            guard result.isPublished != false else {
                isUnavailable = true
                return
            }
            post = result
            isUnavailable = false
        } catch {
            isUnavailable = true
        }
    }

    private var unavailableView: some View {
        VStack(spacing: 12) {
            Image(systemName: "doc.text.magnifyingglass")
                .font(.system(size: 42, weight: .semibold))
                .foregroundStyle(Color.tvGray400)
            Text("Nội dung không còn khả dụng")
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(Color.tvGray900)
            Text("Bài viết có thể đã bị ẩn, xóa hoặc bạn không còn quyền xem.")
                .font(.system(size: 14))
                .foregroundStyle(Color.tvGray500)
                .multilineTextAlignment(.center)
        }
        .padding(28)
    }

    private func postHeader(_ post: SocialPost) -> some View {
        HStack(alignment: .top, spacing: 12) {
            avatar(urlString: post.user?.avatar, fallback: post.user?.fullName ?? "T")

            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 5) {
                    Text(post.user?.fullName ?? Config.appName)
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(Color.tvGray900)

                    if post.user?.role == "bot" || post.user?.role == "super_admin" {
                        Image(systemName: "checkmark.seal.fill")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(Color.tvPrimary)
                    }
                }

                if let createdAt = post.createdAt {
                    Text(formatDate(createdAt))
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(Color.tvGray400)
                }
            }

            Spacer()
        }
    }

    private func mediaGallery(for post: SocialPost) -> some View {
        let urls = mediaURLs(for: post)

        return Group {
            if urls.isEmpty {
                EmptyView()
            } else if urls.count == 1, let url = URL(string: urls[0]) {
                remoteImage(url)
                    .frame(maxWidth: .infinity)
                    .clipShape(RoundedRectangle(cornerRadius: 16))
            } else {
                TabView {
                    ForEach(urls, id: \.self) { urlString in
                        if let url = URL(string: urlString) {
                            remoteImage(url)
                                .clipShape(RoundedRectangle(cornerRadius: 16))
                                .padding(.horizontal, 2)
                        }
                    }
                }
                .frame(height: 260)
                .tabViewStyle(.page)
                .indexViewStyle(.page(backgroundDisplayMode: .always))
            }
        }
    }

    private func mediaURLs(for post: SocialPost) -> [String] {
        let media = (post.media ?? [])
            .sorted { ($0.sortOrder ?? 0) < ($1.sortOrder ?? 0) }
            .map(\.url)

        if !media.isEmpty {
            return media
        }

        if let imageUrl = post.imageUrl, !imageUrl.isEmpty {
            return [imageUrl]
        }

        if let fallbackImageURL, !fallbackImageURL.isEmpty {
            return [fallbackImageURL]
        }

        return []
    }

    private func remoteImage(_ url: URL) -> some View {
        AsyncImage(url: url) { phase in
            switch phase {
            case .success(let image):
                image
                    .resizable()
                    .scaledToFit()
                    .frame(maxWidth: .infinity)
            case .failure:
                imagePlaceholder
            case .empty:
                imagePlaceholder.overlay { ProgressView().tint(Color.tvPrimary) }
            @unknown default:
                imagePlaceholder
            }
        }
    }

    private var imagePlaceholder: some View {
        RoundedRectangle(cornerRadius: 16)
            .fill(Color.tvGray100)
            .frame(height: 220)
            .overlay {
                Image(systemName: "photo")
                    .font(.system(size: 30, weight: .medium))
                    .foregroundStyle(Color.tvGray400)
            }
    }

    private func avatar(urlString: String?, fallback: String) -> some View {
        Group {
            if let urlString, let url = URL(string: urlString) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    avatarInitial(fallback)
                }
            } else {
                avatarInitial(fallback)
            }
        }
        .frame(width: 42, height: 42)
        .clipShape(Circle())
    }

    private func avatarInitial(_ text: String) -> some View {
        ZStack {
            Circle().fill(Color.tvPrimary.opacity(0.12))
            Text(String(text.prefix(1)).uppercased())
                .font(.system(size: 15, weight: .bold))
                .foregroundStyle(Color.tvPrimary)
        }
    }

    private func metric(_ icon: String, _ value: String, _ label: String) -> some View {
        HStack(spacing: 6) {
            Image(systemName: icon)
                .font(.system(size: 14, weight: .semibold))
            Text(value)
                .font(.system(size: 13, weight: .semibold))
            Text(label)
                .font(.system(size: 12))
        }
        .foregroundStyle(Color.tvGray500)
    }
}

struct AnnouncementDeepLinkSheet: View {
    let announcementId: Int?
    let onClose: () -> Void

    @State private var announcement: Announcement?
    @State private var announcements: [Announcement] = []
    @State private var isLoading = true
    @State private var isUnavailable = false

    var body: some View {
        NavigationStack {
            Group {
                if isLoading {
                    loadingView(title: "Đang tải thông báo...")
                } else if isUnavailable {
                    unavailableView
                } else if let announcement {
                    announcementDetail(announcement)
                } else {
                    announcementList
                }
            }
            .navigationTitle("Thông báo")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Đóng", action: onClose)
                }
            }
            .task { await loadAnnouncement() }
        }
        .presentationDetents([.medium, .large])
    }

    private func loadAnnouncement() async {
        isLoading = true
        defer { isLoading = false }

        do {
            if let announcementId {
                let result: Announcement = try await APIClient.shared.request(.announcement(announcementId))
                guard result.isActive != false else {
                    isUnavailable = true
                    return
                }
                announcement = result
                isUnavailable = false
            } else {
                let response: AnnouncementListResponse = try await APIClient.shared.request(.announcements())
                announcements = response.data
                isUnavailable = announcements.isEmpty
            }
        } catch {
            isUnavailable = true
        }
    }

    private var announcementList: some View {
        ScrollView(showsIndicators: false) {
            LazyVStack(spacing: 12) {
                ForEach(announcements) { item in
                    Button {
                        announcement = item
                    } label: {
                        announcementCard(item)
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(16)
        }
        .background(Color.tvBackground)
    }

    private func announcementDetail(_ item: Announcement) -> some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 16) {
                HStack(alignment: .top, spacing: 12) {
                    Text(item.icon ?? "📢")
                        .font(.system(size: 32))
                        .frame(width: 50, height: 50)
                        .background(Color.tvPrimaryLight)
                        .clipShape(RoundedRectangle(cornerRadius: 16))

                    VStack(alignment: .leading, spacing: 6) {
                        Text(item.title)
                            .font(.system(size: 19, weight: .bold))
                            .foregroundStyle(Color.tvGray900)
                        if let publishedAt = item.publishedAt ?? item.createdAt {
                            Text(formatDate(publishedAt))
                                .font(.system(size: 12, weight: .medium))
                                .foregroundStyle(Color.tvGray400)
                        }
                    }
                }

                HTMLContentText(html: item.content)
            }
            .padding(18)
        }
        .background(Color.tvBackground)
    }

    private func announcementCard(_ item: Announcement) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Text(item.icon ?? "📢")
                .font(.system(size: 24))
                .frame(width: 42, height: 42)
                .background(Color.tvPrimaryLight)
                .clipShape(RoundedRectangle(cornerRadius: 14))

            VStack(alignment: .leading, spacing: 4) {
                Text(item.title)
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)
                    .lineLimit(2)

                Text(item.content.htmlToPlainText())
                    .font(.system(size: 13))
                    .foregroundStyle(Color.tvGray500)
                    .lineLimit(2)
            }

            Spacer()
        }
        .padding(14)
        .tvCard()
    }

    private var unavailableView: some View {
        VStack(spacing: 12) {
            Image(systemName: "bell.slash")
                .font(.system(size: 42, weight: .semibold))
                .foregroundStyle(Color.tvGray400)
            Text("Nội dung không còn khả dụng")
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(Color.tvGray900)
            Text("Thông báo có thể đã bị ẩn hoặc xóa.")
                .font(.system(size: 14))
                .foregroundStyle(Color.tvGray500)
                .multilineTextAlignment(.center)
        }
        .padding(28)
    }
}

private func loadingView(title: String) -> some View {
    VStack(spacing: 12) {
        ProgressView()
            .tint(Color.tvPrimary)
        Text(title)
            .font(.system(size: 15, weight: .medium))
            .foregroundStyle(Color.tvGray500)
    }
    .padding(28)
}

private func formatDate(_ isoDate: String) -> String {
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]

    let fallbackFormatter = ISO8601DateFormatter()
    fallbackFormatter.formatOptions = [.withInternetDateTime]

    guard let date = formatter.date(from: isoDate) ?? fallbackFormatter.date(from: isoDate) else {
        return isoDate
    }

    let output = DateFormatter()
    output.locale = Locale(identifier: "vi_VN")
    output.dateFormat = "HH:mm dd/MM/yyyy"
    return output.string(from: date)
}
