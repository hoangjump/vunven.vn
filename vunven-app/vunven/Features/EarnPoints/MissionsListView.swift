import SwiftUI

@Observable
final class MissionsListViewModel {
    var missions: [Mission] = []
    var isLoading = false

    func load() async {
        isLoading = true
        missions = (try? await APIClient.shared.request(.activeMissions) as [Mission]) ?? []
        isLoading = false
    }
}

struct MissionsListView: View {
    @State private var vm = MissionsListViewModel()

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 12) {
                if vm.missions.isEmpty && !vm.isLoading {
                    VStack(spacing: 12) {
                        Image(systemName: "gift")
                            .font(.system(size: 40))
                            .foregroundStyle(Color.tvGray200)
                        Text("Chưa có nhiệm vụ nào")
                            .font(.system(size: 14))
                            .foregroundStyle(Color.tvGray400)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 60)
                }

                ForEach(vm.missions) { mission in
                    NavigationLink {
                        MissionDetailView(mission: mission)
                    } label: {
                        missionCard(mission: mission)
                    }
                }

                Spacer().frame(height: 100)
            }
            .padding(16)
        }
        .background(Color.tvBackground)
        .navigationTitle("Nhiệm vụ mở rộng")
        .refreshable { await vm.load() }
        .task { await vm.load() }
        .overlay {
            if vm.isLoading { ProgressView() }
        }
    }

    private func missionCard(mission: Mission) -> some View {
        HStack(spacing: 14) {
            if let imageUrl = mission.imageUrl, let url = URL(string: imageUrl) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    iconPlaceholder(mission: mission)
                }
                .frame(width: 52, height: 52)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            } else {
                iconPlaceholder(mission: mission)
            }

            VStack(alignment: .leading, spacing: 4) {
                Text(mission.title)
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(Color.tvGray900)
                    .lineLimit(2)
                    .multilineTextAlignment(.leading)

                if let desc = mission.description {
                    Text(desc)
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                        .lineLimit(1)
                }
            }

            Spacer()

            VStack(alignment: .trailing, spacing: 6) {
                Text("+\(mission.rewardXu) \(Config.pointUnit)")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(Color.tvPrimary)

                statusLabel(mission: mission)
            }
        }
        .padding(14)
        .tvCard()
    }

    private func iconPlaceholder(mission: Mission) -> some View {
        ZStack {
            RoundedRectangle(cornerRadius: 12)
                .fill(Color.tvPrimary.opacity(0.1))
                .frame(width: 52, height: 52)
            Image(systemName: mission.category == "social" ? "person.2.fill" : "star.fill")
                .font(.system(size: 20))
                .foregroundStyle(Color.tvPrimary)
        }
    }

    private func statusLabel(mission: Mission) -> some View {
        Group {
            if mission.isPending {
                Text("Chờ duyệt")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Color.tvWarning)
            } else if mission.isCompleted {
                Text("Đã nhận")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Color.tvSuccess)
            } else if mission.userStatus == "full" {
                Text("Hết slot")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Color.tvGray400)
            } else {
                Text("Làm →")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(Color.tvGray500)
            }
        }
    }
}

#Preview {
    NavigationStack {
        MissionsListView()
    }
}
