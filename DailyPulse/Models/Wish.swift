import Foundation

struct Wish: Identifiable, Codable, Hashable {
    var id: UUID
    var title: String
    var description: String
    var requiredPoints: Int
    var estimatedAmount: Double?
    var isCustom: Bool
    var isRedeemed: Bool
    var redeemedAt: Date?
    var imagePath: String?
    var note: String

    static let presets: [Wish] = [
        Wish(id: UUID(), title: "喝一杯喜欢的咖啡", description: "给努力出现的自己一点香气。", requiredPoints: 40, estimatedAmount: 20, isCustom: false, isRedeemed: false, redeemedAt: nil, imagePath: nil, note: ""),
        Wish(id: UUID(), title: "看一场电影", description: "把一个晚上完整地留给自己。", requiredPoints: 120, estimatedAmount: 60, isCustom: false, isRedeemed: false, redeemedAt: nil, imagePath: nil, note: ""),
        Wish(id: UUID(), title: "买一本书", description: "奖励一个新的入口。", requiredPoints: 60, estimatedAmount: 30, isCustom: false, isRedeemed: false, redeemedAt: nil, imagePath: nil, note: ""),
        Wish(id: UUID(), title: "周末睡到自然醒", description: "允许身体把节奏慢慢找回来。", requiredPoints: 100, estimatedAmount: nil, isCustom: false, isRedeemed: false, redeemedAt: nil, imagePath: nil, note: ""),
        Wish(id: UUID(), title: "买一双新跑鞋", description: "为下一段路准备轻快的脚步。", requiredPoints: 600, estimatedAmount: 300, isCustom: false, isRedeemed: false, redeemedAt: nil, imagePath: nil, note: "")
    ]
}
