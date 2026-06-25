import Foundation

struct WishViewModel {
    func redeemMessage(for result: WishRedemptionResult) -> String {
        switch result {
        case .redeemed:
            return "愿望已点亮，记得好好享受它。"
        case .insufficientPoints(let shortage):
            return "还差 \(shortage) 积分，快到了。"
        }
    }
}
