import Foundation

struct CheckInRecord: Identifiable, Codable, Hashable {
    var id: UUID
    var habitId: UUID
    var date: Date
    var isCompleted: Bool
    var note: String
    var imagePath: String?
    var audioPath: String?
    var pointsEarned: Int
    var isMakeUp: Bool
    var createdAt: Date
}

struct DailySummary: Identifiable, Codable, Hashable {
    var id: String { DateFormatter.dailyKey.string(from: date) }
    var date: Date
    var completionRate: Double
    var totalPointsEarned: Int
    var isFullCompleted: Bool
    var colorStatus: CalendarColorStatus
}

enum CalendarColorStatus: String, Codable {
    case full
    case partial
    case missed
    case future
    case none
}
