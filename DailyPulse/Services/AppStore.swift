import Foundation

@MainActor
final class AppStore: ObservableObject {
    @Published private(set) var state: AppState

    private let persistence: PersistenceService
    private let pointsService: PointsService
    private let wishService: WishService

    init(
        persistence: PersistenceService = PersistenceService(),
        pointsService: PointsService = PointsService(),
        wishService: WishService = WishService()
    ) {
        self.persistence = persistence
        self.pointsService = pointsService
        self.wishService = wishService
        self.state = persistence.load()
    }

    var user: UserProfile { state.user }
    var activeHabits: [Habit] { state.habits.filter(\.isActive) }
    var wishes: [Wish] { state.wishes }
    var redeemedWishes: [Wish] { state.wishes.filter(\.isRedeemed) }

    func isCompleted(_ habit: Habit, on date: Date = Date()) -> Bool {
        state.records.contains { record in
            record.habitId == habit.id &&
                record.isCompleted &&
                Calendar.current.isDate(record.date, inSameDayAs: date)
        }
    }

    func record(for habit: Habit, on date: Date = Date()) -> CheckInRecord? {
        state.records.first { record in
            record.habitId == habit.id &&
                Calendar.current.isDate(record.date, inSameDayAs: date)
        }
    }

    @discardableResult
    func toggleHabit(_ habit: Habit, on date: Date = Date()) -> String {
        let previousRate = pointsService.completionRate(habits: activeHabits, records: state.records, on: date)
        let day = Calendar.current.startOfDay(for: date)
        let dayKey = DateFormatter.dailyKey.string(from: day)

        if let index = state.records.firstIndex(where: { $0.habitId == habit.id && Calendar.current.isDate($0.date, inSameDayAs: day) }) {
            let record = state.records[index]

            if record.isCompleted {
                state.records[index].isCompleted = false
                state.user.totalPoints = max(0, state.user.totalPoints - record.pointsEarned)
                state.records[index].pointsEarned = 0
                if state.awardedFullCompletionDays.remove(dayKey) != nil {
                    state.user.totalPoints = max(0, state.user.totalPoints - 20)
                }
                recomputeStreak()
                save()
                return "已撤销这次打卡"
            } else {
                state.records[index].isCompleted = true
                state.records[index].pointsEarned = habit.points
                state.records[index].isMakeUp = !Calendar.current.isDateInToday(day)
                state.user.totalPoints += habit.points
            }
        } else {
            let record = CheckInRecord(
                id: UUID(),
                habitId: habit.id,
                date: day,
                isCompleted: true,
                note: "",
                imagePath: nil,
                audioPath: nil,
                pointsEarned: habit.points,
                isMakeUp: !Calendar.current.isDateInToday(day),
                createdAt: Date()
            )
            state.records.append(record)
            state.user.totalPoints += habit.points
        }

        let canAwardDailyBonus = Calendar.current.isDateInToday(day) && !state.awardedFullCompletionDays.contains(dayKey)
        let fullBonus = canAwardDailyBonus ? pointsService.fullCompletionBonus(habits: activeHabits, records: state.records, on: date, previousRate: previousRate) : 0
        if fullBonus > 0 {
            state.user.totalPoints += fullBonus
            state.awardedFullCompletionDays.insert(dayKey)
        }

        recomputeStreak()
        let streakBonus = Calendar.current.isDateInToday(day) ? pointsService.streakBonus(for: state.user.currentStreak, awardedMilestones: state.awardedStreakMilestones) : 0
        if streakBonus > 0 {
            state.user.totalPoints += streakBonus
            state.awardedStreakMilestones.insert(state.user.currentStreak)
        }

        save()

        if streakBonus > 0 {
            return "连续 \(state.user.currentStreak) 天，额外 +\(streakBonus) 积分"
        }
        if fullBonus > 0 {
            return "今天全部完成，额外 +20 积分"
        }
        return "已完成，+\(habit.points) 积分"
    }

    func updateNote(for habit: Habit, note: String, on date: Date = Date()) {
        let day = Calendar.current.startOfDay(for: date)

        if let index = state.records.firstIndex(where: { $0.habitId == habit.id && Calendar.current.isDate($0.date, inSameDayAs: day) }) {
            state.records[index].note = note
        } else {
            state.records.append(CheckInRecord(
                id: UUID(),
                habitId: habit.id,
                date: day,
                isCompleted: false,
                note: note,
                imagePath: nil,
                audioPath: nil,
                pointsEarned: 0,
                isMakeUp: !Calendar.current.isDateInToday(day),
                createdAt: Date()
            ))
        }

        save()
    }

    func addHabit(title: String, icon: String, difficulty: HabitDifficulty, targetDescription: String, repeatsDaily: Bool) {
        let trimmedTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedTitle.isEmpty else { return }

        let habit = Habit(
            id: UUID(),
            title: trimmedTitle,
            icon: icon.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? "star.fill" : icon,
            difficulty: difficulty,
            points: difficulty.defaultPoints,
            targetDescription: targetDescription,
            isActive: true,
            repeatsDaily: repeatsDaily,
            createdAt: Date()
        )
        state.habits.append(habit)
        save()
    }

    func addWish(title: String, estimatedAmount: Double, description: String) {
        let trimmedTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedTitle.isEmpty else { return }

        let points = wishService.requiredPoints(forEstimatedAmount: estimatedAmount)
        let wish = Wish(
            id: UUID(),
            title: trimmedTitle,
            description: description,
            requiredPoints: points,
            estimatedAmount: estimatedAmount,
            isCustom: true,
            isRedeemed: false,
            redeemedAt: nil,
            imagePath: nil,
            note: ""
        )
        state.wishes.append(wish)
        save()
    }

    @discardableResult
    func redeem(_ wish: Wish) -> WishRedemptionResult {
        let result = wishService.redeem(wish: wish, availablePoints: state.user.totalPoints)

        switch result {
        case .redeemed:
            guard let index = state.wishes.firstIndex(where: { $0.id == wish.id }), !state.wishes[index].isRedeemed else {
                return result
            }
            state.user.totalPoints -= wish.requiredPoints
            state.wishes[index].isRedeemed = true
            state.wishes[index].redeemedAt = Date()
            save()
        case .insufficientPoints:
            break
        }

        return result
    }

    func setMode(_ mode: LifeMode) {
        state.user.mode = mode
        save()
    }

    func updateChatMessages(_ messages: [ChatMessage]) {
        state.chatMessages = messages
        save()
    }

    func dailySummary(on date: Date) -> DailySummary {
        pointsService.summary(habits: activeHabits, records: state.records, on: date)
    }

    func completionRate(on date: Date = Date()) -> Double {
        pointsService.completionRate(habits: activeHabits, records: state.records, on: date)
    }

    func weekCompletionRate(ending date: Date = Date()) -> Double {
        let days = daysBack(count: 7, ending: date)
        guard !days.isEmpty else { return 0 }
        let total = days.map { completionRate(on: $0) }.reduce(0, +)
        return total / Double(days.count)
    }

    func monthCompletionRate(containing date: Date = Date()) -> Double {
        guard let range = Calendar.current.range(of: .day, in: .month, for: date),
              let start = Calendar.current.date(from: Calendar.current.dateComponents([.year, .month], from: date)) else {
            return 0
        }

        let days = range.compactMap { Calendar.current.date(byAdding: .day, value: $0 - 1, to: start) }
            .filter { !Calendar.current.isDateInFuture($0) }
        guard !days.isEmpty else { return 0 }
        return days.map { completionRate(on: $0) }.reduce(0, +) / Double(days.count)
    }

    func pointsEarned(on date: Date = Date()) -> Int {
        pointsService.earnedPoints(records: state.records, on: date)
    }

    func records(on date: Date) -> [CheckInRecord] {
        state.records.filter { Calendar.current.isDate($0.date, inSameDayAs: date) }
    }

    func resetDemoData() {
        persistence.reset()
        state = .initial
    }

    private func recomputeStreak() {
        state.user.currentStreak = pointsService.currentStreak(habits: activeHabits, records: state.records)
    }

    private func save() {
        persistence.save(state)
    }

    private func daysBack(count: Int, ending date: Date) -> [Date] {
        let end = Calendar.current.startOfDay(for: date)
        return (0..<count).compactMap { offset in
            Calendar.current.date(byAdding: .day, value: -offset, to: end)
        }.reversed()
    }
}
