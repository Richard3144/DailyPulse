import Foundation

enum LifeMode: String, CaseIterable, Codable, Identifiable {
    case student = "学生模式"
    case worker = "上班族模式"
    case fitness = "健身模式"
    case pregnancy = "孕妈模式"
    case normal = "普通模式"

    var id: String { rawValue }

    var encouragement: String {
        switch self {
        case .student:
            return "今天先从一个最轻的小任务开始，节奏会慢慢回来。"
        case .worker:
            return "忙碌里也可以留一点掌控感，完成一件就很好。"
        case .fitness:
            return "训练不是惩罚，是照顾身体的一种方式。"
        case .pregnancy:
            return "安全和舒服最重要，慢慢来已经很好。"
        case .normal:
            return "不是每天都要完美，持续出现就已经很好。"
        }
    }
}

struct UserProfile: Identifiable, Codable, Hashable {
    var id: UUID
    var name: String
    var avatar: String
    var mode: LifeMode
    var totalPoints: Int
    var currentStreak: Int
    var createdAt: Date

    static let sample = UserProfile(
        id: UUID(),
        name: "DailyPulsar",
        avatar: "leaf.circle.fill",
        mode: .normal,
        totalPoints: 0,
        currentStreak: 0,
        createdAt: Date()
    )
}
