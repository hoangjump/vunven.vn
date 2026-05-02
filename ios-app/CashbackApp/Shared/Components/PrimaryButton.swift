//
//  PrimaryButton.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import SwiftUI

struct PrimaryButton: View {
    let title: String
    let action: () -> Void
    var isLoading: Bool = false
    var isDisabled: Bool = false
    var style: ButtonStyle = .primary
    
    enum ButtonStyle {
        case primary
        case secondary
        case outline
    }
    
    var body: some View {
        Button(action: action) {
            ZStack {
                if isLoading {
                    ProgressView()
                        .progressViewStyle(CircularProgressViewStyle(tint: style == .outline ? AppColors.primary : .white))
                } else {
                    Text(title)
                        .font(.system(size: 16, weight: .semibold))
                }
            }
            .frame(maxWidth: .infinity)
            .frame(height: Constants.buttonHeight)
            .background(backgroundView)
            .foregroundColor(foregroundColor)
            .cornerRadius(Constants.cornerRadius)
            .overlay(
                RoundedRectangle(cornerRadius: Constants.cornerRadius)
                    .stroke(style == .outline ? AppColors.primary : Color.clear, lineWidth: 1.5)
            )
        }
        .disabled(isDisabled || isLoading)
        .shadow(
            color: style == .primary && !isDisabled ? AppColors.primary.opacity(0.3) : Color.clear,
            radius: 8,
            x: 0,
            y: 4
        )
    }
    
    @ViewBuilder
    private var backgroundView: some View {
        if isDisabled || isLoading {
            Color.gray.opacity(0.3)
        } else {
            switch style {
            case .primary:
                AppColors.primaryGradient
            case .secondary:
                AppColors.secondary
            case .outline:
                Color.white
            }
        }
    }
    
    private var foregroundColor: Color {
        if isDisabled {
            return AppColors.textMuted
        }
        switch style {
        case .primary, .secondary:
            return .white
        case .outline:
            return AppColors.primary
        }
    }
}

// MARK: - Social Button
struct SocialLoginButton: View {
    let title: String
    let icon: String
    let iconColor: Color
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            HStack(spacing: 12) {
                Image(systemName: icon)
                    .font(.system(size: 20))
                    .foregroundColor(iconColor)
                
                Text(title)
                    .font(.system(size: 14, weight: .medium))
                    .foregroundColor(AppColors.textPrimary)
            }
            .frame(maxWidth: .infinity)
            .frame(height: 48)
            .background(Color.white)
            .cornerRadius(Constants.cornerRadius)
            .overlay(
                RoundedRectangle(cornerRadius: Constants.cornerRadius)
                    .stroke(AppColors.border, lineWidth: 1)
            )
        }
    }
}

#Preview {
    VStack(spacing: 16) {
        PrimaryButton(title: "Đăng nhập", action: {})
        PrimaryButton(title: "Đang xử lý...", action: {}, isLoading: true)
        PrimaryButton(title: "Vô hiệu hóa", action: {}, isDisabled: true)
        PrimaryButton(title: "Đăng ký", action: {}, style: .outline)
        PrimaryButton(title: "Xác nhận", action: {}, style: .secondary)
        
        HStack(spacing: 12) {
            SocialLoginButton(title: "Google", icon: "g.circle.fill", iconColor: .red, action: {})
            SocialLoginButton(title: "Facebook", icon: "f.circle.fill", iconColor: .blue, action: {})
        }
    }
    .padding()
    .background(AppColors.background)
}