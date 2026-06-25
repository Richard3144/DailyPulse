import Foundation

struct AppState: Codable {
    var user: UserProfile
    var habits: [Habit]
    var records: [CheckInRecord]
    var wishes: [Wish]
    var chatMessages: [ChatMessage]
    var awardedStreakMilestones: Set<Int>
    var awardedFullCompletionDays: Set<String>

    static let initial = AppState(
        user: .sample,
        habits: Habit.defaults,
        records: [],
        wishes: Wish.presets,
        chatMessages: [.welcome],
        awardedStreakMilestones: [],
        awardedFullCompletionDays: []
    )
}
