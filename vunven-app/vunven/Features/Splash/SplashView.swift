import SwiftUI

struct SplashView: View {
    @State private var logoOpacity = 0.0
    @State private var logoScale = 0.8

    var body: some View {
        ZStack {
            Color.white
                .ignoresSafeArea()

            Image(Config.logoAssetName)
                .resizable()
                .scaledToFit()
                .frame(width: 180)
                .opacity(logoOpacity)
                .scaleEffect(logoScale)
        }
        .onAppear {
            withAnimation(.easeOut(duration: 0.5)) {
                logoOpacity = 1.0
                logoScale = 1.0
            }
        }
    }
}

#Preview {
    SplashView()
}
