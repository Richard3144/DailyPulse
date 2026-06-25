import SwiftUI

struct CalendarDayCell: View {
    let day: Int?
    let status: CalendarColorStatus
    let isSelected: Bool

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(background)
                .overlay {
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .stroke(isSelected ? Color.primary.opacity(0.35) : .clear, lineWidth: 1.5)
                }

            if let day {
                Text("\(day)")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(foreground)
            }
        }
        .aspectRatio(1, contentMode: .fit)
    }

    private var background: Color {
        guard day != nil else { return .clear }
        switch status {
        case .full:
            return .dailyGreen
        case .partial:
            return .dailyOrange.opacity(0.85)
        case .missed:
            return .dailyRed.opacity(0.78)
        case .future:
            return .dailyGray.opacity(0.18)
        case .none:
            return Color(.tertiarySystemBackground)
        }
    }

    private var foreground: Color {
        switch status {
        case .full, .partial, .missed:
            return .white
        case .future:
            return .secondary
        case .none:
            return .primary
        }
    }
}
