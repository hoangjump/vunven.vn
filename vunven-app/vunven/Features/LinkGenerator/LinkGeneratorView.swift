import SwiftUI

struct LinkGeneratorView: View {
    @Environment(AuthManager.self) private var authManager
    @State private var selectedTab = 0
    @State private var showSearch = false
    @State private var searchText = ""
    @State private var symbolAnimationToken = 0

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                // Search bar (slide down)
                if showSearch {
                    HStack(spacing: 10) {
                        AnimatedSFSymbol("magnifyingglass", color: Color.tvGray400, size: 15, weight: .regular, trigger: symbolAnimationToken)
                        TextField("Tìm deal, sản phẩm...", text: $searchText)
                            .font(.system(size: 14))
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .onSubmit {
                                // Search triggers feed filter
                                NotificationCenter.default.post(
                                    name: .searchFeed,
                                    object: nil,
                                    userInfo: ["query": searchText]
                                )
                            }
                        if !searchText.isEmpty {
                            Button {
                                searchText = ""
                                NotificationCenter.default.post(name: .searchFeed, object: nil, userInfo: ["query": ""])
                            } label: {
                                Image(systemName: "xmark.circle.fill")
                                    .foregroundStyle(Color.tvGray400)
                            }
                        }
                    }
                    .padding(10)
                    .background(Color.tvGray50)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .padding(.horizontal, 16)
                    .padding(.bottom, 6)
                    .transition(.move(edge: .top).combined(with: .opacity))
                }

                // Segmented control
                HStack(spacing: 0) {
                    tabButton(title: "Feed", icon: "newspaper", index: 0)
                    tabButton(title: "Chat", icon: "bubble.left.and.bubble.right.fill", index: 1)
                    tabButton(title: "Hướng dẫn", icon: "lightbulb.fill", index: 2)
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 4)

                // Content
                switch selectedTab {
                case 0:
                    SocialFeedView()
                case 1:
                    ChatRoomsView()
                case 2:
                    DealGuidesView()
                default:
                    SocialFeedView()
                }
            }
            .background(Color.tvBackground)
            .navigationTitle("Deal")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if selectedTab == 0 {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button {
                            withAnimation(.easeInOut(duration: 0.25)) {
                                showSearch.toggle()
                                symbolAnimationToken += 1
                                if !showSearch {
                                    searchText = ""
                                    NotificationCenter.default.post(name: .searchFeed, object: nil, userInfo: ["query": ""])
                                }
                            }
                        } label: {
                            AnimatedSFSymbol(showSearch ? "xmark" : "magnifyingglass", color: Color.tvGray700, size: 16, weight: .semibold, trigger: symbolAnimationToken)
                        }
                    }
                }
            }
        }
        .onAppear {
            symbolAnimationToken += 1
        }
    }

    private func tabButton(title: String, icon: String, index: Int) -> some View {
        Button {
            withAnimation(.easeInOut(duration: 0.2)) {
                selectedTab = index
                symbolAnimationToken += 1
                if index != 0 {
                    showSearch = false
                    searchText = ""
                    NotificationCenter.default.post(name: .searchFeed, object: nil, userInfo: ["query": ""])
                }
            }
        } label: {
            VStack(spacing: 6) {
                HStack(spacing: 6) {
                    AnimatedSFSymbol(
                        icon,
                        color: selectedTab == index ? Color.tvPrimary : Color.tvGray500,
                        size: 14,
                        weight: selectedTab == index ? .semibold : .regular,
                        trigger: selectedTab == index ? symbolAnimationToken : 0
                    )
                    Text(title)
                        .font(.system(size: 15, weight: selectedTab == index ? .bold : .regular))
                }
                .foregroundStyle(selectedTab == index ? Color.tvPrimary : Color.tvGray500)

                Rectangle()
                    .fill(selectedTab == index ? Color.tvPrimary : Color.clear)
                    .frame(height: 2)
            }
            .frame(maxWidth: .infinity)
        }
    }
}

extension Notification.Name {
    static let searchFeed = Notification.Name("searchFeed")
}

#Preview {
    LinkGeneratorView()
        .environment(AuthManager())
}
