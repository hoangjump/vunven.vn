import SwiftUI
import PhotosUI
import SocketIO

@Observable
final class ChatRoomViewModel {
    let room: ChatRoom
    var messages: [ChatMessage] = []
    var isLoading = false
    var messageText = ""
    var isSending = false
    var onlineCount = 0
    var typingUsers: [String] = []
    var connectionStatus = "Đang kết nối..."

    // Photo
    var selectedPhoto: [PhotosPickerItem] = []
    var attachedImage: UIImage?

    private var socket: SocketIOClient?
    private var hasJoined = false

    init(room: ChatRoom) {
        self.room = room
        self.onlineCount = room.onlineCount ?? 0
    }

    func connectAndJoin() async {
        isLoading = true
        connectionStatus = "Đang kết nối..."

        // 1. Always load history via REST first
        if let response: ChatMessagesResponse = try? await APIClient.shared.request(.chatMessages(roomId: room.id, limit: 1000)) {
            messages = response.messages
        }
        isLoading = false

        // 2. Then connect WebSocket for realtime
        socket = VunVenSocketManager.shared.connectChat()
        setupListeners()

        try? await Task.sleep(for: .seconds(2))

        if socket?.status == .connected {
            joinRoom()
            connectionStatus = "Đã kết nối"
        } else {
            connectionStatus = "REST mode"
        }
    }

    private func setupListeners() {
        socket?.on(clientEvent: .connect) { [weak self] _, _ in
            Task { @MainActor in
                self?.connectionStatus = "Đã kết nối"
                if self?.hasJoined == false {
                    self?.joinRoom()
                }
            }
        }

        socket?.on(clientEvent: .disconnect) { [weak self] _, _ in
            Task { @MainActor in
                self?.connectionStatus = "Mất kết nối"
                self?.hasJoined = false
            }
        }

        socket?.on(clientEvent: .error) { [weak self] data, _ in
            Task { @MainActor in
                self?.connectionStatus = "Lỗi kết nối"
                #if DEBUG
                print("[Chat WS] Error: \(data)")
                #endif
            }
        }

        // Room joined — update online count, merge any new messages
        socket?.on("roomJoined") { [weak self] data, _ in
            Task { @MainActor in
                guard let dict = data.first as? [String: Any] else { return }
                self?.hasJoined = true
                self?.connectionStatus = "Đã kết nối"

                if let count = dict["onlineCount"] as? Int {
                    self?.onlineCount = count
                }

                // Merge messages from WS that aren't already loaded via REST
                if let messagesData = dict["messages"] as? [[String: Any]] {
                    let existingIds = Set(self?.messages.map(\.id) ?? [])
                    let newMessages = messagesData.compactMap { self?.parseSingleMessage($0) }
                        .filter { !existingIds.contains($0.id) }
                    if !newMessages.isEmpty {
                        self?.messages.append(contentsOf: newMessages)
                        self?.messages.sort { $0.id < $1.id }
                    }
                }
            }
        }

        // New message realtime
        socket?.on("newMessage") { [weak self] data, _ in
            Task { @MainActor in
                guard let dict = data.first as? [String: Any] else { return }
                if let msg = self?.parseSingleMessage(dict) {
                    // Avoid duplicates
                    if !(self?.messages.contains(where: { $0.id == msg.id }) ?? false) {
                        self?.messages.append(msg)
                    }
                }
            }
        }

        // Message sent ack
        socket?.on("messageSent") { _, _ in
            // Ack received — message will arrive via newMessage
        }

        // Online users update
        socket?.on("onlineUsers") { [weak self] data, _ in
            Task { @MainActor in
                if let dict = data.first as? [String: Any], let count = dict["count"] as? Int {
                    self?.onlineCount = count
                }
            }
        }

        socket?.on("userJoined") { [weak self] data, _ in
            Task { @MainActor in
                if let dict = data.first as? [String: Any] {
                    if let count = dict["onlineCount"] as? Int { self?.onlineCount = count }
                }
            }
        }

        socket?.on("userLeft") { [weak self] data, _ in
            Task { @MainActor in
                if let dict = data.first as? [String: Any] {
                    if let count = dict["onlineCount"] as? Int { self?.onlineCount = count }
                }
            }
        }

        // Typing
        socket?.on("userTyping") { [weak self] data, _ in
            Task { @MainActor in
                if let dict = data.first as? [String: Any], let name = dict["fullName"] as? String {
                    if !(self?.typingUsers.contains(name) ?? false) {
                        self?.typingUsers.append(name)
                    }
                }
            }
        }
        socket?.on("userStopTyping") { [weak self] data, _ in
            Task { @MainActor in
                if let dict = data.first as? [String: Any], let name = dict["fullName"] as? String {
                    self?.typingUsers.removeAll { $0 == name }
                }
            }
        }

        // Error from server
        socket?.on("error") { [weak self] data, _ in
            Task { @MainActor in
                if let dict = data.first as? [String: Any], let msg = dict["message"] as? String {
                    self?.connectionStatus = msg
                    #if DEBUG
                    print("[Chat WS] Server error: \(msg)")
                    #endif
                }
            }
        }
    }

    private func joinRoom() {
        #if DEBUG
        print("[Chat WS] Joining room \(room.id)")
        #endif
        socket?.emit("joinRoom", ["roomId": room.id])
    }

    func disconnect() {
        if hasJoined {
            socket?.emit("leaveRoom", ["roomId": room.id])
        }
        hasJoined = false
    }

    func processPhoto() async {
        guard let item = selectedPhoto.first,
              let data = try? await item.loadTransferable(type: Data.self),
              let image = UIImage(data: data) else { return }
        attachedImage = image
        selectedPhoto = []
    }

    func sendMessage() async {
        guard !messageText.isEmpty || attachedImage != nil else { return }
        isSending = true

        var imageUrl: String?
        if let image = attachedImage, let data = image.jpegData(compressionQuality: 0.8) {
            imageUrl = try? await APIClient.shared.uploadImage(data, filename: "chat_\(room.id).jpg")
        }

        let content = messageText.isEmpty ? "📷" : messageText
        var payload: [String: Any] = ["roomId": room.id, "content": content]
        if let imageUrl { payload["imageUrl"] = imageUrl }

        socket?.emit("sendMessage", payload)

        messageText = ""
        attachedImage = nil
        isSending = false
        socket?.emit("stopTyping", ["roomId": room.id])
    }

    func startTyping() {
        socket?.emit("startTyping", ["roomId": room.id])
    }

    func stopTyping() {
        socket?.emit("stopTyping", ["roomId": room.id])
    }

    func removeBlockedUserContent(userId: Int) {
        messages.removeAll { $0.userId == userId || $0.user?.userId == userId }
    }

    // MARK: - Parse

    private func parseMessages(_ data: [[String: Any]]) {
        messages = data.compactMap { parseSingleMessage($0) }
    }

    private func parseSingleMessage(_ dict: [String: Any]) -> ChatMessage? {
        guard let id = dict["id"] as? Int else { return nil }

        // Handle both flat (REST/roomJoined) and nested (newMessage) formats
        let userDict = dict["user"] as? [String: Any]
        let user: PostUser? = userDict.map {
            PostUser(
                userId: $0["userId"] as? Int ?? 0,
                fullName: $0["fullName"] as? String ?? "",
                avatar: $0["avatar"] as? String,
                role: $0["role"] as? String
            )
        }

        return ChatMessage(
            id: id,
            roomId: dict["roomId"] as? Int,
            userId: dict["userId"] as? Int,
            content: dict["content"] as? String ?? "",
            imageUrl: dict["imageUrl"] as? String,
            createdAt: dict["createdAt"] as? String,
            user: user,
            userName: dict["userName"] as? String ?? userDict?["fullName"] as? String,
            userRole: dict["userRole"] as? String ?? userDict?["role"] as? String,
            userAvatar: dict["userAvatar"] as? String ?? userDict?["avatar"] as? String
        )
    }
}

// MARK: - View

struct ChatRoomView: View {
    let room: ChatRoom
    @Environment(AuthManager.self) private var authManager
    @State private var vm: ChatRoomViewModel
    @State private var moderationTarget: ModerationTarget?

    init(room: ChatRoom) {
        self.room = room
        _vm = State(initialValue: ChatRoomViewModel(room: room))
    }

    var body: some View {
        VStack(spacing: 0) {
            ScrollViewReader { proxy in
                ScrollView(showsIndicators: false) {
                    LazyVStack(spacing: 8) {
                        ForEach(vm.messages) { msg in
                            messageBubble(msg)
                                .id(msg.id)
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                }
                .onChange(of: vm.messages.count) {
                    if let lastId = vm.messages.last?.id {
                        withAnimation(.easeOut(duration: 0.2)) {
                            proxy.scrollTo(lastId, anchor: .bottom)
                        }
                    }
                }
            }

            // Typing indicator
            if !vm.typingUsers.isEmpty {
                HStack(spacing: 4) {
                    Text(vm.typingUsers.joined(separator: ", "))
                        .font(.system(size: 11))
                    Text("đang nhập...")
                        .font(.system(size: 11))
                }
                .foregroundStyle(Color.tvGray400)
                .padding(.horizontal, 16)
                .padding(.vertical, 4)
            }

            inputBar
        }
        .background(Color.tvBackground)
        .navigationTitle(room.name)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                HStack(spacing: 3) {
                    Circle().fill(Color.tvSuccess).frame(width: 6, height: 6)
                    Text("\(vm.onlineCount)")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }
            }
        }
        .task {
            await vm.connectAndJoin()
        }
        .onDisappear { vm.disconnect() }
        .sheet(item: $moderationTarget) { target in
            ModerationSheet(
                target: target,
                onBlockedUser: { userId in
                    vm.removeBlockedUserContent(userId: userId)
                },
                onCompleted: nil
            )
        }
    }

    // MARK: - Message Bubble

    private func messageBubble(_ msg: ChatMessage) -> some View {
        let isMe = msg.userId == authManager.user?.userId
        let isStaff = msg.displayRole == "super_admin" || msg.displayRole == "staff"

        return HStack(alignment: .top, spacing: 8) {
            if isMe { Spacer(minLength: 60) }

            if !isMe {
                ZStack {
                    Circle().fill(Color.tvGray100)
                    if let avatarUrl = msg.displayAvatar, let url = URL(string: avatarUrl) {
                        AsyncImage(url: url) { image in
                            image.resizable().scaledToFill()
                        } placeholder: {
                            Text(String(msg.displayName.prefix(1)).uppercased())
                                .font(.system(size: 10, weight: .bold))
                                .foregroundStyle(Color.tvGray500)
                        }
                        .clipShape(Circle())
                    } else {
                        Text(String(msg.displayName.prefix(1)).uppercased())
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(Color.tvGray500)
                    }
                }
                .frame(width: 28, height: 28)
            }

            VStack(alignment: isMe ? .trailing : .leading, spacing: 2) {
                if !isMe {
                    HStack(spacing: 4) {
                        Text(msg.displayName)
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(isStaff ? Color.tvPrimary : Color.tvGray700)
                        if isStaff {
                            Image(systemName: "checkmark.seal.fill")
                                .font(.system(size: 8))
                                .foregroundStyle(Color.tvPrimary)
                        }
                    }
                }

                VStack(alignment: .leading, spacing: 4) {
                    if !msg.content.isEmpty && msg.content != "📷" {
                        Text(msg.content)
                            .font(.system(size: 14))
                            .foregroundStyle(isMe ? .white : Color.tvGray900)
                    }
                    if let imageUrl = msg.imageUrl, let url = URL(string: imageUrl) {
                        AsyncImage(url: url) { image in
                            image.resizable().scaledToFit()
                        } placeholder: {
                            RoundedRectangle(cornerRadius: 8)
                                .fill(Color.tvGray200)
                                .frame(width: 120, height: 80)
                        }
                        .frame(maxWidth: 200, maxHeight: 200)
                        .clipShape(RoundedRectangle(cornerRadius: 8))
                    }
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .background(isMe ? Color.tvPrimary : Color.white)
                .clipShape(RoundedRectangle(cornerRadius: 16))

                HStack(spacing: 6) {
                    if let date = msg.createdAt {
                        Text(formatTime(date))
                            .font(.system(size: 9))
                            .foregroundStyle(Color.tvGray400)
                    }

                    if !isMe, authManager.isAuthenticated {
                        chatModerationMenu(msg)
                    }
                }
            }

            if !isMe { Spacer(minLength: 60) }
        }
    }

    private func chatModerationMenu(_ msg: ChatMessage) -> some View {
        let authorId = msg.userId ?? msg.user?.userId
        let canBlock = authorId != nil && authorId != authManager.user?.userId

        return Menu {
            Button {
                moderationTarget = ModerationTarget(
                    type: .chatMessage,
                    targetId: msg.id,
                    userId: authorId,
                    userName: msg.displayName,
                    canBlockUser: canBlock
                )
            } label: {
                Label("Báo cáo tin nhắn", systemImage: "exclamationmark.bubble")
            }

            if canBlock, let authorId {
                Button(role: .destructive) {
                    moderationTarget = ModerationTarget(
                        type: .chatMessage,
                        targetId: msg.id,
                        userId: authorId,
                        userName: msg.displayName,
                        canBlockUser: true
                    )
                } label: {
                    Label("Chặn người dùng", systemImage: "person.crop.circle.badge.xmark")
                }
            }
        } label: {
            Image(systemName: "ellipsis")
                .font(.system(size: 10, weight: .bold))
                .foregroundStyle(Color.tvGray400)
                .frame(width: 18, height: 18)
        }
    }

    // MARK: - Input Bar

    private var inputBar: some View {
        VStack(spacing: 0) {
            if let image = vm.attachedImage {
                HStack {
                    ZStack(alignment: .topTrailing) {
                        Image(uiImage: image)
                            .resizable()
                            .scaledToFill()
                            .frame(width: 56, height: 56)
                            .clipShape(RoundedRectangle(cornerRadius: 8))
                        Button { vm.attachedImage = nil } label: {
                            Image(systemName: "xmark.circle.fill")
                                .font(.system(size: 16))
                                .foregroundStyle(.white)
                                .background(Circle().fill(.black.opacity(0.5)))
                        }
                        .offset(x: 4, y: -4)
                    }
                    Spacer()
                }
                .padding(.horizontal, 16)
                .padding(.top, 6)
            }

            HStack(spacing: 8) {
                PhotosPicker(selection: $vm.selectedPhoto, maxSelectionCount: 1, matching: .images) {
                    Image(systemName: "photo")
                        .font(.system(size: 18))
                        .foregroundStyle(Color.tvGray500)
                }
                .onChange(of: vm.selectedPhoto) {
                    Task { await vm.processPhoto() }
                }

                TextField("Nhập tin nhắn...", text: $vm.messageText)
                    .font(.system(size: 14))
                    .padding(10)
                    .background(Color.tvGray50)
                    .clipShape(RoundedRectangle(cornerRadius: 20))
                    .onChange(of: vm.messageText) {
                        if vm.messageText.isEmpty {
                            vm.stopTyping()
                        } else {
                            vm.startTyping()
                        }
                    }

                Button {
                    Task { await vm.sendMessage() }
                } label: {
                    if vm.isSending {
                        ProgressView().tint(.white).scaleEffect(0.7)
                    } else {
                        Image(systemName: "paperplane.fill").font(.system(size: 16))
                    }
                }
                .frame(width: 36, height: 36)
                .background(canSend ? Color.tvPrimary : Color.tvGray200)
                .foregroundStyle(canSend ? .white : Color.tvGray400)
                .clipShape(Circle())
                .disabled(!canSend)
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .padding(.bottom, 70)
        }
        .background(Color.tvCard)
    }

    private var canSend: Bool {
        !vm.messageText.isEmpty || vm.attachedImage != nil
    }

    private func formatTime(_ isoDate: String) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let date = formatter.date(from: isoDate) else { return "" }
        let df = DateFormatter()
        df.dateFormat = "HH:mm"
        return df.string(from: date)
    }
}

#Preview {
    NavigationStack {
        ChatRoomView(room: ChatRoom(id: 1, name: "Test", description: nil, icon: nil, iconEmoji: "💬", slug: nil, isActive: true, sortOrder: 0, onlineCount: 0))
            .environment(AuthManager())
    }
}
