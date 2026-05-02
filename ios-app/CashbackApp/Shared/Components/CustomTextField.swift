//
//  CustomTextField.swift
//  CashbackApp
//
//  Created on 8/2/2026.
//

import SwiftUI

struct CustomTextField: View {
    let title: String
    @Binding var text: String
    var placeholder: String
    var keyboardType: UIKeyboardType = .default
    var isSecure: Bool = false
    var error: String? = nil
    var icon: String? = nil
    
    @State private var isPasswordVisible = false
    @FocusState private var isFocused: Bool
    
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            // Title label
            if !title.isEmpty {
                Text(title)
                    .font(.subheadline)
                    .fontWeight(.medium)
                    .foregroundColor(AppColors.textPrimary)
            }
            
            // Text field container
            HStack(spacing: 12) {
                // Leading icon
                if let icon = icon {
                    Image(systemName: icon)
                        .font(.system(size: 18))
                        .foregroundColor(isFocused ? AppColors.primary : AppColors.textMuted)
                        .frame(width: 24)
                }
                
                // Text field
                if isSecure && !isPasswordVisible {
                    SecureField(placeholder, text: $text)
                        .font(.body)
                        .focused($isFocused)
                } else {
                    TextField(placeholder, text: $text)
                        .font(.body)
                        .keyboardType(keyboardType)
                        .autocapitalization(.none)
                        .disableAutocorrection(true)
                        .focused($isFocused)
                }
                
                // Password toggle
                if isSecure {
                    Button(action: { isPasswordVisible.toggle() }) {
                        Image(systemName: isPasswordVisible ? "eye.slash.fill" : "eye.fill")
                            .font(.system(size: 18))
                            .foregroundColor(AppColors.textMuted)
                    }
                }
                
                // Clear button
                if !text.isEmpty && !isSecure {
                    Button(action: { text = "" }) {
                        Image(systemName: "xmark.circle.fill")
                            .font(.system(size: 18))
                            .foregroundColor(AppColors.textMuted)
                    }
                }
            }
            .padding(.horizontal, 16)
            .frame(height: Constants.textFieldHeight)
            .background(
                RoundedRectangle(cornerRadius: Constants.cornerRadius)
                    .fill(Color.white)
            )
            .overlay(
                RoundedRectangle(cornerRadius: Constants.cornerRadius)
                    .stroke(
                        error != nil ? AppColors.error :
                            (isFocused ? AppColors.borderFocused : AppColors.border),
                        lineWidth: isFocused ? 1.5 : 1
                    )
            )
            .animation(.easeInOut(duration: 0.2), value: isFocused)
            
            // Error message
            if let error = error {
                HStack(spacing: 4) {
                    Image(systemName: "exclamationmark.circle.fill")
                        .font(.caption)
                    Text(error)
                        .font(.caption)
                }
                .foregroundColor(AppColors.error)
            }
        }
    }
}

#Preview {
    VStack(spacing: 20) {
        CustomTextField(
            title: "Email",
            text: .constant(""),
            placeholder: "Nhập email của bạn",
            keyboardType: .emailAddress,
            icon: "envelope"
        )
        
        CustomTextField(
            title: "Mật khẩu",
            text: .constant("password123"),
            placeholder: "Nhập mật khẩu",
            isSecure: true,
            icon: "lock"
        )
        
        CustomTextField(
            title: "Email",
            text: .constant("invalid"),
            placeholder: "Nhập email",
            error: "Email không hợp lệ",
            icon: "envelope"
        )
    }
    .padding()
    .background(AppColors.background)
}