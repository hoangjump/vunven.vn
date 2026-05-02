import SwiftUI

@Observable
final class ChatRoomsViewModel {
    var rooms: [ChatRoom] = []
    var isLoading = false

    func load() async {
        isLoading = true
        rooms = (try? await APIClient.shared.request(.chatRooms) as [ChatRoom]) ?? []
        isLoading = false
    }
}

struct ChatRoomsView: View {
    @Environment(AuthManager.self) private var authManager
    @State private var vm = ChatRoomsViewModel()
    @State private var showLogin = false

    var body: some View {
        Group {
            if !authManager.isAuthenticated {
                guestView
            } else {
                roomsList
            }
        }
        .task { if authManager.isAuthenticated { await vm.load() } }
    }

    private var guestView: some View {
        VStack(spacing: 16) {
            Spacer()
            Image(systemName: "bubble.left.and.bubble.right.fill")
                .font(.system(size: 48))
                .foregroundStyle(Color.tvGray200)
            Text("Đăng nhập để tham gia chat")
                .font(.system(size: 15, weight: .medium))
                .foregroundStyle(Color.tvGray500)
            PrimaryButton("Đăng nhập") { showLogin = true }
                .padding(.horizontal, 40)
            Spacer()
        }
        .sheet(isPresented: $showLogin) { LoginView() }
    }

    private var roomsList: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 10) {
                ForEach(vm.rooms) { room in
                    NavigationLink {
                        ChatRoomView(room: room)
                    } label: {
                        roomCard(room)
                    }
                }

                if vm.rooms.isEmpty && !vm.isLoading {
                    Text("Chưa có phòng chat")
                        .font(.system(size: 14))
                        .foregroundStyle(Color.tvGray400)
                        .padding(.vertical, 40)
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 8)
            .padding(.bottom, 100)
        }
        .background(Color.tvBackground)
        .refreshable { await vm.load() }
        .overlay { if vm.isLoading { ProgressView() } }
    }

    private func roomCard(_ room: ChatRoom) -> some View {
        HStack(spacing: 14) {
            ZStack {
                RoundedRectangle(cornerRadius: 14)
                    .fill(Color.tvPrimary.opacity(0.08))
                    .frame(width: 48, height: 48)
                Text(room.iconEmoji ?? room.icon ?? "💬")
                    .font(.system(size: 22))
            }

            VStack(alignment: .leading, spacing: 3) {
                Text(room.name)
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)
                if let desc = room.description {
                    Text(desc)
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                        .lineLimit(1)
                }
            }

            Spacer()

            if let online = room.onlineCount, online > 0 {
                HStack(spacing: 3) {
                    Circle()
                        .fill(Color.tvSuccess)
                        .frame(width: 6, height: 6)
                    Text("\(online)")
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(Color.tvGray500)
                }
            }

            Image(systemName: "chevron.right")
                .font(.system(size: 12))
                .foregroundStyle(Color.tvGray400)
        }
        .padding(14)
        .tvCard()
    }
}

#Preview {
    NavigationStack {
        ChatRoomsView()
            .environment(AuthManager())
    }
}
