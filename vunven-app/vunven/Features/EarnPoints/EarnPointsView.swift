import SwiftUI

// MARK: - ViewModel

@Observable
final class VoucherViewModel {
    var checkinStatus: CheckinStatus?
    var missions: [Mission] = []
    var leaderboard: [LeaderboardUser] = []
    var isLoading = false
    var error: String?

    // Checkin flow
    var isGeneratingLink = false
    var checkinLink: String?
    var isVerifying = false
    var checkinSuccess = false

    var completedToday: Int { checkinStatus?.completedToday ?? 0 }
    var maxMissions: Int { checkinStatus?.maxMissions ?? 8 }
    var missionXu: Int { checkinStatus?.missionXu ?? 5 }

    func load() async {
        isLoading = true
        checkinStatus = try? await APIClient.shared.request(.checkinStatus)
        missions = (try? await APIClient.shared.request(.activeMissions) as [Mission]) ?? []
        leaderboard = (try? await APIClient.shared.request(.leaderboard(limit: 3)) as [LeaderboardUser]) ?? []
        isLoading = false
    }

    func generateCheckinLink() async {
        isGeneratingLink = true
        do {
            let result: CheckinLinkResult = try await APIClient.shared.request(.checkinGenerateLink)
            checkinLink = result.link
        } catch {
            self.error = error.localizedDescription
        }
        isGeneratingLink = false
    }

    func verifyCheckin() async {
        isVerifying = true
        do {
            let _: CheckinVerifyResult = try await APIClient.shared.request(.checkinVerify)
            checkinSuccess = true
            checkinLink = nil
            await load()
        } catch {
            self.error = error.localizedDescription
        }
        isVerifying = false
    }
}

// MARK: - Main View

struct EarnPointsView: View {
    @Environment(AuthManager.self) private var authManager
    @Environment(DeepLinkRouter.self) private var deepLinkRouter
    @State private var vm = VoucherViewModel()
    @State private var showLogin = false
    @State private var symbolAnimationToken = 0

    var body: some View {
        NavigationStack {
            if !authManager.isAuthenticated {
                guestView
            } else {
                mainView
            }
        }
        .onAppear {
            symbolAnimationToken += 1
        }
    }

    // MARK: - Guest

    private var guestView: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 20) {
                // Orange header
                VStack(alignment: .leading, spacing: 6) {
                    Text("Voucher & Nhiệm vụ")
                        .font(.system(size: 24, weight: .bold))
                        .foregroundStyle(.white)
                    Text("Điểm danh, hoàn thành nhiệm vụ, nhận hạt gạo thưởng")
                        .font(.system(size: 14))
                        .foregroundStyle(.white.opacity(0.85))
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 20)
                .padding(.bottom, 20)
                .padding(.top, 60)
                .background(
                    LinearGradient(
                        colors: [Color.tvPrimary, Color.tvPrimary.opacity(0.8)],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
                .clipShape(RoundedRectangle(cornerRadius: 0))

                // Preview daily task
                dailyTaskPreview
                    .padding(.horizontal, 16)

                // Preview missions
                missionsPreview
                    .padding(.horizontal, 16)

                PrimaryButton("Đăng nhập để nhận hạt gạo") { showLogin = true }
                    .padding(.horizontal, 16)

                Spacer().frame(height: 100)
            }
        }
        .background(Color.tvBackground)
        .ignoresSafeArea(edges: .top)
        .sheet(isPresented: $showLogin) { LoginView() }
    }

    private var dailyTaskPreview: some View {
        VStack(spacing: 14) {
            HStack(spacing: 10) {
                ZStack {
                    RoundedRectangle(cornerRadius: 12)
                        .fill(Color.tvPrimary.opacity(0.1))
                        .frame(width: 44, height: 44)
                    AnimatedSFSymbol("checkmark.seal.fill", color: Color.tvPrimary, size: 20, trigger: symbolAnimationToken)
                }

                VStack(alignment: .leading, spacing: 2) {
                    Text("Nhiệm vụ hàng ngày")
                        .font(.system(size: 15, weight: .bold))
                    Text("Lướt Shopee nhận +5 \(Config.pointUnit)/lần")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }

                Spacer()
            }

            // Week dots placeholder
            guestWeekPlaceholder

            // Button
            HStack(spacing: 8) {
                AnimatedSFSymbol("checkmark.seal", color: .white, size: 14, weight: .semibold, trigger: symbolAnimationToken)
                Text("Lướt Shopee nhận +5 \(Config.pointUnit)")
                    .font(.system(size: 14, weight: .semibold))
            }
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity)
            .frame(height: 46)
            .background(
                LinearGradient(
                    colors: [Color.tvPrimary, Color(red: 0.9, green: 0.3, blue: 0.15)],
                    startPoint: .leading,
                    endPoint: .trailing
                )
            )
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .opacity(0.5)
        }
        .padding(16)
        .tvCard()
    }

    private var guestWeekPlaceholder: some View {
        let days = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]
        return HStack(spacing: 0) {
            ForEach(0..<7, id: \.self) { index in
                VStack(spacing: 4) {
                    Text(days[index])
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(Color.tvGray400)
                    Circle()
                        .fill(Color.tvGray100)
                        .frame(width: 36, height: 36)
                }
                .frame(maxWidth: .infinity)
            }
        }
    }

    private var missionsPreview: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                AnimatedSFSymbol("gift.fill", color: Color.tvPrimary, size: 16, trigger: symbolAnimationToken)
                Text("Nhiệm vụ mở rộng")
                    .font(.system(size: 16, weight: .bold))
                Spacer()
            }

            HStack(spacing: 12) {
                RoundedRectangle(cornerRadius: 8)
                    .fill(Color.tvGray100)
                    .frame(width: 40, height: 40)
                    .overlay {
                        AnimatedSFSymbol("person.2.fill", color: Color.tvGray400, size: 16, trigger: symbolAnimationToken)
                    }

                VStack(alignment: .leading, spacing: 2) {
                    Text("Tham gia nhóm \(Config.appName)")
                        .font(.system(size: 14, weight: .medium))
                    Text("Tham gia nhóm trên Facebook")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }

                Spacer()

                Text("+200 \(Config.pointUnit)")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(Color.tvPrimary)
            }
            .padding(12)
            .background(Color.tvGray50)
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .opacity(0.5)
        }
        .padding(16)
        .tvCard()
    }

    // MARK: - Authenticated Main View

    private var mainView: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 0) {
                // Orange header
                VStack(alignment: .leading, spacing: 6) {
                    Text("Voucher & Nhiệm vụ")
                        .font(.system(size: 24, weight: .bold))
                        .foregroundStyle(.white)
                    Text("Điểm danh, hoàn thành nhiệm vụ, nhận hạt gạo thưởng")
                        .font(.system(size: 14))
                        .foregroundStyle(.white.opacity(0.85))
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 20)
                .padding(.bottom, 20)
                .padding(.top, 60)
                .background(
                    LinearGradient(
                        colors: [Color.tvPrimary, Color.tvPrimary.opacity(0.8)],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )

                VStack(spacing: 16) {
                    // Daily task card
                    dailyTaskCard
                        .offset(y: -16)

                    // Missions card
                    missionsCard

                    // Leaderboard card
                    leaderboardCard

                    Spacer().frame(height: 100)
                }
                .padding(.horizontal, 16)
            }
        }
        .background(Color.tvBackground)
        .ignoresSafeArea(edges: .top)
        .refreshable { await vm.load() }
        .task { await vm.load() }
    }

    // MARK: - Daily Task Card

    private var dailyTaskCard: some View {
        VStack(spacing: 14) {
            // Header
            HStack(spacing: 10) {
                ZStack {
                    RoundedRectangle(cornerRadius: 12)
                        .fill(Color.tvPrimary.opacity(0.1))
                        .frame(width: 44, height: 44)
                    AnimatedSFSymbol("checkmark.seal.fill", color: Color.tvPrimary, size: 20, trigger: symbolAnimationToken)
                }

                VStack(alignment: .leading, spacing: 2) {
                    Text("Nhiệm vụ hàng ngày")
                        .font(.system(size: 15, weight: .bold))
                    Text("Lướt Shopee nhận +5 \(Config.pointUnit)/lần")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }

                Spacer()

                NavigationLink {
                    DailyCheckinView()
                } label: {
                    HStack(spacing: 2) {
                        Text("Thêm")
                            .font(.system(size: 13))
                            .foregroundStyle(Color.tvGray500)
                        Image(systemName: "chevron.right")
                            .font(.system(size: 10))
                            .foregroundStyle(Color.tvGray400)
                    }
                }
            }

            // Week calendar from API
            if let weekDays = vm.checkinStatus?.weekDays {
                weekCalendarFromAPI(weekDays: weekDays)
            }

            // Action button
            Button {
                HapticManager.impact(.medium)
                Task {
                    if vm.checkinLink != nil {
                        await vm.verifyCheckin()
                    } else {
                        await vm.generateCheckinLink()
                        if let link = vm.checkinLink, let url = URL(string: link) {
                            await MainActor.run {
                                if !deepLinkRouter.openShortLink(url) {
                                    UIApplication.shared.open(url)
                                }
                            }
                        }
                    }
                }
            } label: {
                HStack(spacing: 8) {
                    if vm.isGeneratingLink || vm.isVerifying {
                        ProgressView()
                            .tint(.white)
                            .scaleEffect(0.8)
                    } else {
                        AnimatedSFSymbol(
                            vm.checkinLink != nil ? "checkmark.circle" : "checkmark.seal",
                            color: .white,
                            size: 14,
                            weight: .semibold,
                            trigger: symbolAnimationToken
                        )
                    }
                    Text(checkinButtonText)
                        .font(.system(size: 14, weight: .semibold))
                }
                .foregroundStyle(.white)
                .frame(maxWidth: .infinity)
                .frame(height: 46)
                .background(
                    LinearGradient(
                        colors: vm.checkinStatus?.isMaxed == true
                            ? [Color.tvGray400, Color.tvGray400]
                            : [Color.tvPrimary, Color(red: 0.9, green: 0.3, blue: 0.15)],
                        startPoint: .leading,
                        endPoint: .trailing
                    )
                )
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .disabled(vm.checkinStatus?.isMaxed == true || vm.isGeneratingLink || vm.isVerifying)
        }
        .padding(16)
        .tvCard()
    }

    private var checkinButtonText: String {
        if vm.checkinStatus?.isMaxed == true {
            return "Đã hoàn thành \(vm.maxMissions)/\(vm.maxMissions) hôm nay"
        }
        if vm.checkinLink != nil {
            return "Xác nhận đã lướt Shopee"
        }
        return "Lướt Shopee nhận +\(vm.missionXu) \(Config.pointUnit) (\(vm.completedToday)/\(vm.maxMissions))"
    }

    // MARK: - Week Calendar (from API weekDays)

    private func weekCalendarFromAPI(weekDays: [CheckinWeekDay]) -> some View {
        HStack(spacing: 0) {
            ForEach(weekDays, id: \.date) { day in
                VStack(spacing: 4) {
                    Text(day.dayLabel)
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(day.isToday ? .white : Color.tvGray500)

                    ZStack {
                        Circle()
                            .fill(day.isToday ? Color.tvPrimary : (day.checked ? Color.tvSuccess.opacity(0.15) : Color.tvGray100))
                            .frame(width: 36, height: 36)

                        if day.checked && !day.isToday {
                            Image(systemName: "checkmark")
                                .font(.system(size: 12, weight: .bold))
                                .foregroundStyle(Color.tvSuccess)
                        } else {
                            let dayNum = dayNumber(from: day.date)
                            Text("\(dayNum)")
                                .font(.system(size: 13, weight: day.isToday ? .bold : .regular))
                                .foregroundStyle(day.isToday ? .white : Color.tvGray700)
                        }
                    }
                }
                .frame(maxWidth: .infinity)
            }
        }
    }

    private func dayNumber(from dateStr: String) -> Int {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        guard let date = formatter.date(from: dateStr) else { return 0 }
        return Calendar.current.component(.day, from: date)
    }

    // MARK: - Missions Card

    private var missionsCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                AnimatedSFSymbol("gift.fill", color: Color.tvPrimary, size: 16, trigger: symbolAnimationToken)
                Text("Nhiệm vụ mở rộng")
                    .font(.system(size: 16, weight: .bold))
                Spacer()
                NavigationLink {
                    MissionsListView()
                } label: {
                    HStack(spacing: 2) {
                        Text("Xem tất cả")
                            .font(.system(size: 13))
                        Image(systemName: "chevron.right")
                            .font(.system(size: 10))
                    }
                    .foregroundStyle(Color.tvPrimary)
                }
            }

            if vm.missions.isEmpty {
                Text("Chưa có nhiệm vụ mở rộng")
                    .font(.system(size: 14))
                    .foregroundStyle(Color.tvGray400)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 20)
            } else {
                ForEach(vm.missions.prefix(3)) { mission in
                    NavigationLink {
                        MissionDetailView(mission: mission)
                    } label: {
                        missionRow(mission: mission)
                    }
                }
            }
        }
        .padding(16)
        .tvCard()
    }

    private func missionRow(mission: Mission) -> some View {
        HStack(spacing: 12) {
            // Mission image/icon
            if let imageUrl = mission.imageUrl, let url = URL(string: imageUrl) {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    missionIconPlaceholder(category: mission.category)
                }
                .frame(width: 44, height: 44)
                .clipShape(RoundedRectangle(cornerRadius: 10))
            } else {
                missionIconPlaceholder(category: mission.category)
            }

            VStack(alignment: .leading, spacing: 2) {
                Text(mission.title)
                    .font(.system(size: 14, weight: .medium))
                    .lineLimit(1)
                if let desc = mission.description {
                    Text(desc)
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                        .lineLimit(1)
                }
            }

            Spacer()

            VStack(alignment: .trailing, spacing: 4) {
                Text("+\(mission.rewardXu) \(Config.pointUnit)")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(Color.tvPrimary)

                if mission.isPending {
                    Text("Chờ duyệt")
                        .font(.system(size: 10))
                        .foregroundStyle(Color.tvWarning)
                } else if mission.isCompleted {
                    Text("Đã nhận")
                        .font(.system(size: 10))
                        .foregroundStyle(Color.tvSuccess)
                } else if mission.userStatus == "full" {
                    Text("Hết slot")
                        .font(.system(size: 10))
                        .foregroundStyle(Color.tvGray400)
                } else {
                    Text("Làm →")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }
            }
        }
        .padding(12)
        .background(Color.tvGray50)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func missionIconPlaceholder(category: String?) -> some View {
        ZStack {
            RoundedRectangle(cornerRadius: 10)
                .fill(Color.tvPrimary.opacity(0.1))
                .frame(width: 44, height: 44)
            AnimatedSFSymbol(missionIcon(for: category), color: Color.tvPrimary, size: 18, trigger: symbolAnimationToken)
        }
    }

    private func missionIcon(for category: String?) -> String {
        switch category {
        case "social": return "person.2.fill"
        case "shopping": return "cart.fill"
        case "referral": return "link"
        default: return "star.fill"
        }
    }

    // MARK: - Leaderboard Card

    private var leaderboardCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                AnimatedSFSymbol("trophy.fill", color: Color.tvWarning, size: 16, trigger: symbolAnimationToken)
                Text("Bảng xếp hạng")
                    .font(.system(size: 16, weight: .bold))
                Spacer()
                NavigationLink {
                    LeaderboardView()
                } label: {
                    HStack(spacing: 2) {
                        Text("Xem tất cả")
                            .font(.system(size: 13))
                        Image(systemName: "chevron.right")
                            .font(.system(size: 10))
                    }
                    .foregroundStyle(Color.tvPrimary)
                }
            }

            if vm.leaderboard.isEmpty {
                Text("Chưa có dữ liệu xếp hạng")
                    .font(.system(size: 13))
                    .foregroundStyle(Color.tvGray400)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 16)
            } else {
                ForEach(Array(vm.leaderboard.prefix(3).enumerated()), id: \.element.id) { index, user in
                    HStack(spacing: 10) {
                        // Rank number
                        ZStack {
                            Circle()
                                .fill(index == 0 ? Color.tvWarning : (index == 1 ? Color.tvGray400 : Color(red: 0.8, green: 0.5, blue: 0.2)))
                                .frame(width: 24, height: 24)
                            Text("\(index + 1)")
                                .font(.system(size: 11, weight: .bold))
                                .foregroundStyle(.white)
                        }

                        // Avatar
                        ZStack {
                            Circle().fill(Color.rankColor(for: user.rankCode).opacity(0.1))
                            if let avatarUrl = user.avatar, let url = URL(string: avatarUrl) {
                                AsyncImage(url: url) { image in
                                    image.resizable().scaledToFill()
                                } placeholder: {
                                    Text(String(user.fullName.prefix(1)).uppercased())
                                        .font(.system(size: 11, weight: .bold))
                                        .foregroundStyle(Color.rankColor(for: user.rankCode))
                                }
                                .clipShape(Circle())
                            } else {
                                Text(String(user.fullName.prefix(1)).uppercased())
                                    .font(.system(size: 11, weight: .bold))
                                    .foregroundStyle(Color.rankColor(for: user.rankCode))
                            }
                        }
                        .frame(width: 32, height: 32)

                        Text(user.fullName)
                            .font(.system(size: 13, weight: .medium))
                            .lineLimit(1)

                        Spacer()

                        Text(user.coinBalance.riceGrains)
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(Color.tvPrimary)
                    }

                    if index < min(vm.leaderboard.count, 3) - 1 {
                        Divider()
                    }
                }
            }
        }
        .padding(16)
        .tvCard()
    }

}

// MARK: - Safe Array Access

extension Collection {
    subscript(safe index: Index) -> Element? {
        indices.contains(index) ? self[index] : nil
    }
}

#Preview {
    EarnPointsView()
        .environment(AuthManager())
}
