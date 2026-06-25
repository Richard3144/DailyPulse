import XCTest
@testable import DailyPulse

final class PointsServiceTests: XCTestCase {
    private var calendar: Calendar!
    private var service: PointsService!

    override func setUp() {
        super.setUp()
        calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT: 0)!
        service = PointsService(calendar: calendar)
    }

    func testDifficultyPoints() {
        XCTAssertEqual(service.points(for: .easy), 5)
        XCTAssertEqual(service.points(for: .medium), 10)
        XCTAssertEqual(service.points(for: .challenge), 20)
    }

    func testCompletionRateAndFullBonus() {
        let day = Date(timeIntervalSince1970: 1_700_000_000)
        let habits = [
            Habit(id: UUID(), title: "A", icon: "star", difficulty: .easy, points: 5, targetDescription: "", isActive: true, repeatsDaily: true, createdAt: day),
            Habit(id: UUID(), title: "B", icon: "star", difficulty: .medium, points: 10, targetDescription: "", isActive: true, repeatsDaily: true, createdAt: day)
        ]
        let records = habits.map {
            CheckInRecord(id: UUID(), habitId: $0.id, date: day, isCompleted: true, note: "", imagePath: nil, audioPath: nil, pointsEarned: $0.points, isMakeUp: false, createdAt: day)
        }

        XCTAssertEqual(service.completionRate(habits: habits, records: records, on: day), 1)
        XCTAssertEqual(service.fullCompletionBonus(habits: habits, records: records, on: day, previousRate: 0.5), 20)
        XCTAssertEqual(service.earnedPoints(records: records, on: day), 15)
    }

    func testMakeUpDoesNotCountTowardStreak() {
        let day = Date(timeIntervalSince1970: 1_700_000_000)
        let habit = Habit(id: UUID(), title: "A", icon: "star", difficulty: .easy, points: 5, targetDescription: "", isActive: true, repeatsDaily: true, createdAt: day)
        let record = CheckInRecord(id: UUID(), habitId: habit.id, date: day, isCompleted: true, note: "", imagePath: nil, audioPath: nil, pointsEarned: 5, isMakeUp: true, createdAt: day)

        XCTAssertEqual(service.currentStreak(habits: [habit], records: [record], ending: day), 0)
    }

    func testStreakMilestoneAwardedOnce() {
        XCTAssertEqual(service.streakBonus(for: 3, awardedMilestones: []), 10)
        XCTAssertEqual(service.streakBonus(for: 3, awardedMilestones: [3]), 0)
        XCTAssertEqual(service.streakBonus(for: 4, awardedMilestones: []), 0)
    }
}
