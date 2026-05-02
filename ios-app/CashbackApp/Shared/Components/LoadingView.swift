//
//  LoadingView.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import SwiftUI

struct LoadingView: View {
    var message: String? = nil
    @State private var isAnimating = false
    
    var body: some View {
        VStack(spacing: 24) {
            // Animated logo
            ZStack {
                Circle()
                    .stroke(AppColors.primary.opacity(0.2), lineWidth: 4)
                    .frame(width: 60, height: 60)
                
                Circle()
                    .trim(from: 0, to: 0.7)
                    .stroke(
                        AngularGradient(
                            colors: [AppColors.primary, AppColors.primaryLight],
                            center: .center
                        ),
                        style: StrokeStyle(lineWidth: 4, lineCap: .round)
                    )
                    .frame(width: 60, height: 60)
                    .rotationEffect(.degrees(isAnimating ? 360 : 0))
                    .animation(.linear(duration: 1).repeatForever(autoreverses: false), value: isAnimating)
                
                Image(systemName: "dollarsign")
                    .font(.system(size: 24, weight: .bold))
                    .foregroundColor(AppColors.primary)
            }
            
            if let message = message {
                Text(message)
                    .font(.subheadline)
                    .foregroundColor(AppColors.textSecondary)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AppColors.background)
        .onAppear {
            isAnimating = true
        }
    }
}

#Preview {
    LoadingView(message: "Đang tải...")
}