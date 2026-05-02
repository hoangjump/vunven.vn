import SwiftUI

@Observable
final class DailyCheckinViewModel {
    var status: CheckinStatus?
    var linkResult: CheckinLinkResult?
    var verifyResult: CheckinVerifyResult?
    var isLoading = true
    var isGenerating = false
    var isVerifying = false
    var error: String?
    var showVerifyButton = false

    private let service = DailyCheckinService()

    var streak: Int { status?.currentStreak ?? 0 }
    var completedToday: Int { status?.completedToday ?? 0 }
    var maxMissions: Int { status?.maxMissions ?? 8 }
    var missionXu: Int { status?.missionXu ?? 5 }
    var isMaxed: Bool { status?.isMaxed ?? false }
    var isPending: Bool { status?.isPending ?? false }
    var pendingLink: String? { status?.clickLink }
    var progress: Double { Double(completedToday) / Double(maxMissions) }

    func load() async {
        isLoading = true
        do {
            status = try await service.getStatus()
            // If there's a pending link from status, show verify button
            if isPending { showVerifyButton = true }
        } catch {
            self.error = error.localizedDescription
        }
        isLoading = false
    }

    func generateLink() async {
        isGenerating = true
        error = nil
        verifyResult = nil
        do {
            linkResult = try await service.generateLink()
            // Delay before showing verify button after the view opens the link.
            try? await Task.sleep(for: .seconds(2))
            showVerifyButton = true
        } catch let apiError as APIError {
            if case .clientError(let msg) = apiError {
                self.error = msg
            } else {
                self.error = apiError.localizedDescription
            }
        } catch {
            self.error = error.localizedDescription
        }
        isGenerating = false
    }

    func verify() async {
        isVerifying = true
        error = nil
        do {
            verifyResult = try await service.verify()
            HapticManager.notification(.success)
            showVerifyButton = false
            linkResult = nil
            // Refresh status
            status = try? await service.getStatus()
        } catch let apiError as APIError {
            if case .clientError(let msg) = apiError {
                self.error = msg
            } else {
                self.error = apiError.localizedDescription
            }
        } catch {
            self.error = error.localizedDescription
        }
        isVerifying = false
    }
}

struct DailyCheckinView: View {
    @Environment(DeepLinkRouter.self) private var deepLinkRouter
    @State private var vm = DailyCheckinViewModel()

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 16) {
                // Streak header
                streakHeader

                // Week calendar
                if let weekDays = vm.status?.weekDays {
                    weekCalendarCard(weekDays: weekDays)
                }

                // Progress
                progressCard

                // Action area
                actionCard

                // Verify result
                if let result = vm.verifyResult, result.confirmed == true {
                    verifySuccessCard(result: result)
                }

                // Streak bonuses info
                if let bonuses = vm.status?.streakBonuses, !bonuses.isEmpty {
                    streakBonusesCard(bonuses: bonuses)
                }

                Spacer().frame(height: 100)
            }
            .padding(16)
        }
        .background(Color.tvBackground)
        .navigationTitle("Điểm danh")
        .refreshable { await vm.load() }
        .task { await vm.load() }
    }

    // MARK: - Streak Header

    private var streakHeader: some View {
        HStack(spacing: 12) {
            Image(systemName: "flame.fill")
                .font(.system(size: 28))
                .foregroundStyle(vm.streak > 0 ? Color.tvPrimary : Color.tvGray400)

            VStack(alignment: .leading, spacing: 2) {
                Text("\(vm.streak) ngày liên tiếp")
                    .font(.system(size: 18, weight: .bold))
                if let milestone = vm.status?.nextMilestone {
                    Text("Tiếp theo: \(milestone.day) ngày = +\(milestone.xu) \(Config.pointUnit)")
                        .font(.system(size: 12))
                        .foregroundStyle(Color.tvGray500)
                }
            }

            Spacer()
        }
        .padding(16)
        .tvCard()
    }

    // MARK: - Week Calendar

    private func weekCalendarCard(weekDays: [CheckinWeekDay]) -> some View {
        VStack(spacing: 8) {
            HStack(spacing: 0) {
                ForEach(weekDays, id: \.date) { day in
                    VStack(spacing: 6) {
                        Text(day.dayLabel)
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(day.isToday ? Color.tvPrimary : Color.tvGray500)

                        ZStack {
                            Circle()
                                .fill(day.isToday ? Color.tvPrimary : (day.checked ? Color.tvSuccess : Color.tvGray100))
                                .frame(width: 38, height: 38)

                            if day.checked {
                                Image(systemName: "checkmark")
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundStyle(day.isToday ? .white : .white)
                            } else {
                                let dayNum = dayNumber(from: day.date)
                                Text("\(dayNum)")
                                    .font(.system(size: 13, weight: day.isToday ? .bold : .regular))
                                    .foregroundStyle(day.isToday ? .white : Color.tvGray700)
                            }
                        }

                        // hạt gạo earned that day
                        if day.riceGrains > 0 {
                            Text("+\(day.riceGrains)")
                                .font(.system(size: 9, weight: .bold))
                                .foregroundStyle(Color.tvPrimary)
                        } else {
                            Text(" ")
                                .font(.system(size: 9))
                        }
                    }
                    .frame(maxWidth: .infinity)
                }
            }
        }
        .padding(14)
        .tvCard()
    }

    // MARK: - Progress Card

    private var progressCard: some View {
        VStack(spacing: 8) {
            HStack {
                Text("Hôm nay")
                    .font(.system(size: 13, weight: .medium))
                Spacer()
                Text("\(vm.completedToday)/\(vm.maxMissions) lần")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundStyle(Color.tvPrimary)
            }

            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    RoundedRectangle(cornerRadius: 4)
                        .fill(Color.tvGray200)
                        .frame(height: 8)
                    RoundedRectangle(cornerRadius: 4)
                        .fill(Color.tvPrimary)
                        .frame(width: geo.size.width * min(vm.progress, 1), height: 8)
                }
            }
            .frame(height: 8)

            if vm.status?.pendingXu ?? 0 > 0 {
                HStack(spacing: 4) {
                    Image(systemName: "clock")
                        .font(.system(size: 10))
                    Text("\(vm.status?.pendingXu ?? 0) \(Config.pointUnit) chờ duyệt")
                        .font(.system(size: 11))
                }
                .foregroundStyle(Color.tvWarning)
            }
        }
        .padding(14)
        .tvCard()
    }

    // MARK: - Action Card

    private var actionCard: some View {
        VStack(spacing: 12) {
            if vm.isMaxed {
                // Completed all
                VStack(spacing: 8) {
                    Image(systemName: "checkmark.circle.fill")
                        .font(.system(size: 40))
                        .foregroundStyle(Color.tvSuccess)
                    Text("Đã hoàn thành hôm nay!")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundStyle(Color.tvSuccess)
                    Text("Quay lại ngày mai nhé")
                        .font(.system(size: 13))
                        .foregroundStyle(Color.tvGray500)
                }
                .padding(.vertical, 12)
            } else if vm.showVerifyButton {
                // Step 2+3: Mở Shopee + Verify
                if let link = vm.linkResult?.link ?? vm.pendingLink, let url = URL(string: link) {
                    Button {
                        if !deepLinkRouter.openShortLink(url) {
                            UIApplication.shared.open(url)
                        }
                    } label: {
                        HStack(spacing: 8) {
                            Image(systemName: "cart.fill")
                                .font(.system(size: 14))
                            Text("Mở lại Shopee")
                                .font(.system(size: 14, weight: .medium))
                        }
                        .foregroundStyle(Color.tvPrimary)
                        .frame(maxWidth: .infinity)
                        .frame(height: 44)
                        .background(Color.tvPrimaryLight)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }
                }

                PrimaryButton("Xác nhận đã truy cập Shopee", isLoading: vm.isVerifying) {
                    Task { await vm.verify() }
                }
            } else {
                // Step 1: Generate link
                PrimaryButton("Nhận link điểm danh", isLoading: vm.isGenerating) {
                    Task {
                        await vm.generateLink()
                        if let link = vm.linkResult?.link, let url = URL(string: link) {
                            if !deepLinkRouter.openShortLink(url) {
                                await UIApplication.shared.open(url)
                            }
                        }
                    }
                }

                Text("Bấm để nhận link Shopee → truy cập → xác nhận → nhận \(vm.missionXu) \(Config.pointUnit)")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)
                    .multilineTextAlignment(.center)
            }

            if let error = vm.error {
                HStack(spacing: 4) {
                    Image(systemName: "exclamationmark.circle")
                        .font(.system(size: 12))
                    Text(error)
                        .font(.system(size: 12))
                }
                .foregroundStyle(Color.tvDanger)
            }
        }
        .padding(16)
        .tvCard()
    }

    // MARK: - Verify Success

    private func verifySuccessCard(result: CheckinVerifyResult) -> some View {
        VStack(spacing: 8) {
            Image(systemName: "checkmark.circle.fill")
                .font(.system(size: 36))
                .foregroundStyle(Color.tvSuccess)

            Text("+\(result.pendingXu ?? 5) \(Config.pointUnit) (chờ duyệt)")
                .font(.system(size: 16, weight: .bold))
                .foregroundStyle(Color.tvSuccess)

            if result.streakBonus == true, let bonus = result.bonusXu, bonus > 0 {
                HStack(spacing: 4) {
                    Image(systemName: "gift.fill")
                        .font(.system(size: 14))
                    Text("Bonus streak \(result.streakCount ?? 0) ngày: +\(bonus) \(Config.pointUnit)!")
                        .font(.system(size: 14, weight: .semibold))
                }
                .foregroundStyle(Color.tvWarning)
                .padding(.horizontal, 16)
                .padding(.vertical, 8)
                .background(Color.tvWarningLight)
                .clipShape(Capsule())
            }

            if vm.completedToday < vm.maxMissions {
                Text("Còn \(vm.maxMissions - vm.completedToday) lần nữa hôm nay")
                    .font(.system(size: 12))
                    .foregroundStyle(Color.tvGray500)
            }
        }
        .padding(16)
        .tvCard()
    }

    // MARK: - Streak Bonuses

    private func streakBonusesCard(bonuses: [String: Int]) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Bonus streak liên tiếp")
                .font(.system(size: 14, weight: .semibold))

            let sorted = bonuses.sorted { Int($0.key) ?? 0 < Int($1.key) ?? 0 }
            ForEach(sorted, id: \.key) { day, xu in
                HStack {
                    let dayInt = Int(day) ?? 0
                    let reached = vm.streak >= dayInt

                    Image(systemName: reached ? "checkmark.circle.fill" : "circle")
                        .font(.system(size: 14))
                        .foregroundStyle(reached ? Color.tvSuccess : Color.tvGray400)

                    Text("\(day) ngày liên tiếp")
                        .font(.system(size: 13))
                        .foregroundStyle(reached ? Color.tvGray900 : Color.tvGray500)

                    Spacer()

                    Text("+\(xu) \(Config.pointUnit)")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(reached ? Color.tvSuccess : Color.tvPrimary)
                }
            }
        }
        .padding(16)
        .tvCard()
    }

    // MARK: - Helpers

    private func dayNumber(from dateStr: String) -> Int {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        guard let date = formatter.date(from: dateStr) else { return 0 }
        return Calendar.current.component(.day, from: date)
    }
}

#Preview {
    NavigationStack {
        DailyCheckinView()
    }
}
