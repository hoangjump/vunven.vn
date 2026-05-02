import SwiftUI
import SocketIO
import UIKit

@Observable
final class SocialFeedViewModel {
    var posts: [SocialPost] = []
    var tags: [PostTag] = []
    var selectedTag: String? = nil
    var searchQuery = ""
    var isLoading = false

    var filteredPosts: [SocialPost] {
        guard !searchQuery.isEmpty else { return posts }
        let q = searchQuery.lowercased()
        return posts.filter {
            ($0.content ?? "").lowercased().contains(q) ||
            ($0.user?.fullName ?? "").lowercased().contains(q) ||
            ($0.tags ?? []).contains(where: { $0.lowercased().contains(q) })
        }
    }
    var isLoadingMore = false
    var hasMore = true
    private var socket: SocketIOClient?

    func load() async {
        isLoading = true
        // Load tags once
        if tags.isEmpty {
            tags = (try? await APIClient.shared.request(.feedTags) as [PostTag]) ?? []
        }
        posts = (try? await APIClient.shared.request(.socialFeed(tag: selectedTag)) as [SocialPost]) ?? []
        hasMore = posts.count >= 20
        isLoading = false
    }

    func selectTag(_ tag: String?) async {
        selectedTag = (selectedTag == tag) ? nil : tag
        await load()
    }

    func connectSocket() {
        socket = VunVenSocketManager.shared.connectFeed()

        socket?.on("newPost") { [weak self] data, _ in
            Task { @MainActor in
                await self?.load()
            }
        }

        socket?.on("postLiked") { [weak self] data, _ in
            Task { @MainActor in
                guard let dict = data.first as? [String: Any],
                      let postId = dict["postId"] as? Int,
                      let likesCount = dict["likesCount"] as? Int,
                      let index = self?.posts.firstIndex(where: { $0.id == postId }) else { return }
                let old = self!.posts[index]
                self?.posts[index] = SocialPost(
                    id: old.id, userId: old.userId, content: old.content,
                    imageUrl: old.imageUrl, videoUrl: old.videoUrl, postType: old.postType,
                    sharePageUrl: old.sharePageUrl, sharePayloadUrl: old.sharePayloadUrl, shareGeneratedAt: old.shareGeneratedAt,
                    isPinned: old.isPinned, isPublished: old.isPublished,
                    createdAt: old.createdAt, updatedAt: old.updatedAt, user: old.user,
                    likesCount: likesCount, commentsCount: old.commentsCount,
                    isLiked: old.isLiked, poll: old.poll, tags: old.tags
                )
            }
        }
    }

    func disconnectSocket() {
        VunVenSocketManager.shared.disconnectFeed()
        socket = nil
    }

    func loadMore() async {
        guard hasMore, !isLoadingMore, let lastId = posts.last?.id else { return }
        isLoadingMore = true
        let more = (try? await APIClient.shared.request(.socialFeed(cursor: lastId, tag: selectedTag)) as [SocialPost]) ?? []
        posts.append(contentsOf: more)
        hasMore = more.count >= 20
        isLoadingMore = false
    }

    func toggleLike(_ postId: Int) async {
        guard let index = posts.firstIndex(where: { $0.id == postId }) else { return }
        do {
            let result: LikeResult = try await APIClient.shared.request(.likePost(postId))
            // Update local state
            let post = posts[index]
            posts[index] = SocialPost(
                id: post.id, userId: post.userId, content: post.content,
                imageUrl: post.imageUrl, videoUrl: post.videoUrl, postType: post.postType,
                sharePageUrl: post.sharePageUrl, sharePayloadUrl: post.sharePayloadUrl, shareGeneratedAt: post.shareGeneratedAt,
                isPinned: post.isPinned, isPublished: post.isPublished,
                createdAt: post.createdAt, updatedAt: post.updatedAt, user: post.user,
                likesCount: result.likesCount, commentsCount: post.commentsCount,
                isLiked: result.liked, poll: post.poll, tags: post.tags
            )
            HapticManager.impact(.light)
        } catch {}
    }

    func removeBlockedUserContent(userId: Int) {
        posts.removeAll { $0.userId == userId || $0.user?.userId == userId }
    }
}

struct SocialFeedView: View {
    @Environment(AuthManager.self) private var authManager
    @State private var vm = SocialFeedViewModel()
    @State private var selectedPost: SocialPost?

    var body: some View {
        ScrollView(showsIndicators: false) {
            LazyVStack(spacing: 12) {
                // Tag filter pills
                if !vm.tags.isEmpty {
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            // All pill
                            tagPill(name: "Tất cả", slug: nil, color: "#FF751F")

                            ForEach(vm.tags, id: \.slug) { tag in
                                tagPill(name: tag.name, slug: tag.slug, color: tag.color)
                            }
                        }
                        .padding(.horizontal, 16)
                    }
                }
                ForEach(vm.filteredPosts) { post in
                    PostCard(post: post, onLike: {
                        Task { await vm.toggleLike(post.id) }
                    }, onComment: {
                        selectedPost = post
                    }, onBlockedUser: { userId in
                        vm.removeBlockedUserContent(userId: userId)
                    })
                    .onAppear {
                        if post.id == vm.filteredPosts.last?.id {
                            Task { await vm.loadMore() }
                        }
                    }
                }

                if vm.isLoadingMore {
                    ProgressView().padding()
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 8)
            .padding(.bottom, 100)
        }
        .background(Color.tvBackground)
        .refreshable { await vm.load() }
        .task {
            await vm.load()
            vm.connectSocket()
        }
        .onDisappear { vm.disconnectSocket() }
        .overlay {
            if vm.isLoading && vm.posts.isEmpty { ProgressView() }
            if vm.filteredPosts.isEmpty && !vm.isLoading {
                VStack(spacing: 8) {
                    Image(systemName: "newspaper")
                        .font(.system(size: 40))
                        .foregroundStyle(Color.tvGray200)
                    Text("Chưa có bài viết")
                        .font(.system(size: 14))
                        .foregroundStyle(Color.tvGray400)
                }
            }
        }
        .sheet(item: $selectedPost) { post in
            CommentsSheet(
                postId: post.id,
                isAuthenticated: authManager.isAuthenticated,
                onBlockedUser: { userId in
                    vm.removeBlockedUserContent(userId: userId)
                    selectedPost = nil
                }
            )
        }
        .onReceive(NotificationCenter.default.publisher(for: .searchFeed)) { notification in
            if let query = notification.userInfo?["query"] as? String {
                vm.searchQuery = query
                Task { await vm.load() }
            }
        }
    }
}

// MARK: - Post Card

// MARK: - Tag Pill helper (used in SocialFeedView)
extension SocialFeedView {
    func tagPill(name: String, slug: String?, color: String) -> some View {
        let isSelected = vm.selectedTag == slug
        return Button {
            Task { await vm.selectTag(slug) }
            HapticManager.impact(.light)
        } label: {
            Text(name)
                .font(.system(size: 13, weight: isSelected ? .bold : .medium))
                .foregroundStyle(isSelected ? .white : Color(hex: color))
                .padding(.horizontal, 14)
                .padding(.vertical, 7)
                .background(isSelected ? Color(hex: color) : Color(hex: color).opacity(0.1))
                .clipShape(Capsule())
        }
    }
}

// MARK: - Color from hex
extension Color {
    init(hex: String) {
        let hex = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: hex).scanHexInt64(&int)
        let r, g, b: Double
        switch hex.count {
        case 6:
            (r, g, b) = (Double((int >> 16) & 0xFF) / 255, Double((int >> 8) & 0xFF) / 255, Double(int & 0xFF) / 255)
        default:
            (r, g, b) = (1, 1, 1)
        }
        self.init(red: r, green: g, blue: b)
    }
}

// MARK: - Post Card

struct PostCard: View {
    @Environment(AuthManager.self) private var authManager
    let post: SocialPost
    let onLike: () -> Void
    let onComment: () -> Void
    let onBlockedUser: (Int) -> Void
    @State private var shareStatusMessage: String?
    @State private var moderationTarget: ModerationTarget?

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            // Header: avatar + name + time
            HStack(spacing: 10) {
                if let avatarUrl = post.user?.avatar, let url = URL(string: avatarUrl) {
                    AsyncImage(url: url) { image in
                        image.resizable().scaledToFill()
                    } placeholder: {
                        userInitial
                    }
                    .frame(width: 36, height: 36)
                    .clipShape(Circle())
                } else {
                    userInitial
                }

                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 4) {
                        Text(post.user?.fullName ?? Config.appName)
                            .font(.system(size: 14, weight: .semibold))
                        if post.user?.role == "bot" || post.user?.role == "super_admin" {
                            Image(systemName: "checkmark.seal.fill")
                                .font(.system(size: 10))
                                .foregroundStyle(Color.tvPrimary)
                        }
                    }
                    if let date = post.createdAt {
                        Text(timeAgo(date))
                            .font(.system(size: 11))
                            .foregroundStyle(Color.tvGray400)
                    }
                }

                Spacer()

                if post.isPinned == true {
                    Image(systemName: "pin.fill")
                        .font(.system(size: 11))
                        .foregroundStyle(Color.tvPrimary)
                }

                if authManager.isAuthenticated {
                    moderationMenu
                }
            }

            // Tags
            if let postTags = post.tags, !postTags.isEmpty {
                HStack(spacing: 6) {
                    ForEach(postTags, id: \.self) { tag in
                        Text("#\(tag)")
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(Color.tvPrimary)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 3)
                            .background(Color.tvPrimaryLight)
                            .clipShape(Capsule())
                    }
                }
            }

            // Content with tappable links
            if let content = post.content, !content.isEmpty {
                LinkedText(content: content)
            }

            // Image
            if let imageUrl = post.imageUrl, let url = URL(string: imageUrl) {
                AsyncImage(url: url) { image in
                    image
                        .resizable()
                        .scaledToFit()
                        .frame(maxWidth: .infinity)
                        .clipShape(RoundedRectangle(cornerRadius: 10))
                } placeholder: {
                    RoundedRectangle(cornerRadius: 10)
                        .fill(Color.tvGray100)
                        .frame(height: 180)
                        .overlay { ProgressView().scaleEffect(0.7) }
                }
            }

            // Poll
            if let poll = post.poll, post.postType == "poll" {
                PollView(postId: post.id, poll: poll)
            }

            // Actions: like + comment
            HStack(spacing: 20) {
                Button(action: onLike) {
                    HStack(spacing: 4) {
                        Image(systemName: post.isLiked == true ? "heart.fill" : "heart")
                            .font(.system(size: 16))
                            .foregroundStyle(post.isLiked == true ? Color.tvDanger : Color.tvGray500)
                        Text("\(post.likesCount ?? 0)")
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray500)
                    }
                }

                Button(action: onComment) {
                    HStack(spacing: 4) {
                        Image(systemName: "bubble.left")
                            .font(.system(size: 15))
                            .foregroundStyle(Color.tvGray500)
                        Text("\(post.commentsCount ?? 0)")
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray500)
                    }
                }

                Spacer()

                Button(action: copyShareLink) {
                    Image(systemName: "square.and.arrow.up")
                        .font(.system(size: 14))
                        .foregroundStyle(post.sharePageUrl?.isEmpty == false ? Color.tvGray500 : Color.tvGray400)
                }
            }
            .padding(.top, 4)

            if let shareStatusMessage {
                Text(shareStatusMessage)
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Color.tvGray500)
                    .transition(.opacity)
            }
        }
        .padding(14)
        .tvCard()
        .sheet(item: $moderationTarget) { target in
            ModerationSheet(
                target: target,
                onBlockedUser: { userId in
                    onBlockedUser(userId)
                    showShareStatus("Đã chặn người dùng")
                },
                onCompleted: {
                    showShareStatus("Đã gửi báo cáo")
                }
            )
        }
    }

    private var moderationMenu: some View {
        Menu {
            Button {
                moderationTarget = ModerationTarget(
                    type: .post,
                    targetId: post.id,
                    userId: post.userId ?? post.user?.userId,
                    userName: post.user?.fullName,
                    canBlockUser: canBlockAuthor
                )
            } label: {
                Label("Báo cáo bài viết", systemImage: "exclamationmark.bubble")
            }

            if canBlockAuthor, let userId = post.userId ?? post.user?.userId {
                Button(role: .destructive) {
                    moderationTarget = ModerationTarget(
                        type: .post,
                        targetId: post.id,
                        userId: userId,
                        userName: post.user?.fullName,
                        canBlockUser: true
                    )
                } label: {
                    Label("Chặn người dùng", systemImage: "person.crop.circle.badge.xmark")
                }
            }
        } label: {
            Image(systemName: "ellipsis")
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(Color.tvGray500)
                .frame(width: 28, height: 28)
        }
    }

    private var canBlockAuthor: Bool {
        guard let authorId = post.userId ?? post.user?.userId else { return false }
        return authorId != authManager.user?.userId
    }

    private var userInitial: some View {
        ZStack {
            Circle().fill(Color.tvPrimary.opacity(0.1))
            Text(String(post.user?.fullName.prefix(1) ?? "T").uppercased())
                .font(.system(size: 14, weight: .bold))
                .foregroundStyle(Color.tvPrimary)
        }
        .frame(width: 36, height: 36)
    }

    private func timeAgo(_ isoDate: String) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let date = formatter.date(from: isoDate) else { return "" }
        let diff = Date().timeIntervalSince(date)
        if diff < 60 { return "Vừa xong" }
        if diff < 3600 { return "\(Int(diff / 60)) phút trước" }
        if diff < 86400 { return "\(Int(diff / 3600)) giờ trước" }
        if diff < 604800 { return "\(Int(diff / 86400)) ngày trước" }
        let df = DateFormatter()
        df.dateFormat = "dd/MM"
        return df.string(from: date)
    }

    private func copyShareLink() {
        guard let shareUrlString = post.sharePageUrl?.trimmingCharacters(in: .whitespacesAndNewlines),
              !shareUrlString.isEmpty else {
            showShareStatus("Bài viết đang chuẩn bị link chia sẻ")
            HapticManager.notification(.warning)
            return
        }

        UIPasteboard.general.string = shareUrlString
        showShareStatus("Đã sao chép link chia sẻ")
        HapticManager.notification(.success)
    }

    private func showShareStatus(_ message: String) {
        withAnimation(.easeInOut(duration: 0.2)) {
            shareStatusMessage = message
        }

        Task { @MainActor in
            try? await Task.sleep(for: .seconds(2))
            withAnimation(.easeInOut(duration: 0.2)) {
                if shareStatusMessage == message {
                    shareStatusMessage = nil
                }
            }
        }
    }
}

// MARK: - Poll View

struct PollView: View {
    let postId: Int
    let poll: Poll
    @State private var votedIndex: Int?

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            if let question = poll.question {
                Text(question)
                    .font(.system(size: 14, weight: .semibold))
            }

            ForEach(Array((poll.options ?? []).enumerated()), id: \.offset) { index, option in
                let isVoted = poll.userVotedOption == index || votedIndex == index
                let total = max(poll.totalVotes ?? 1, 1)
                let pct = Double(option.votes ?? 0) / Double(total)

                Button {
                    guard poll.userVotedOption == nil, votedIndex == nil else { return }
                    votedIndex = index
                    Task {
                        try? await APIClient.shared.requestVoid(.votePoll(postId, optionIndex: index))
                    }
                } label: {
                    ZStack(alignment: .leading) {
                        RoundedRectangle(cornerRadius: 8)
                            .fill(Color.tvGray100)
                        GeometryReader { geo in
                            RoundedRectangle(cornerRadius: 8)
                                .fill(isVoted ? Color.tvPrimary.opacity(0.2) : Color.tvGray200)
                                .frame(width: geo.size.width * pct)
                        }
                        HStack {
                            Text(option.text)
                                .font(.system(size: 13))
                                .foregroundStyle(Color.tvGray900)
                            Spacer()
                            Text("\(Int(pct * 100))%")
                                .font(.system(size: 11, weight: .medium))
                                .foregroundStyle(Color.tvGray500)
                        }
                        .padding(.horizontal, 10)
                    }
                    .frame(height: 36)
                }
                .disabled(poll.userVotedOption != nil || votedIndex != nil)
            }

            Text("\(poll.totalVotes ?? 0) lượt bình chọn")
                .font(.system(size: 11))
                .foregroundStyle(Color.tvGray400)
        }
    }
}

// MARK: - Comments Sheet

struct CommentsSheet: View {
    let postId: Int
    let isAuthenticated: Bool
    let onBlockedUser: (Int) -> Void
    @Environment(AuthManager.self) private var authManager
    @State private var comments: [PostComment] = []
    @State private var isLoading = false
    @State private var commentText = ""
    @State private var isSending = false
    @State private var moderationTarget: ModerationTarget?

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                ScrollView(showsIndicators: false) {
                    LazyVStack(spacing: 0) {
                        if comments.isEmpty && !isLoading {
                            Text("Chưa có bình luận")
                                .font(.system(size: 14))
                                .foregroundStyle(Color.tvGray400)
                                .padding(.vertical, 40)
                        }

                        ForEach(comments) { comment in
                            commentRow(comment)
                            Divider().padding(.leading, 50)
                        }
                    }
                    .padding(.horizontal, 16)
                }

                if isAuthenticated {
                    HStack(spacing: 8) {
                        TextField("Viết bình luận...", text: $commentText)
                            .font(.system(size: 14))
                            .padding(10)
                            .background(Color.tvGray50)
                            .clipShape(RoundedRectangle(cornerRadius: 20))

                        Button {
                            Task { await sendComment() }
                        } label: {
                            if isSending {
                                ProgressView().tint(.white).scaleEffect(0.7)
                            } else {
                                Image(systemName: "paperplane.fill")
                                    .font(.system(size: 16))
                            }
                        }
                        .frame(width: 36, height: 36)
                        .background(commentText.isEmpty ? Color.tvGray200 : Color.tvPrimary)
                        .foregroundStyle(commentText.isEmpty ? Color.tvGray400 : .white)
                        .clipShape(Circle())
                        .disabled(commentText.isEmpty || isSending)
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                    .background(Color.tvCard)
                }
            }
            .navigationTitle("Bình luận")
            .navigationBarTitleDisplayMode(.inline)
            .task { await loadComments() }
            .overlay { if isLoading { ProgressView() } }
        }
        .presentationDetents([.medium, .large])
        .sheet(item: $moderationTarget) { target in
            ModerationSheet(
                target: target,
                onBlockedUser: { userId in
                    comments.removeAll { $0.userId == userId || $0.user?.userId == userId }
                    onBlockedUser(userId)
                },
                onCompleted: nil
            )
        }
    }

    private func commentRow(_ comment: PostComment) -> some View {
        HStack(alignment: .top, spacing: 10) {
            ZStack {
                Circle().fill(Color.tvGray100)
                Text(String(comment.user?.fullName.prefix(1) ?? "?").uppercased())
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(Color.tvGray500)
            }
            .frame(width: 30, height: 30)

            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 4) {
                    Text(comment.user?.fullName ?? "Ẩn danh")
                        .font(.system(size: 13, weight: .semibold))
                    if let date = comment.createdAt {
                        Text(timeAgo(date))
                            .font(.system(size: 10))
                            .foregroundStyle(Color.tvGray400)
                    }
                }
                Text(comment.content)
                    .font(.system(size: 13))
                    .foregroundStyle(Color.tvGray700)
            }
            Spacer()

            if isAuthenticated {
                commentModerationMenu(comment)
            }
        }
        .padding(.vertical, 10)
    }

    private func commentModerationMenu(_ comment: PostComment) -> some View {
        let canBlock = (comment.userId ?? comment.user?.userId) != authManager.user?.userId
        return Menu {
            Button {
                moderationTarget = ModerationTarget(
                    type: .comment,
                    targetId: comment.id,
                    userId: comment.userId ?? comment.user?.userId,
                    userName: comment.user?.fullName,
                    canBlockUser: canBlock
                )
            } label: {
                Label("Báo cáo bình luận", systemImage: "exclamationmark.bubble")
            }

            if canBlock, let userId = comment.userId ?? comment.user?.userId {
                Button(role: .destructive) {
                    moderationTarget = ModerationTarget(
                        type: .comment,
                        targetId: comment.id,
                        userId: userId,
                        userName: comment.user?.fullName,
                        canBlockUser: true
                    )
                } label: {
                    Label("Chặn người dùng", systemImage: "person.crop.circle.badge.xmark")
                }
            }
        } label: {
            Image(systemName: "ellipsis")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(Color.tvGray400)
                .frame(width: 24, height: 24)
        }
    }

    private func loadComments() async {
        isLoading = true
        comments = (try? await APIClient.shared.request(.postComments(postId)) as [PostComment]) ?? []
        isLoading = false
    }

    private func sendComment() async {
        guard !commentText.isEmpty else { return }
        isSending = true
        let _: PostComment? = try? await APIClient.shared.request(.addComment(postId, content: commentText))
        commentText = ""
        await loadComments()
        isSending = false
    }

    private func timeAgo(_ isoDate: String) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let date = formatter.date(from: isoDate) else { return "" }
        let diff = Date().timeIntervalSince(date)
        if diff < 60 { return "Vừa xong" }
        if diff < 3600 { return "\(Int(diff / 60))p" }
        if diff < 86400 { return "\(Int(diff / 3600))h" }
        return "\(Int(diff / 86400))d"
    }
}

// MARK: - Linked Text (full text + tappable URLs via UITextView)

struct LinkedText: View {
    @Environment(DeepLinkRouter.self) private var deepLinkRouter
    let content: String
    @State private var expanded = false
    @State private var textHeight: CGFloat = 40

    private let maxCollapsed = 200

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            let displayText = (!expanded && content.count > maxCollapsed)
                ? String(content.prefix(maxCollapsed)) + "..."
                : content

            LinkableTextView(text: displayText, height: $textHeight) { url in
                if !deepLinkRouter.openShortLink(url) {
                    UIApplication.shared.open(url)
                }
            }
                .frame(maxWidth: .infinity, minHeight: textHeight, alignment: .leading)

            if content.count > maxCollapsed {
                Button {
                    expanded.toggle()
                } label: {
                    Text(expanded ? "Thu gọn" : "Xem thêm")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(Color.tvPrimary)
                }
            }
        }
    }
}

struct LinkableTextView: UIViewRepresentable {
    let text: String
    @Binding var height: CGFloat
    let onOpenURL: (URL) -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(onOpenURL: onOpenURL)
    }

    func makeUIView(context: Context) -> UITextView {
        let tv = UITextView()
        tv.isEditable = false
        tv.isScrollEnabled = false
        tv.backgroundColor = .clear
        tv.textContainerInset = .zero
        tv.textContainer.lineFragmentPadding = 0
        tv.dataDetectorTypes = [.link]
        tv.linkTextAttributes = [
            .foregroundColor: UIColor(Color.tvPrimary),
            .underlineStyle: NSUnderlineStyle.single.rawValue,
        ]
        tv.font = .systemFont(ofSize: 14)
        tv.textColor = UIColor(Color.tvGray900)
        tv.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        tv.delegate = context.coordinator
        return tv
    }

    func updateUIView(_ tv: UITextView, context: Context) {
        if tv.text != text {
            tv.text = text
        }

        DispatchQueue.main.async {
            let width = tv.bounds.width > 0 ? tv.bounds.width : 300
            let size = tv.sizeThatFits(CGSize(width: width, height: .greatestFiniteMagnitude))
            if abs(height - size.height) > 1 {
                height = max(size.height, 20)
            }
        }
    }

    final class Coordinator: NSObject, UITextViewDelegate {
        let onOpenURL: (URL) -> Void

        init(onOpenURL: @escaping (URL) -> Void) {
            self.onOpenURL = onOpenURL
        }

        func textView(
            _ textView: UITextView,
            primaryActionFor textItem: UITextItem,
            defaultAction: UIAction
        ) -> UIAction? {
            guard case .link(let url) = textItem.content else {
                return defaultAction
            }

            return UIAction { [onOpenURL] _ in
                onOpenURL(url)
            }
        }
    }
}

#Preview {
    SocialFeedView()
        .environment(AuthManager())
}
