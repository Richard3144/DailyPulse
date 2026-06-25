import SwiftUI

struct StatisticsView: View {
    @EnvironmentObject private var store: AppStore

    private var lastSevenDays: [Date] {
        let today = Calendar.current.startOfDay(for: Date())
        return (0..<7).compactMap { Calendar.current.date(byAdding: .day, value: -$0, to: today) }.reversed()
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                    StatCard(title: "本周完成率", value: "\(Int(store.weekCompletionRate() * 100))%", icon: "calendar.badge.checkmark", tint: .dailyGreen)
                    StatCard(title: "本月完成率", value: "\(Int(store.monthCompletionRate() * 100))%", icon: "chart.pie.fill", tint: .dailyOrange)
                    StatCard(title: "连续打卡", value: "\(store.user.currentStreak) 天", icon: "flame.fill", tint: .dailyOrange)
                    StatCard(title: "总积分", value: "\(store.user.totalPoints)", icon: "star.fill", tint: .dailyGreen)
                }

                pointsChart
                frequentHabitCard
            }
            .padding()
        }
        .background(Color.dailyBackground.ignoresSafeArea())
        .navigationTitle("数据统计")
    }

    private var pointsChart: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("近 7 天积分")
                .font(.headline)
            HStack(alignment: .bottom, spacing: 10) {
                ForEach(lastSevenDays, id: \.self) { date in
                    let points = store.pointsEarned(on: date)
                    VStack(spacing: 6) {
                        RoundedRectangle(cornerRadius: 8, style: .continuous)
                            .fill(Color.dailyGreen)
                            .frame(height: max(8, CGFloat(points) * 3))
                        Text("\(Calendar.current.component(.day, from: date))")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .frame(height: 150)
        }
        .softCard()
    }

    private var frequentHabitCard: some View {
        let completedCounts = store.activeHabits.map { habit in
            (habit, store.state.records.filter { $0.habitId == habit.id && $0.isCompleted }.count)
        }
        let top = completedCounts.max { $0.1 < $1.1 }

        return VStack(alignment: .leading, spacing: 8) {
            Text("最常完成的习惯")
                .font(.headline)
            Text(top.map { "\($0.0.title) · \($0.1) 次" } ?? "还没有完成记录")
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .softCard()
    }
}
