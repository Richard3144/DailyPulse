import Foundation

enum HabitDifficulty: String, CaseIterable, Codable, Identifiable {
    case easy = "简单"
    case medium = "中等"
    case challenge = "挑战"

    var id: String { rawValue }

    var defaultPoints: Int {
        switch self {
        case .easy:
            return 5
        case .medium:
            return 10
        case .challenge:
            return 20
        }
    }
}

struct Habit: Identifiable, Codable, Hashable {
    var id: UUID
    var title: String
    var icon: String
    var difficulty: HabitDifficulty
    var points: Int
    var targetDescription: String
    var isActive: Bool
    var repeatsDaily: Bool
    var createdAt: Date

    static let defaults: [Habit] = [
        Habit(id: UUID(), title: "喝水 8 杯", icon: "drop.fill", difficulty: .easy, points: 5, targetDescription: "温柔地补足今天的水分", isActive: true, repeatsDaily: true, createdAt: Date()),
        Habit(id: UUID(), title: "阅读 20 分钟", icon: "book.fill", difficulty: .medium, points: 10, targetDescription: "读一点让自己安静下来的内容", isActive: true, repeatsDaily: true, createdAt: Date()),
        Habit(id: UUID(), title: "健身 30 分钟", icon: "figure.strengthtraining.traditional", difficulty: .challenge, points: 20, targetDescription: "完成适合今天状态的训练", isActive: true, repeatsDaily: true, createdAt: Date()),
        Habit(id: UUID(), title: "早睡", icon: "moon.zzz.fill", difficulty: .medium, points: 10, targetDescription: "给明天的自己留一份精神", isActive: true, repeatsDaily: true, createdAt: Date())
    ]
}
