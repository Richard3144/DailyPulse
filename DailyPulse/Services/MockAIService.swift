import Foundation

struct MockAIService: AIService {
    func reply(to text: String, mode: LifeMode) async -> String {
        let lowered = text.lowercased()

        if text.contains("减肥") || text.contains("减脂") || lowered.contains("fat") || lowered.contains("weight") {
            return "减脂可以先从轻量调整开始，比如保证蛋白质摄入、减少含糖饮料、每天增加 20 分钟步行。我们不追求极端，先让身体舒服地进入节奏。"
        }

        if text.contains("感冒") || text.contains("发烧") || text.contains("不舒服") {
            return "身体不舒服时，优先休息比完成任务更重要。今天可以暂停高强度运动，换成补水、睡眠和轻柔拉伸。如果症状明显，请及时咨询医生。"
        }

        if text.contains("孕") || text.contains("怀孕") || mode == .pregnancy {
            return "孕期计划需要更温和和安全。可以优先考虑散步、孕期瑜伽等低强度活动，同时避免高冲击动作。具体运动和营养建议请以医生意见为准。"
        }

        if text.contains("压力") || text.contains("焦虑") || text.contains("累") {
            return "今天可能有些累，没关系。我们可以先完成一个最轻松的小任务，让节奏慢慢回来。你不需要一下子把所有事都做好。"
        }

        if text.contains("睡") || text.contains("失眠") {
            return "睡眠这件事适合慢慢调。今晚可以先把目标缩小：提前 20 分钟放下屏幕，喝点温水，给身体一个准备休息的信号。"
        }

        return "\(mode.encouragement) 你可以告诉我今天卡住的地方，我们一起把计划调得更容易开始。"
    }
}
