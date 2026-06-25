import SwiftUI

extension Color {
    static let dailyBackground = Color(red: 0.98, green: 0.97, blue: 0.94)
    static let dailyCard = Color(.secondarySystemBackground)
    static let dailyGreen = Color(red: 0.25, green: 0.62, blue: 0.42)
    static let dailyOrange = Color(red: 0.95, green: 0.55, blue: 0.25)
    static let dailyRed = Color(red: 0.86, green: 0.32, blue: 0.30)
    static let dailyGray = Color(red: 0.62, green: 0.64, blue: 0.64)
}

extension View {
    func softCard() -> some View {
        padding(16)
            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
            .shadow(color: .black.opacity(0.06), radius: 14, x: 0, y: 8)
    }
}
