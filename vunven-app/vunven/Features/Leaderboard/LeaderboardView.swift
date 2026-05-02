import SwiftUI

@Observable
final class LeaderboardViewModel {
    var users: [LeaderboardUser] = []
    var isLoading = false

    func load() async {
        isLoading = true
        users = (try? await APIClient.shared.request(.leaderboard(limit: 20)) as [LeaderboardUser]) ?? []
        isLoading = false
    }
}

struct LeaderboardView: View {
    @State private var vm = LeaderboardViewModel()

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 0) {
                // Top 3 podium
                if vm.users.count >= 3 {
                    podiumView
                        .padding(.top, 16)
                        .padding(.bottom, 20)
                }

                // Rest of list
                VStack(spacing: 0) {
                    let startIndex = min(3, vm.users.count)
                    ForEach(Array(vm.users.dropFirst(startIndex).enumerated()), id: \.element.id) { index, user in
                        rankRow(rank: startIndex + index + 1, user: user)

                        if startIndex + index + 1 < vm.users.count {
                            Divider().padding(.leading, 60)
                        }
                    }
                }
                .padding(.vertical, 4)
                .tvCard()
                .padding(.horizontal, 16)

                Spacer().frame(height: 100)
            }
        }
        .background(Color.tvBackground)
        .navigationTitle("Bảng xếp hạng")
        .refreshable { await vm.load() }
        .task { await vm.load() }
        .overlay {
            if vm.isLoading { ProgressView() }
            if vm.users.isEmpty && !vm.isLoading {
                Text("Chưa có dữ liệu xếp hạng")
                    .font(.system(size: 14))
                    .foregroundStyle(Color.tvGray400)
            }
        }
    }

    // MARK: - Top 3 Podium

    private var podiumView: some View {
        HStack(alignment: .bottom, spacing: 12) {
            // 2nd place
            if vm.users.count > 1 {
                podiumItem(rank: 2, user: vm.users[1], height: 80, color: Color.tvGray400)
            }

            // 1st place
            podiumItem(rank: 1, user: vm.users[0], height: 100, color: Color.tvWarning)

            // 3rd place
            if vm.users.count > 2 {
                podiumItem(rank: 3, user: vm.users[2], height: 65, color: Color(red: 0.8, green: 0.5, blue: 0.2))
            }
        }
        .padding(.horizontal, 32)
    }

    private func podiumItem(rank: Int, user: LeaderboardUser, height: CGFloat, color: Color) -> some View {
        VStack(spacing: 8) {
            // Avatar
            ZStack {
                Circle()
                    .fill(Color.rankColor(for: user.rankCode).opacity(0.15))
                    .frame(width: rank == 1 ? 64 : 52, height: rank == 1 ? 64 : 52)

                if let avatarUrl = user.avatar, let url = URL(string: avatarUrl) {
                    AsyncImage(url: url) { image in
                        image.resizable().scaledToFill()
                    } placeholder: {
                        Text(String(user.fullName.prefix(1)).uppercased())
                            .font(.system(size: rank == 1 ? 22 : 18, weight: .bold))
                            .foregroundStyle(Color.rankColor(for: user.rankCode))
                    }
                    .frame(width: rank == 1 ? 58 : 46, height: rank == 1 ? 58 : 46)
                    .clipShape(Circle())
                } else {
                    Text(String(user.fullName.prefix(1)).uppercased())
                        .font(.system(size: rank == 1 ? 22 : 18, weight: .bold))
                        .foregroundStyle(Color.rankColor(for: user.rankCode))
                }

                // Rank badge
                ZStack {
                    Circle()
                        .fill(color)
                        .frame(width: 22, height: 22)
                    Text("\(rank)")
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(.white)
                }
                .offset(x: rank == 1 ? 22 : 18, y: rank == 1 ? 22 : 18)
            }

            Text(user.fullName)
                .font(.system(size: 12, weight: .semibold))
                .lineLimit(1)

            Text(user.coinBalance.riceGrains)
                .font(.system(size: 11, weight: .medium))
                .foregroundStyle(Color.tvPrimary)

            // Podium bar
            RoundedRectangle(cornerRadius: 8)
                .fill(
                    LinearGradient(
                        colors: [color.opacity(0.8), color.opacity(0.5)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(height: height)
        }
        .frame(maxWidth: .infinity)
    }

    // MARK: - Rank Row

    private func rankRow(rank: Int, user: LeaderboardUser) -> some View {
        HStack(spacing: 12) {
            Text("\(rank)")
                .font(.system(size: 15, weight: .bold))
                .foregroundStyle(Color.tvGray500)
                .frame(width: 28)

            // Avatar
            ZStack {
                Circle()
                    .fill(Color.rankColor(for: user.rankCode).opacity(0.1))
                if let avatarUrl = user.avatar, let url = URL(string: avatarUrl) {
                    AsyncImage(url: url) { image in
                        image.resizable().scaledToFill()
                    } placeholder: {
                        Text(String(user.fullName.prefix(1)).uppercased())
                            .font(.system(size: 13, weight: .bold))
                            .foregroundStyle(Color.rankColor(for: user.rankCode))
                    }
                    .clipShape(Circle())
                } else {
                    Text(String(user.fullName.prefix(1)).uppercased())
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(Color.rankColor(for: user.rankCode))
                }
            }
            .frame(width: 36, height: 36)
            .clipShape(Circle())

            VStack(alignment: .leading, spacing: 2) {
                Text(user.fullName)
                    .font(.system(size: 14, weight: .medium))
                    .lineLimit(1)
                Text("\(user.totalOrders) đơn")
                    .font(.system(size: 11))
                    .foregroundStyle(Color.tvGray500)
            }

            Spacer()

            Text(user.coinBalance.riceGrains)
                .font(.system(size: 13, weight: .bold))
                .foregroundStyle(Color.tvPrimary)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 10)
    }
}

#Preview {
    NavigationStack {
        LeaderboardView()
    }
}
