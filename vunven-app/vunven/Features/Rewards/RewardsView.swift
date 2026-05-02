import SwiftUI

struct RewardsView: View {
    @Environment(AuthManager.self) private var authManager
    @State private var selectedTab = 0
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
        ScrollView {
            VStack(spacing: 24) {
                Spacer().frame(height: 40)

                AnimatedSFSymbol("arrow.down.circle.fill", color: Color.tvPrimary.opacity(0.35), size: 56, trigger: symbolAnimationToken)

                VStack(spacing: 8) {
                    Text("Đổi thưởng")
                        .font(.system(size: 20, weight: .bold))
                    Text("Đăng nhập để đổi hạt gạo lấy quà hoặc voucher")
                        .font(.system(size: 14))
                        .foregroundStyle(Color.tvGray500)
                        .multilineTextAlignment(.center)
                }

                PrimaryButton("Đăng nhập") { showLogin = true }
                    .padding(.horizontal, 32)

                Spacer().frame(height: 100)
            }
            .padding(16)
        }
        .background(Color.tvBackground)
        .navigationTitle("Đổi quà")
        .sheet(isPresented: $showLogin) { LoginView() }
    }

    // MARK: - Main (tab inline giống LinkGeneratorView)

    private var mainView: some View {
        VStack(spacing: 0) {
            // Balance pill
            balanceBar
                .padding(.horizontal, 16)
                .padding(.top, 12)
                .padding(.bottom, 12)

            // Segmented tabs: Nhập đơn | Đổi quà
            HStack(spacing: 0) {
                tabButton(title: "Nhập đơn tích hạt gạo", icon: "doc.text.magnifyingglass", index: 0)
                tabButton(title: "Đổi quà", icon: "gift.fill", index: 1)
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 8)

            // Content
            switch selectedTab {
            case 0:
                OrderClaimsView(embedded: true)
            case 1:
                RedeemListView()
            default:
                OrderClaimsView(embedded: true)
            }
        }
        .background(Color.tvBackground)
        .navigationTitle("Đổi quà")
        .navigationBarTitleDisplayMode(.inline)
    }

    // MARK: - Tab Button

    private func tabButton(title: String, icon: String, index: Int) -> some View {
        Button {
            withAnimation(.easeInOut(duration: 0.2)) {
                selectedTab = index
            }
            symbolAnimationToken += 1
            HapticManager.impact(.light)
        } label: {
            VStack(spacing: 8) {
                HStack(spacing: 6) {
                    AnimatedSFSymbol(
                        icon,
                        color: selectedTab == index ? Color.tvPrimary : Color.tvGray500,
                        size: 14,
                        weight: .semibold,
                        trigger: selectedTab == index ? symbolAnimationToken : 0
                    )
                    Text(title)
                        .font(.system(size: 15, weight: selectedTab == index ? .bold : .regular))
                }
                .foregroundStyle(selectedTab == index ? Color.tvPrimary : Color.tvGray500)
                .padding(.top, 2)

                RoundedRectangle(cornerRadius: 1)
                    .fill(selectedTab == index ? Color.tvPrimary : Color.clear)
                    .frame(height: 2.5)
            }
            .frame(maxWidth: .infinity)
        }
    }

    // MARK: - Balance Bar

    private var balanceBar: some View {
        VStack(spacing: 0) {
            // hạt gạo balance
            NavigationLink {
                XuHistoryView()
            } label: {
                HStack(spacing: 8) {
                    AnimatedSFSymbol("dollarsign.circle.fill", color: Color.tvPrimary, size: 18, trigger: symbolAnimationToken)

                    Text((authManager.user?.coinBalance ?? 0).riceGrains)
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(Color.tvGray900)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)

                    Spacer()

                    Text("≈ \(Double(authManager.user?.coinBalance ?? 0).toVND.vnd)")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(Color.tvGray500)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)

                    Image(systemName: "chevron.right")
                        .font(.system(size: 10))
                        .foregroundStyle(Color.tvGray400)
                }
                .padding(.horizontal, 16)
                .padding(.top, 14)
                .padding(.bottom, 10)
            }

            Divider().padding(.horizontal, 16)

            // Lịch sử giao dịch
            NavigationLink {
                TransactionsView()
            } label: {
                HStack(spacing: 6) {
                    AnimatedSFSymbol("clock.arrow.circlepath", color: Color.tvGray500, size: 13, weight: .regular, trigger: symbolAnimationToken)
                    Text("Lịch sử giao dịch")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(Color.tvGray500)
                    Spacer()
                    Image(systemName: "chevron.right")
                        .font(.system(size: 10))
                        .foregroundStyle(Color.tvGray400)
                }
                .padding(.horizontal, 16)
                .padding(.top, 10)
                .padding(.bottom, 12)
            }
        }
        .tvCard()
    }
}

// MARK: - Redeem List View (tab Đổi quà content)

enum RedeemTab: String, CaseIterable {
    case withdraw
    case voucher

    var displayName: String {
        switch self {
        case .withdraw: return "Đổi thưởng"
        case .voucher: return "Đổi voucher"
        }
    }

    var icon: String {
        switch self {
        case .withdraw: return "building.columns.fill"
        case .voucher: return "ticket.fill"
        }
    }
}

struct RedeemListView: View {
    @State private var selectedTab: RedeemTab = .withdraw
    @State private var symbolAnimationToken = 0

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(spacing: 20) {
                // Tabs: Đổi thưởng | Đổi voucher
                HStack(spacing: 0) {
                    ForEach(RedeemTab.allCases, id: \.self) { tab in
                        Button {
                            withAnimation(.easeInOut(duration: 0.2)) {
                                selectedTab = tab
                            }
                            symbolAnimationToken += 1
                            HapticManager.impact(.light)
                        } label: {
                            HStack(spacing: 6) {
                                AnimatedSFSymbol(
                                    tab.icon,
                                    color: selectedTab == tab ? Color.tvPrimary : Color.tvGray500,
                                    size: 14,
                                    weight: .semibold,
                                    trigger: selectedTab == tab ? symbolAnimationToken : 0
                                )
                                Text(tab.displayName)
                                    .font(.system(size: 14, weight: selectedTab == tab ? .semibold : .regular))
                            }
                            .foregroundStyle(selectedTab == tab ? Color.tvPrimary : Color.tvGray500)
                            .padding(.vertical, 10)
                            .frame(maxWidth: .infinity)
                        }
                    }
                }
                .padding(.vertical, 6)
                .tvCard()

                // Content
                switch selectedTab {
                case .withdraw:
                    WithdrawalView(embedded: true)
                case .voucher:
                    VStack(spacing: 16) {
                        Spacer().frame(height: 20)

                        AnimatedSFSymbol("wrench.and.screwdriver.fill", color: Color.tvGray400, size: 44, trigger: symbolAnimationToken)

                        VStack(spacing: 6) {
                            Text("Tính năng đang bảo trì")
                                .font(.system(size: 17, weight: .bold))
                                .foregroundStyle(Color.tvGray900)
                            Text("Hiện tại chưa tìm thấy đối tác phù hợp.\nTính năng sẽ sớm được cập nhật!")
                                .font(.system(size: 14))
                                .foregroundStyle(Color.tvGray500)
                                .multilineTextAlignment(.center)
                        }

                        Spacer().frame(height: 20)
                    }
                    .frame(maxWidth: .infinity)
                    .tvCard()
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 14)
        }
        .onAppear {
            symbolAnimationToken += 1
        }
    }
}

#Preview {
    RewardsView()
        .environment(AuthManager())
}
