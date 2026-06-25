import SwiftUI

private struct SelectedDay: Identifiable {
    let id = UUID()
    let date: Date
}

struct CalendarView: View {
    @EnvironmentObject private var store: AppStore
    @State private var displayedMonth = Date()
    @State private var selectedDay: SelectedDay?

    private let viewModel = CalendarViewModel()
    private let columns = Array(repeating: GridItem(.flexible(), spacing: 8), count: 7)
    private let weekdays = ["日", "一", "二", "三", "四", "五", "六"]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 18) {
                    monthHeader
                    legend
                    calendarGrid
                }
                .padding()
            }
            .background(Color.dailyBackground.ignoresSafeArea())
            .navigationTitle("日历")
            .sheet(item: $selectedDay) { item in
                CalendarDayDetailView(date: item.date)
            }
        }
    }

    private var monthHeader: some View {
        HStack {
            Button {
                displayedMonth = viewModel.previousMonth(from: displayedMonth)
            } label: {
                Image(systemName: "chevron.left")
            }

            Spacer()

            Text(DateFormatter.readableMonth.string(from: displayedMonth))
                .font(.title3.weight(.bold))

            Spacer()

            Button {
                displayedMonth = viewModel.nextMonth(from: displayedMonth)
            } label: {
                Image(systemName: "chevron.right")
            }
        }
        .softCard()
    }

    private var legend: some View {
        HStack {
            legendItem(color: .dailyGreen, text: "全部完成")
            legendItem(color: .dailyOrange, text: "过半")
            legendItem(color: .dailyRed, text: "未完成")
            legendItem(color: .dailyGray.opacity(0.3), text: "未来")
        }
        .font(.caption)
        .foregroundStyle(.secondary)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var calendarGrid: some View {
        LazyVGrid(columns: columns, spacing: 10) {
            ForEach(weekdays, id: \.self) { weekday in
                Text(weekday)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity)
            }

            ForEach(Array(viewModel.daysForMonth(containing: displayedMonth).enumerated()), id: \.offset) { _, date in
                if let date {
                    Button {
                        selectedDay = SelectedDay(date: date)
                    } label: {
                        CalendarDayCell(
                            day: Calendar.current.component(.day, from: date),
                            status: store.dailySummary(on: date).colorStatus,
                            isSelected: Calendar.current.isDateInToday(date)
                        )
                    }
                    .buttonStyle(.plain)
                } else {
                    CalendarDayCell(day: nil, status: .none, isSelected: false)
                }
            }
        }
        .softCard()
    }

    private func legendItem(color: Color, text: String) -> some View {
        HStack(spacing: 5) {
            Circle()
                .fill(color)
                .frame(width: 8, height: 8)
            Text(text)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
