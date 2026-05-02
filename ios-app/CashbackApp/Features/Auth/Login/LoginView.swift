//
//  LoginView.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import SwiftUI

struct LoginView: View {
    // MARK: - Properties
    @StateObject private var viewModel = LoginViewModel()
    @FocusState private var focusedField: Field?
    @State private var showRegister = false
    @State private var showForgotPassword = false
    
    enum Field {
        case email
        case password
    }
    
    // MARK: - Body
    var body: some View {
        ZStack {
            // Background
            AppColors.background
                .ignoresSafeArea()
            
            ScrollView(showsIndicators: false) {
                VStack(spacing: 0) {
                    // Header with gradient
                    headerSection
                    
                    // Form card
                    formCard
                        .padding(.horizontal, 20)
                        .offset(y: -40)
                }
            }
            .ignoresSafeArea(edges: .top)
        }
        .alert("Lỗi", isPresented: $viewModel.showError) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(viewModel.errorMessage)
        }
        .onChange(of: viewModel.isLoggedIn) { _, newValue in
            if newValue {
                // Navigate to dashboard - handled by RootView
            }
        }
    }
    
    // MARK: - Header Section
    private var headerSection: some View {
        ZStack {
            // Gradient background
            LinearGradient(
                colors: [Color(hex: "FF6B4A"), Color(hex: "EE4D2D")],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .frame(height: 280)
            
            // Wave shape at bottom
            VStack {
                Spacer()
                WaveShape()
                    .fill(AppColors.background)
                    .frame(height: 50)
            }
            
            // Logo and title
            VStack(spacing: 16) {
                // App icon
                ZStack {
                    Circle()
                        .fill(Color.white)
                        .frame(width: 80, height: 80)
                        .shadow(color: Color.black.opacity(0.1), radius: 10, x: 0, y: 5)
                    
                    Image(systemName: "dollarsign.circle.fill")
                        .font(.system(size: 50))
                        .foregroundStyle(
                            LinearGradient(
                                colors: [Color(hex: "FF6B4A"), Color(hex: "EE4D2D")],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                }
                
                VStack(spacing: 4) {
                    Text(Constants.appName)
                        .font(.system(size: 28, weight: .bold))
                        .foregroundColor(.white)
                    
                    Text("Mua sắm thông minh, hoàn tiền tối đa")
                        .font(.subheadline)
                        .foregroundColor(.white.opacity(0.9))
                }
            }
            .padding(.top, 40)
        }
    }
    
    // MARK: - Form Card
    private var formCard: some View {
        VStack(spacing: 24) {
            // Form title
            VStack(spacing: 8) {
                Text("Đăng nhập")
                    .font(.system(size: 24, weight: .bold))
                    .foregroundColor(AppColors.textPrimary)
                
                Text("Chào mừng bạn quay trở lại!")
                    .font(.subheadline)
                    .foregroundColor(AppColors.textSecondary)
            }
            
            // Form fields
            VStack(spacing: 16) {
                CustomTextField(
                    title: "",
                    text: $viewModel.email,
                    placeholder: "Email hoặc số điện thoại",
                    keyboardType: .emailAddress,
                    icon: "envelope"
                )
                .focused($focusedField, equals: .email)
                .submitLabel(.next)
                .onSubmit {
                    focusedField = .password
                }
                
                CustomTextField(
                    title: "",
                    text: $viewModel.password,
                    placeholder: "Mật khẩu",
                    isSecure: true,
                    icon: "lock"
                )
                .focused($focusedField, equals: .password)
                .submitLabel(.go)
                .onSubmit {
                    focusedField = nil
                    Task { await viewModel.login() }
                }
            }
            
            // Forgot password
            HStack {
                Spacer()
                Button(action: { showForgotPassword = true }) {
                    Text("Quên mật khẩu?")
                        .font(.subheadline)
                        .fontWeight(.medium)
                        .foregroundColor(AppColors.primary)
                }
            }
            
            // Login button
            PrimaryButton(
                title: "Đăng nhập",
                action: {
                    focusedField = nil
                    Task { await viewModel.login() }
                },
                isLoading: viewModel.isLoading
            )
            
            // Divider
            HStack(spacing: 16) {
                Rectangle()
                    .fill(AppColors.border)
                    .frame(height: 1)
                
                Text("HOẶC")
                    .font(.caption)
                    .fontWeight(.medium)
                    .foregroundColor(AppColors.textMuted)
                
                Rectangle()
                    .fill(AppColors.border)
                    .frame(height: 1)
            }
            
            // Social login
            VStack(spacing: 12) {
                SocialLoginButton(
                    title: "Tiếp tục với Google",
                    icon: "g.circle.fill",
                    iconColor: Color(hex: "DB4437"),
                    action: { /* Google login */ }
                )
                
                SocialLoginButton(
                    title: "Tiếp tục với Facebook",
                    icon: "f.circle.fill",
                    iconColor: Color(hex: "1877F2"),
                    action: { /* Facebook login */ }
                )
                
                SocialLoginButton(
                    title: "Tiếp tục với Apple",
                    icon: "apple.logo",
                    iconColor: .black,
                    action: { /* Apple login */ }
                )
            }
            
            // Register link
            HStack(spacing: 4) {
                Text("Chưa có tài khoản?")
                    .font(.subheadline)
                    .foregroundColor(AppColors.textSecondary)
                
                Button(action: { showRegister = true }) {
                    Text("Đăng ký ngay")
                        .font(.subheadline)
                        .fontWeight(.semibold)
                        .foregroundColor(AppColors.primary)
                }
            }
            .padding(.top, 8)
        }
        .padding(24)
        .background(
            RoundedRectangle(cornerRadius: 20)
                .fill(Color.white)
                .shadow(color: Color.black.opacity(0.08), radius: 20, x: 0, y: 10)
        )
    }
}

// MARK: - Wave Shape
struct WaveShape: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        
        path.move(to: CGPoint(x: 0, y: rect.height))
        path.addLine(to: CGPoint(x: 0, y: rect.height * 0.5))
        
        // First curve
        path.addQuadCurve(
            to: CGPoint(x: rect.width * 0.5, y: rect.height * 0.3),
            control: CGPoint(x: rect.width * 0.25, y: rect.height * 0.7)
        )
        
        // Second curve
        path.addQuadCurve(
            to: CGPoint(x: rect.width, y: rect.height * 0.5),
            control: CGPoint(x: rect.width * 0.75, y: 0)
        )
        
        path.addLine(to: CGPoint(x: rect.width, y: rect.height))
        path.closeSubpath()
        
        return path
    }
}

#Preview {
    LoginView()
}