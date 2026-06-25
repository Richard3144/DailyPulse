import SwiftUI

struct HabitCard: View {
    let habit: Habit
    let isCompleted: Bool
    let onToggle: () -> Void

    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: habit.icon)
                .font(.title3)
                .frame(width: 44, height: 44)
                .foregroundStyle(isCompleted ? .white : .dailyGreen)
                .background(isCompleted ? Color.dailyGreen : Color.dailyGreen.opacity(0.12), in: Circle())

            VStack(alignment: .leading, spacing: 6) {
                Text(habit.title)
                    .font(.headline)
                HStack(spacing: 8) {
                    Text(habit.difficulty.rawValue)
                    Text("+\(habit.points)")
                }
                .font(.caption.weight(.semibold))
                .foregroundStyle(.secondary)
            }

            Spacer()

            Button(action: onToggle) {
                Label(isCompleted ? "已完成" : "完成打卡", systemImage: isCompleted ? "checkmark.circle.fill" : "circle")
                    .labelStyle(.iconOnly)
                    .font(.title2)
                    .foregroundStyle(isCompleted ? .dailyGreen : .secondary)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(isCompleted ? "撤销 \(habit.title)" : "完成 \(habit.title)")
        }
        .padding(14)
        .background(Color.dailyCard, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .stroke(isCompleted ? Color.dailyGreen.opacity(0.35) : Color.clear, lineWidth: 1)
        }
    }
}
