import SwiftUI

@main
struct DailyPulseApp: App {
    @StateObject private var store = AppStore()

    var body: some Scene {
        WindowGroup {
            RootTabView()
                .environmentObject(store)
        }
    }
}

struct RootTabView: View {
    var body: some View {
        TabView {
            TodayView()
                .tabItem {
                    Label("今日", systemImage: "checkmark.circle")
                }

            CalendarView()
                .tabItem {
                    Label("日历", systemImage: "calendar")
                }

            AIChatView(viewModel: AIChatViewModel())
                .tabItem {
                    Label("AI 管家", systemImage: "sparkles")
                }

            ProfileView()
                .tabItem {
                    Label("我的", systemImage: "person.crop.circle")
                }
        }
        .tint(.dailyGreen)
    }
}
