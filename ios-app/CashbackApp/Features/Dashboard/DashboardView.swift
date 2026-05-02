//
//  DashboardView.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import SwiftUI

struct DashboardView: View {
    // MARK: - Properties
    @StateObject private var viewModel = DashboardViewModel()
    @EnvironmentObject var authManager: AuthManager
    
    // MARK: - Body
    var body: some View {
        ZStack {
            AppColors.background
                .ignoresSafeArea()
            
            if viewModel.isLoading && viewModel.user == nil {
                LoadingView(message: "Đang tải...")
            } else if let error = viewModel.error, viewModel.user == nil {
                ErrorView(error: error) {
                    Task { await viewModel.loadData() }
                }
            } else {
                ScrollView(showsIndicators: false) {
                    VStack(spacing: 0) {
                        // Header with gradient
                        headerSection
                        
                        // Content
                        VStack(spacing: 20) {
                            balanceCard
                                .offset(y: -60)
                            
                            quickActionsSection
                                .offset(y: -40)
                            
                            recentTransactionsSection
                                .offset(y: -20)
                        }
                        .padding(.horizontal, 16)
                    }
                }
                .ignoresSafeArea(edges: .top)
                .refreshable {
                    await viewModel.loadData()
                }
            }
        }
        .task {
            await viewModel.loadData()
        }
    }
    
    // MARK: - Header Section
    private var headerSection: some View {
        ZStack(alignment: .top) {
            // Gradient background
            LinearGradient(
                colors: [Color(hex: "FF6B4A"), Color(hex: "EE4D2D")],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .frame(height: 200)
            
            VStack(spacing: 0) {
                // Top bar
                HStack {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Xin chào 👋")
                            .font(.subheadline)
                            .foregroundColor(.white.opacity(0.9))
                        
                        Text(viewModel.user?.displayName ?? "Người dùng")
                            .font(.system(size: 20, weight: .bold))
                            .foregroundColor(.white)
                    }
                    
                    Spacer()
                    
                    // Notification & Settings
                    HStack(spacing: 16) {
                        Button(action: {}) {
                            ZStack(alignment: .topTrailing) {
                                Image(systemName: "bell.fill")
                                    .font(.system(size: 22))
                                    .foregroundColor(.white)
                                
                                // Badge
                                Circle()
                                    .fill(Color.yellow)
                                    .frame(width: 10, height: 10)
                                    .offset(x: 2, y: -2)
                            }
                        }
                        
                        Button(action: {
                            Task { await viewModel.logout() }
                        }) {
                            Image(systemName: "rectangle.portrait.and.arrow.right")
                                .font(.system(size: 20))
                                .foregroundColor(.white)
                        }
                    }
                }
                .padding(.horizontal, 20)
                .padding(.top, 60)
            }
        }
    }
    
    // MARK: - Balance Card
    private var balanceCard: some View {
        VStack(spacing: 0) {
            // Main balance
            VStack(spacing: 16) {
                HStack {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Số dư khả dụng")
                            .font(.subheadline)
                            .foregroundColor(AppColors.textSecondary)
                        
                        Text((viewModel.balance?.availableBalance ?? 0).formattedVND)
                            .font(.system(size: 32, weight: .bold))
                            .foregroundColor(AppColors.primary)
                    }
                    
                    Spacer()
                    
                    // Withdraw button
                    Button(action: {}) {
                        HStack(spacing: 6) {
                            Image(systemName: "arrow.up.circle.fill")
                                .font(.system(size: 18))
                            Text("Rút tiền")
                                .font(.system(size: 14, weight: .semibold))
                        }
                        .foregroundColor(.white)
                        .padding(.horizontal, 16)
                        .padding(.vertical, 10)
                        .background(AppColors.primaryGradient)
                        .cornerRadius(20)
                    }
                }
                
                // Stats row
                HStack(spacing: 0) {
                    StatItem(
                        title: "Đang xử lý",
                        value: (viewModel.balance?.pendingBalance ?? 0).formattedVND,
                        color: AppColors.pending
                    )
                    
                    Divider()
                        .frame(height: 40)
                    
                    StatItem(
                        title: "Tổng nhận",
                        value: (viewModel.balance?.totalEarned ?? 0).formattedVND,
                        color: AppColors.success
                    )
                    
                    Divider()
                        .frame(height: 40)
                    
                    StatItem(
                        title: "Đã rút",
                        value: (viewModel.balance?.totalWithdrawn ?? 0).formattedVND,
                        color: AppColors.textPrimary
                    )
                }
            }
            .padding(20)
        }
        .background(
            RoundedRectangle(cornerRadius: 16)
                .fill(Color.white)
                .shadow(color: Color.black.opacity(0.08), radius: 16, x: 0, y: 8)
        )
    }
    
    // MARK: - Quick Actions
    private var quickActionsSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("Tạo link kiếm tiền")
                .font(.system(size: 18, weight: .bold))
                .foregroundColor(AppColors.textPrimary)
            
            HStack(spacing: 12) {
                QuickActionCard(
                    icon: "cart.fill",
                    title: "Shopee",
                    subtitle: "Hoàn 3-10%",
                    gradient: [Color(hex: "FF5722"), Color(hex: "FF9800")],
                    action: {}
                )
                
                QuickActionCard(
                    icon: "play.circle.fill",
                    title: "TikTok",
                    subtitle: "Hoàn 3-8%",
                    gradient: [Color(hex: "000000"), Color(hex: "333333")],
                    action: {}
                )
                
                QuickActionCard(
                    icon: "bag.fill",
                    title: "Lazada",
                    subtitle: "Hoàn 2-8%",
                    gradient: [Color(hex: "0F1E82"), Color(hex: "2962FF")],
                    action: {}
                )
                
                QuickActionCard(
                    icon: "person.2.fill",
                    title: "Giới thiệu",
                    subtitle: "+50K/người",
                    gradient: [Color(hex: "26AA99"), Color(hex: "4CAF50")],
                    action: {}
                )
            }
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 16)
                .fill(Color.white)
                .shadow(color: Color.black.opacity(0.05), radius: 10, x: 0, y: 4)
        )
    }
    
    // MARK: - Recent Transactions
    private var recentTransactionsSection: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Text("Giao dịch gần đây")
                    .font(.system(size: 18, weight: .bold))
                    .foregroundColor(AppColors.textPrimary)
                
                Spacer()
                
                Button(action: {}) {
                    HStack(spacing: 4) {
                        Text("Xem tất cả")
                            .font(.subheadline)
                        Image(systemName: "chevron.right")
                            .font(.caption)
                    }
                    .foregroundColor(AppColors.primary)
                }
            }
            
            if viewModel.transactions.isEmpty {
                EmptyTransactionsView()
            } else {
                VStack(spacing: 12) {
                    ForEach(viewModel.transactions.prefix(5)) { transaction in
                        TransactionRow(transaction: transaction)
                    }
                }
            }
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 16)
                .fill(Color.white)
                .shadow(color: Color.black.opacity(0.05), radius: 10, x: 0, y: 4)
        )
    }
}

// MARK: - Stat Item
struct StatItem: View {
    let title: String
    let value: String
    let color: Color
    
    var body: some View {
        VStack(spacing: 4) {
            Text(value)
                .font(.system(size: 14, weight: .bold))
                .foregroundColor(color)
            
            Text(title)
                .font(.caption)
                .foregroundColor(AppColors.textMuted)
        }
        .frame(maxWidth: .infinity)
    }
}

// MARK: - Quick Action Card
struct QuickActionCard: View {
    let icon: String
    let title: String
    let subtitle: String
    let gradient: [Color]
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            VStack(spacing: 8) {
                ZStack {
                    Circle()
                        .fill(
                            LinearGradient(
                                colors: gradient,
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        .frame(width: 44, height: 44)
                    
                    Image(systemName: icon)
                        .font(.system(size: 20))
                        .foregroundColor(.white)
                }
                
                Text(title)
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundColor(AppColors.textPrimary)
                
                Text(subtitle)
                    .font(.system(size: 10))
                    .foregroundColor(AppColors.textMuted)
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
    }
}

// MARK: - Empty Transactions View
struct EmptyTransactionsView: View {
    var body: some View {
        VStack(spacing: 16) {
            ZStack {
                Circle()
                    .fill(AppColors.background)
                    .frame(width: 80, height: 80)
                
                Image(systemName: "cart.badge.plus")
                    .font(.system(size: 36))
                    .foregroundColor(AppColors.primary)
            }
            
            VStack(spacing: 8) {
                Text("Chưa có giao dịch")
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundColor(AppColors.textPrimary)
                
                Text("Tạo link mua sắm để bắt đầu kiếm tiền hoàn!")
                    .font(.subheadline)
                    .foregroundColor(AppColors.textSecondary)
                    .multilineTextAlignment(.center)
            }
            
            PrimaryButton(title: "Tạo link ngay", action: {})
                .frame(width: 160)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 32)
    }
}

// MARK: - Transaction Row
struct TransactionRow: View {
    let transaction: Transaction
    
    var body: some View {
        HStack(spacing: 12) {
            // Merchant logo
            ZStack {
                RoundedRectangle(cornerRadius: 10)
                    .fill(AppColors.background)
                    .frame(width: 48, height: 48)
                
                AsyncImage(url: URL(string: transaction.merchant.logoUrl ?? "")) { image in
                    image
                        .resizable()
                        .aspectRatio(contentMode: .fit)
                } placeholder: {
                    Image(systemName: "storefront")
                        .font(.system(size: 20))
                        .foregroundColor(AppColors.textMuted)
                }
                .frame(width: 32, height: 32)
            }
            
            VStack(alignment: .leading, spacing: 4) {
                Text(transaction.merchant.merchantName)
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundColor(AppColors.textPrimary)
                
                Text("Đơn hàng: \(transaction.orderAmount.formattedVND)")
                    .font(.caption)
                    .foregroundColor(AppColors.textMuted)
            }
            
            Spacer()
            
            VStack(alignment: .trailing, spacing: 4) {
                Text("+\(transaction.cashbackAmount.formattedVND)")
                    .font(.system(size: 14, weight: .bold))
                    .foregroundColor(AppColors.success)
                
                StatusBadge(status: transaction.status)
            }
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 12)
                .fill(AppColors.background)
        )
    }
}

// MARK: - Status Badge
struct StatusBadge: View {
    let status: TransactionStatus
    
    var body: some View {
        Text(status.displayName)
            .font(.system(size: 10, weight: .medium))
            .foregroundColor(statusColor)
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .background(
                Capsule()
                    .fill(statusColor.opacity(0.15))
            )
    }
    
    private var statusColor: Color {
        switch status {
        case .pending:
            return AppColors.pending
        case .confirmed, .approved:
            return AppColors.success
        case .paid:
            return Color(hex: "4CAF50")
        case .rejected:
            return AppColors.error
        }
    }
}

#Preview {
    DashboardView()
        .environmentObject(AuthManager.shared)
}