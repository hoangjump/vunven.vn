//
//  CashbackApp.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import SwiftUI

@main
struct CashbackApp: App {
    // MARK: - Properties
    @StateObject private var authManager = AuthManager.shared
    @StateObject private var networkMonitor = NetworkMonitor.shared
    
    // MARK: - Body
    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(authManager)
                .environmentObject(networkMonitor)
        }
    }
}

// MARK: - Root View
struct RootView: View {
    @EnvironmentObject var authManager: AuthManager
    
    var body: some View {
        if authManager.isAuthenticated {
            MainTabView()
        } else {
            LoginView()
        }
    }
}

// MARK: - Main Tab View
struct MainTabView: View {
    @State private var selectedTab = 0
    
    init() {
        // Customize tab bar appearance
        let appearance = UITabBarAppearance()
        appearance.configureWithOpaqueBackground()
        appearance.backgroundColor = .white
        
        // Selected item color
        appearance.stackedLayoutAppearance.selected.iconColor = UIColor(AppColors.primary)
        appearance.stackedLayoutAppearance.selected.titleTextAttributes = [
            .foregroundColor: UIColor(AppColors.primary)
        ]
        
        // Unselected item color
        appearance.stackedLayoutAppearance.normal.iconColor = UIColor(AppColors.textMuted)
        appearance.stackedLayoutAppearance.normal.titleTextAttributes = [
            .foregroundColor: UIColor(AppColors.textMuted)
        ]
        
        UITabBar.appearance().standardAppearance = appearance
        UITabBar.appearance().scrollEdgeAppearance = appearance
    }
    
    var body: some View {
        TabView(selection: $selectedTab) {
            DashboardView()
                .environmentObject(AuthManager.shared)
                .tabItem {
                    Image(systemName: selectedTab == 0 ? "house.fill" : "house")
                    Text("Trang chủ")
                }
                .tag(0)
            
            TransactionsPlaceholderView()
                .tabItem {
                    Image(systemName: selectedTab == 1 ? "list.bullet.rectangle.fill" : "list.bullet.rectangle")
                    Text("Giao dịch")
                }
                .tag(1)
            
            LinkGeneratorPlaceholderView()
                .tabItem {
                    Image(systemName: "link.circle.fill")
                    Text("Tạo link")
                }
                .tag(2)
            
            NotificationsPlaceholderView()
                .tabItem {
                    Image(systemName: selectedTab == 3 ? "bell.fill" : "bell")
                    Text("Thông báo")
                }
                .tag(3)
            
            ProfileView()
                .environmentObject(AuthManager.shared)
                .tabItem {
                    Image(systemName: selectedTab == 4 ? "person.fill" : "person")
                    Text("Cá nhân")
                }
                .tag(4)
        }
        .tint(AppColors.primary)
    }
}

// MARK: - Placeholder Views
struct TransactionsPlaceholderView: View {
    var body: some View {
        PlaceholderTabView(
            icon: "list.bullet.rectangle",
            title: "Giao dịch",
            subtitle: "Xem lịch sử giao dịch cashback"
        )
    }
}

struct LinkGeneratorPlaceholderView: View {
    var body: some View {
        PlaceholderTabView(
            icon: "link.circle.fill",
            title: "Tạo link",
            subtitle: "Tạo link kiếm tiền từ Shopee, TikTok, Lazada"
        )
    }
}

struct NotificationsPlaceholderView: View {
    var body: some View {
        PlaceholderTabView(
            icon: "bell.fill",
            title: "Thông báo",
            subtitle: "Cập nhật trạng thái đơn hàng và cashback"
        )
    }
}

struct ProfilePlaceholderView: View {
    var body: some View {
        PlaceholderTabView(
            icon: "person.fill",
            title: "Cá nhân",
            subtitle: "Quản lý tài khoản và cài đặt"
        )
    }
}

struct PlaceholderTabView: View {
    let icon: String
    let title: String
    let subtitle: String
    
    var body: some View {
        ZStack {
            AppColors.background
                .ignoresSafeArea()
            
            VStack(spacing: 20) {
                ZStack {
                    Circle()
                        .fill(AppColors.primary.opacity(0.1))
                        .frame(width: 100, height: 100)
                    
                    Image(systemName: icon)
                        .font(.system(size: 40))
                        .foregroundColor(AppColors.primary)
                }
                
                VStack(spacing: 8) {
                    Text(title)
                        .font(.system(size: 24, weight: .bold))
                        .foregroundColor(AppColors.textPrimary)
                    
                    Text(subtitle)
                        .font(.subheadline)
                        .foregroundColor(AppColors.textSecondary)
                        .multilineTextAlignment(.center)
                }
                
                Text("🚧 Đang phát triển")
                    .font(.caption)
                    .foregroundColor(AppColors.textMuted)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 8)
                    .background(
                        Capsule()
                            .fill(AppColors.warning.opacity(0.2))
                    )
            }
            .padding()
        }
    }
}