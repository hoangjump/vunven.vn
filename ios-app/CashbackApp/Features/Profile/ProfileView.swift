import SwiftUI

struct ProfileView: View {
    @EnvironmentObject var authManager: AuthManager
    @State private var showShortcutsSheet = false
    @State private var showLogoutAlert = false
    @State private var showWithdrawSheet = false
    @State private var showBankAccountSheet = false
    @State private var showSuccessToast = false
    @State private var toastMessage = ""
    
    var body: some View {
        ZStack {
            AppColors.background
                .ignoresSafeArea()
            
            ScrollView {
                VStack(spacing: 20) {
                    // Profile Header
                    profileHeader
                    
                    // Stats Card
                    statsCard
                    
                    // Menu Sections
                    menuSection(title: "Tài khoản", items: [
                        MenuItem(icon: "person.circle", title: "Thông tin cá nhân", color: AppColors.primary),
                        MenuItem(icon: "creditcard", title: "Tài khoản ngân hàng", color: AppColors.success, action: { showBankAccountSheet = true }),
                        MenuItem(icon: "arrow.down.circle", title: "Rút tiền", color: AppColors.warning, action: { showWithdrawSheet = true })
                    ])
                    
                    menuSection(title: "Công cụ", items: [
                        MenuItem(icon: "iphone", title: "iPhone Shortcuts", color: AppColors.info, action: { showShortcutsSheet = true }),
                        MenuItem(icon: "link", title: "Chia sẻ mã giới thiệu", color: AppColors.secondary),
                        MenuItem(icon: "qrcode", title: "Quét mã QR", color: AppColors.textPrimary)
                    ])
                    
                    menuSection(title: "Hỗ trợ", items: [
                        MenuItem(icon: "questionmark.circle", title: "Trung tâm trợ giúp", color: AppColors.textSecondary),
                        MenuItem(icon: "doc.text", title: "Điều khoản sử dụng", color: AppColors.textSecondary),
                        MenuItem(icon: "shield", title: "Chính sách bảo mật", color: AppColors.textSecondary)
                    ])
                    
                    // Logout Button
                    Button(action: { showLogoutAlert = true }) {
                        HStack(spacing: 12) {
                            Image(systemName: "rectangle.portrait.and.arrow.right")
                                .font(.system(size: 18))
                            Text("Đăng xuất")
                                .font(.system(size: 16, weight: .medium))
                        }
                        .foregroundColor(AppColors.error)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 16)
                        .background(
                            RoundedRectangle(cornerRadius: 16)
                                .fill(AppColors.cardBackground)
                                .shadow(color: .black.opacity(0.03), radius: 8)
                        )
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 100)
                }
            }
            
            // iPhone Shortcuts Sheet
            if showShortcutsSheet {
                iPhoneShortcutsSheet
            }
            
            // Withdraw Sheet
            if showWithdrawSheet {
                withdrawSheet
            }
            
            // Bank Account Sheet
            if showBankAccountSheet {
                bankAccountSheet
            }
            
            // Logout Alert
            if showLogoutAlert {
                AlertModal(
                    isPresented: $showLogoutAlert,
                    icon: "rectangle.portrait.and.arrow.right",
                    iconColor: AppColors.error,
                    title: "Đăng xuất?",
                    message: "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản không?",
                    primaryButtonTitle: "Đăng xuất",
                    primaryButtonAction: {
                        authManager.logout()
                    },
                    isDestructive: true
                )
            }
            
            // Success Toast
            SuccessToast(message: toastMessage, isPresented: $showSuccessToast)
        }
    }
    
    // MARK: - Profile Header
    private var profileHeader: some View {
        VStack(spacing: 0) {
            // Gradient Background
            ZStack(alignment: .bottom) {
                LinearGradient(
                    colors: [AppColors.primary, AppColors.secondary],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
                .frame(height: 150)
                
                // Avatar
                VStack(spacing: 12) {
                    ZStack {
                        Circle()
                            .fill(Color.white)
                            .frame(width: 90, height: 90)
                            .shadow(color: .black.opacity(0.1), radius: 10)
                        
                        Image(systemName: "person.circle.fill")
                            .font(.system(size: 80))
                            .foregroundColor(AppColors.primary.opacity(0.8))
                    }
                    
                    VStack(spacing: 4) {
                        Text(authManager.currentUser?.fullName ?? "Người dùng")
                            .font(.system(size: 20, weight: .bold))
                            .foregroundColor(.white)
                        
                        Text(authManager.currentUser?.email ?? "")
                            .font(.system(size: 14))
                            .foregroundColor(.white.opacity(0.8))
                    }
                }
                .offset(y: 50)
            }
            
            Spacer()
                .frame(height: 60)
        }
    }
    
    // MARK: - Stats Card
    private var statsCard: some View {
        HStack(spacing: 0) {
            StatColumn(title: "Số dư", value: "1.250.000đ", icon: "dollarsign.circle.fill", color: AppColors.success)
            
            Divider()
                .frame(height: 40)
            
            StatColumn(title: "Đã rút", value: "5.000.000đ", icon: "arrow.down.circle.fill", color: AppColors.info)
            
            Divider()
                .frame(height: 40)
            
            StatColumn(title: "Hạng", value: "Gold", icon: "crown.fill", color: AppColors.warning)
        }
        .padding(.vertical, 16)
        .background(
            RoundedRectangle(cornerRadius: 16)
                .fill(AppColors.cardBackground)
                .shadow(color: .black.opacity(0.05), radius: 10)
        )
        .padding(.horizontal, 16)
    }
    
    // MARK: - Menu Section
    private func menuSection(title: String, items: [MenuItem]) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(title)
                .font(.system(size: 14, weight: .semibold))
                .foregroundColor(AppColors.textMuted)
                .padding(.horizontal, 20)
            
            VStack(spacing: 0) {
                ForEach(items.indices, id: \.self) { index in
                    let item = items[index]
                    Button(action: { item.action?() }) {
                        HStack(spacing: 14) {
                            ZStack {
                                RoundedRectangle(cornerRadius: 10)
                                    .fill(item.color.opacity(0.15))
                                    .frame(width: 40, height: 40)
                                
                                Image(systemName: item.icon)
                                    .font(.system(size: 18))
                                    .foregroundColor(item.color)
                            }
                            
                            Text(item.title)
                                .font(.system(size: 15, weight: .medium))
                                .foregroundColor(AppColors.textPrimary)
                            
                            Spacer()
                            
                            Image(systemName: "chevron.right")
                                .font(.system(size: 14, weight: .medium))
                                .foregroundColor(AppColors.textMuted)
                        }
                        .padding(.horizontal, 16)
                        .padding(.vertical, 14)
                    }
                    
                    if index < items.count - 1 {
                        Divider()
                            .padding(.leading, 70)
                    }
                }
            }
            .background(
                RoundedRectangle(cornerRadius: 16)
                    .fill(AppColors.cardBackground)
                    .shadow(color: .black.opacity(0.03), radius: 8)
            )
            .padding(.horizontal, 16)
        }
    }
    
    // MARK: - iPhone Shortcuts Sheet
    private var iPhoneShortcutsSheet: some View {
        BottomSheetView(
            isPresented: $showShortcutsSheet,
            title: "iPhone Shortcuts",
            subtitle: "Tạo affiliate link nhanh từ iPhone mà không cần mở app",
            icon: "iphone"
        ) {
            VStack(spacing: 16) {
                TokenCard(
                    token: "265ade10-xxxx-xxxx-xxxx-b3e9c192",
                    onRefresh: {
                        toastMessage = "Đã tạo token mới"
                        showSuccessToast = true
                    },
                    onCopy: {
                        UIPasteboard.general.string = "265ade10-xxxx-xxxx-xxxx-b3e9c192"
                        toastMessage = "Đã sao chép token"
                        showSuccessToast = true
                    }
                )
                
                InfoCard(
                    icon: "square.and.arrow.up",
                    title: "Cách sử dụng với iPhone Shortcuts:",
                    items: [
                        ("Tạo Shortcut mới → Get Contents of URL", ""),
                        ("URL:", "https://api.vunven.vn/api/v1/shortcut/generate-link"),
                        ("Method:", "POST"),
                        ("Headers:", "X-API-Token: [token]"),
                        ("Body (JSON):", "{\"url\": \"[link shopee]\"}")
                    ]
                )
                
                DestructiveButton(
                    title: "Hủy token hiện tại",
                    icon: "xmark.circle",
                    action: {
                        showShortcutsSheet = false
                    }
                )
            }
        }
    }
    
    // MARK: - Withdraw Sheet
    private var withdrawSheet: some View {
        BottomSheetView(
            isPresented: $showWithdrawSheet,
            title: "Rút tiền",
            subtitle: "Số dư khả dụng: 1.250.000đ",
            icon: "arrow.down.circle.fill"
        ) {
            VStack(spacing: 16) {
                // Amount Input
                VStack(alignment: .leading, spacing: 8) {
                    Text("Số tiền muốn rút")
                        .font(.system(size: 14, weight: .medium))
                        .foregroundColor(AppColors.textSecondary)
                    
                    HStack {
                        TextField("0", text: .constant(""))
                            .font(.system(size: 24, weight: .bold, design: .rounded))
                            .keyboardType(.numberPad)
                        
                        Text("VNĐ")
                            .font(.system(size: 16, weight: .medium))
                            .foregroundColor(AppColors.textMuted)
                    }
                    .padding(16)
                    .background(
                        RoundedRectangle(cornerRadius: 12)
                            .fill(AppColors.background)
                            .overlay(
                                RoundedRectangle(cornerRadius: 12)
                                    .stroke(AppColors.border, lineWidth: 1)
                            )
                    )
                    
                    // Quick amount buttons
                    HStack(spacing: 8) {
                        ForEach(["100K", "500K", "1M", "Tất cả"], id: \.self) { amount in
                            Button(action: {}) {
                                Text(amount)
                                    .font(.system(size: 13, weight: .medium))
                                    .foregroundColor(AppColors.primary)
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(
                                        RoundedRectangle(cornerRadius: 8)
                                            .fill(AppColors.primary.opacity(0.1))
                                    )
                            }
                        }
                    }
                }
                
                // Bank Account Selection
                VStack(alignment: .leading, spacing: 8) {
                    Text("Tài khoản nhận tiền")
                        .font(.system(size: 14, weight: .medium))
                        .foregroundColor(AppColors.textSecondary)
                    
                    HStack(spacing: 12) {
                        Image(systemName: "building.columns.fill")
                            .font(.system(size: 20))
                            .foregroundColor(AppColors.info)
                        
                        VStack(alignment: .leading, spacing: 2) {
                            Text("Vietcombank")
                                .font(.system(size: 15, weight: .medium))
                                .foregroundColor(AppColors.textPrimary)
                            Text("****1234 - NGUYEN VAN A")
                                .font(.system(size: 13))
                                .foregroundColor(AppColors.textMuted)
                        }
                        
                        Spacer()
                        
                        Image(systemName: "checkmark.circle.fill")
                            .foregroundColor(AppColors.success)
                    }
                    .padding(16)
                    .background(
                        RoundedRectangle(cornerRadius: 12)
                            .fill(AppColors.background)
                            .overlay(
                                RoundedRectangle(cornerRadius: 12)
                                    .stroke(AppColors.success.opacity(0.5), lineWidth: 1.5)
                            )
                    )
                }
                
                PrimaryButton(title: "Xác nhận rút tiền", style: .primary) {
                    showWithdrawSheet = false
                    toastMessage = "Yêu cầu rút tiền đã được gửi"
                    showSuccessToast = true
                }
            }
        }
    }
    
    // MARK: - Bank Account Sheet
    private var bankAccountSheet: some View {
        BottomSheetView(
            isPresented: $showBankAccountSheet,
            title: "Tài khoản ngân hàng",
            subtitle: "Quản lý tài khoản nhận tiền của bạn",
            icon: "creditcard"
        ) {
            VStack(spacing: 16) {
                // Existing accounts
                VStack(spacing: 12) {
                    BankAccountRow(
                        bankName: "Vietcombank",
                        accountNumber: "****1234",
                        accountName: "NGUYEN VAN A",
                        isDefault: true
                    )
                    
                    BankAccountRow(
                        bankName: "Techcombank",
                        accountNumber: "****5678",
                        accountName: "NGUYEN VAN A",
                        isDefault: false
                    )
                }
                
                // Add new button
                Button(action: {}) {
                    HStack(spacing: 8) {
                        Image(systemName: "plus.circle.fill")
                            .font(.system(size: 18))
                        Text("Thêm tài khoản mới")
                            .font(.system(size: 15, weight: .medium))
                    }
                    .foregroundColor(AppColors.primary)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .background(
                        RoundedRectangle(cornerRadius: 12)
                            .stroke(AppColors.primary, style: StrokeStyle(lineWidth: 1.5, dash: [5]))
                    )
                }
            }
        }
    }
}

// MARK: - Supporting Views
struct MenuItem {
    let icon: String
    let title: String
    let color: Color
    var action: (() -> Void)? = nil
}

struct StatColumn: View {
    let title: String
    let value: String
    let icon: String
    let color: Color
    
    var body: some View {
        VStack(spacing: 6) {
            Image(systemName: icon)
                .font(.system(size: 20))
                .foregroundColor(color)
            
            Text(value)
                .font(.system(size: 14, weight: .bold))
                .foregroundColor(AppColors.textPrimary)
            
            Text(title)
                .font(.system(size: 12))
                .foregroundColor(AppColors.textMuted)
        }
        .frame(maxWidth: .infinity)
    }
}

struct BankAccountRow: View {
    let bankName: String
    let accountNumber: String
    let accountName: String
    let isDefault: Bool
    
    var body: some View {
        HStack(spacing: 12) {
            ZStack {
                RoundedRectangle(cornerRadius: 10)
                    .fill(AppColors.info.opacity(0.15))
                    .frame(width: 44, height: 44)
                
                Image(systemName: "building.columns.fill")
                    .font(.system(size: 18))
                    .foregroundColor(AppColors.info)
            }
            
            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 6) {
                    Text(bankName)
                        .font(.system(size: 15, weight: .medium))
                        .foregroundColor(AppColors.textPrimary)
                    
                    if isDefault {
                        Text("Mặc định")
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundColor(.white)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(
                                Capsule()
                                    .fill(AppColors.success)
                            )
                    }
                }
                
                Text("\(accountNumber) - \(accountName)")
                    .font(.system(size: 13))
                    .foregroundColor(AppColors.textMuted)
            }
            
            Spacer()
            
            Button(action: {}) {
                Image(systemName: "ellipsis")
                    .font(.system(size: 16, weight: .medium))
                    .foregroundColor(AppColors.textMuted)
                    .frame(width: 32, height: 32)
            }
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 12)
                .fill(AppColors.background)
                .overlay(
                    RoundedRectangle(cornerRadius: 12)
                        .stroke(isDefault ? AppColors.success.opacity(0.3) : AppColors.border, lineWidth: 1)
                )
        )
    }
}

#Preview {
    ProfileView()
        .environmentObject(AuthManager.shared)
}
