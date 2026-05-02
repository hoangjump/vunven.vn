//
//  ErrorView.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import SwiftUI

struct ErrorView: View {
    let error: Error
    let retryAction: () -> Void
    
    var body: some View {
        VStack(spacing: 24) {
            // Error icon
            ZStack {
                Circle()
                    .fill(AppColors.error.opacity(0.1))
                    .frame(width: 100, height: 100)
                
                Image(systemName: "wifi.exclamationmark")
                    .font(.system(size: 40))
                    .foregroundColor(AppColors.error)
            }
            
            VStack(spacing: 12) {
                Text("Oops! Có lỗi xảy ra")
                    .font(.system(size: 20, weight: .bold))
                    .foregroundColor(AppColors.textPrimary)
                
                Text(error.localizedDescription)
                    .font(.subheadline)
                    .foregroundColor(AppColors.textSecondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 32)
            }
            
            PrimaryButton(title: "Thử lại", action: retryAction)
                .frame(width: 160)
        }
        .padding(32)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AppColors.background)
    }
}

#Preview {
    ErrorView(
        error: APIError.noInternet,
        retryAction: {}
    )
}