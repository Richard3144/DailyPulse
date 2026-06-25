import Foundation

struct TodayViewModel {
    func greeting(now: Date = Date()) -> String {
        let hour = Calendar.current.component(.hour, from: now)
        switch hour {
        case 5..<11:
            return "早上好，今天也慢慢来。"
        case 11..<18:
            return "午后好，给自己一点稳定节奏。"
        default:
            return "晚上好，今天已经很棒了。"
        }
    }

    func encouragement(rate: Double) -> String {
        if rate >= 1 {
            return "今天全部完成了，记得把这份成就感收好。"
        }
        if rate >= 0.6 {
            return "你已经完成了 \(Int(rate * 100))%，很棒了。"
        }
        return "不是每天都要完美，持续出现就已经很好。"
    }
}
