import Foundation

struct PointsService {
    let calendar: Calendar

    init(calendar: Calendar = .current) {
        self.calendar = calendar
    }

    func points(for difficulty: HabitDifficulty) -> Int {
        difficulty.defaultPoints
    }

    func completionRate(habits: [Habit], records: [CheckInRecord], on date: Date) -> Double {
        let activeHabits = habits.filter(\.isActive)
        guard !activeHabits.isEmpty else { return 0 }

        let completedCount = activeHabits.filter { habit in
            records.contains { record in
                record.habitId == habit.id &&
                    record.isCompleted &&
                    calendar.isDate(record.date, inSameDayAs: date)
            }
        }.count

        return Double(completedCount) / Double(activeHabits.count)
    }

    func earnedPoints(records: [CheckInRecord], on date: Date) -> Int {
        records
            .filter { calendar.isDate($0.date, inSameDayAs: date) && $0.isCompleted }
            .map(\.pointsEarned)
            .reduce(0, +)
    }

    func fullCompletionBonus(habits: [Habit], records: [CheckInRecord], on date: Date, previousRate: Double) -> Int {
        let newRate = completionRate(habits: habits, records: records, on: date)
        return previousRate < 1 && newRate == 1 ? 20 : 0
    }

    func currentStreak(habits: [Habit], records: [CheckInRecord], ending date: Date = Date()) -> Int {
        let activeHabits = habits.filter(\.isActive)
        guard !activeHabits.isEmpty else { return 0 }

        var streak = 0
        var cursor = calendar.startOfDay(for: date)

        while true {
            let isFullDay = activeHabits.allSatisfy { habit in
                records.contains { record in
                    record.habitId == habit.id &&
                        record.isCompleted &&
                        !record.isMakeUp &&
                        calendar.isDate(record.date, inSameDayAs: cursor)
                }
            }

            guard isFullDay else { break }
            streak += 1

            guard let previous = calendar.date(byAdding: .day, value: -1, to: cursor) else {
                break
            }
            cursor = previous
        }

        return streak
    }

    func streakBonus(for streak: Int, awardedMilestones: Set<Int>) -> Int {
        let milestones = [3: 10, 7: 20, 15: 40, 30: 100]
        guard let bonus = milestones[streak], !awardedMilestones.contains(streak) else {
            return 0
        }
        return bonus
    }

    func summary(habits: [Habit], records: [CheckInRecord], on date: Date) -> DailySummary {
        let rate = completionRate(habits: habits, records: records, on: date)
        let dayRecords = records.filter { calendar.isDate($0.date, inSameDayAs: date) }
        let status: CalendarColorStatus

        if calendar.isDateInFuture(date) {
            status = .future
        } else if dayRecords.isEmpty {
            status = .none
        } else if rate >= 1 {
            status = .full
        } else if rate >= 0.5 {
            status = .partial
        } else {
            status = .missed
        }

        return DailySummary(
            date: date,
            completionRate: rate,
            totalPointsEarned: earnedPoints(records: records, on: date),
            isFullCompleted: rate >= 1,
            colorStatus: status
        )
    }
}
