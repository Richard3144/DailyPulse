import SwiftUI

struct CalendarDayDetailView: View {
    @EnvironmentObject private var store: AppStore
    @State private var toast: String?

    let date: Date

    private var isFuture: Bool {
        Calendar.current.isDateInFuture(date)
    }

    var body: some View {
        NavigationStack {
            ZStack(alignment: .bottom) {
                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        summary
                        makeUpNotice
                        taskList
                    }
                    .padding()
                }
                .background(Color.dailyBackground.ignoresSafeArea())

                if let toast {
                    Text(toast)
                        .font(.subheadline.weight(.semibold))
                        .padding(.horizontal, 16)
                        .padding(.vertical, 12)
                        .background(.thinMaterial, in: Capsule())
                        .shadow(radius: 8)
                        .padding(.bottom, 12)
                }
            }
            .navigationTitle(DateFormatter.readableDate.string(from: date))
        }
    }

    private var summary: some View {
        let summary = store.dailySummary(on: date)

        return VStack(alignment: .leading, spacing: 14) {
            HStack {
                ProgressRing(progress: summary.completionRate, lineWidth: 8)
                    .frame(width: 74, height: 74)
                VStack(alignment: .leading, spacing: 6) {
                    Text("当天完成率 \(Int(summary.completionRate * 100))%")
                        .font(.headline)
                    Text("当天获得 \(summary.totalPointsEarned) 积分")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                Spacer()
            }
        }
        .softCard()
    }

    private var makeUpNotice: some View {
        Group {
            if isFuture {
                Text("未来日期暂不支持打卡。")
            } else if !Calendar.current.isDateInToday(date) {
                Text("过去日期允许补卡；补卡可获得任务基础积分，但不计入连续打卡奖励。")
            } else {
                Text("今天的打卡会计入连续天数与全部完成奖励。")
            }
        }
        .font(.footnote)
        .foregroundStyle(.secondary)
        .frame(maxWidth: .infinity, alignment: .leading)
        .softCard()
    }

    private var taskList: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("任务列表")
                .font(.title3.weight(.bold))

            ForEach(store.activeHabits) { habit in
                HStack(spacing: 12) {
                    Image(systemName: habit.icon)
                        .frame(width: 38, height: 38)
                        .foregroundStyle(.dailyGreen)
                        .background(Color.dailyGreen.opacity(0.12), in: Circle())
                    VStack(alignment: .leading, spacing: 4) {
                        Text(habit.title)
                            .font(.headline)
                        Text(store.record(for: habit, on: date)?.note ?? "暂无备注")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    Button(store.isCompleted(habit, on: date) ? "撤销" : "补卡") {
                        show(store.toggleHabit(habit, on: date))
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(store.isCompleted(habit, on: date) ? .dailyGray : .dailyGreen)
                    .disabled(isFuture)
                }
                .padding(14)
                .background(Color.dailyCard, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            }
        }
    }

    private func show(_ text: String) {
        withAnimation {
            toast = text
        }
        Task {
            try? await Task.sleep(nanoseconds: 1_500_000_000)
            await MainActor.run {
                withAnimation {
                    toast = nil
                }
            }
        }
    }
}
