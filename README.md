# DailyPulse

DailyPulse 是一个 SwiftUI MVP：温暖、轻量的每日生活记录与打卡应用。当前版本使用本地 JSON 持久化和 Mock AI 服务，不依赖后端。

## 运行方式

## 免费部署到 iPhone 可安装网页版

当前最低成本的长期部署方式是 GitHub Pages：不需要服务器，托管 `WebPreview/` 里的静态文件即可获得 HTTPS 地址。仓库已包含 `.github/workflows/deploy-webpreview.yml`，推送到 GitHub 后可通过 GitHub Actions 自动发布。

详细步骤见 `DEPLOY_IOS_PWA.md`。

### Windows Web 预览版

当前仓库包含一个可在 Windows 直接运行的浏览器预览版，位置在 `WebPreview/`。

方式一：推荐，根目录双击运行

1. 双击 `open_daily_pulse_preview.bat`。
2. 如果你更喜欢中文文件名，也可以双击 `打开DailyPulse预览版.bat`。
3. 脚本会优先用 Edge 打开，其次尝试 Chrome，最后使用系统默认浏览器。

方式二：直接打开 HTML

1. 打开 `WebPreview` 文件夹。
2. 双击 `index.html`。
3. 这个方式不需要 Python、不需要端口、不需要本地服务器。

方式三：Python 服务器模式

```powershell
cd WebPreview
python server.py
```

Web 预览版的数据保存在浏览器 `localStorage` 中，包含打卡状态、积分、愿望兑换、聊天记录和自定义习惯。

验证方式：

1. 双击 `verify_daily_pulse_preview.bat`。
2. 看到 `[OK]` 和 `Verification passed` 即表示预览版文件、脚本和资源访问正常。

### iOS 原生版

1. 在 macOS 上安装 Xcode 15 或更新版本。
2. 打开 `DailyPulse.xcodeproj`。
3. 选择 `DailyPulse` Scheme 和任意 iPhone Simulator。
4. 点击 Run。

## 已实现

- 4 个底部 Tab：今日、日历、AI 管家、我的。
- 今日任务打卡、撤销、Toast 反馈、积分更新。
- 新增自定义习惯，支持图标、难度、目标说明、每日重复。
- 打卡详情页，支持文字备注，预留图片与语音入口。
- 积分规则：简单 5 分、中等 10 分、挑战 20 分、今日全部完成额外 20 分。
- 连续打卡奖励：3/7/15/30 天节点奖励，补卡不计入连续天数。
- 月历颜色状态：全部完成、过半、未完成、未来、无数据。
- 日期详情页，支持过去日期补卡。
- Pulse Mock AI 对话，支持快捷问题和本地规则回复。
- 我的页面：生活模式、总积分、连续天数、本月完成率、已兑换愿望。
- 愿望库：预设愿望、自定义愿望、积分不足提示、兑换成功后进入愿望墙。
- 数据统计：本周/本月完成率、连续天数、总积分、近 7 天积分柱状图。
- 本地 JSON 持久化和演示数据重置。
- 单元测试：积分服务和愿望兑换服务。

## 预留功能

- 真实 OpenAI API 接入：已通过 `AIService` 协议预留替换点。
- 语音识别：当前为 UI 占位。
- 图片上传到云端：当前为本地占位。
- Widget、社区、订阅系统：暂未实现。
- 深色模式和主题设置：入口已预留。

## 测试

在 Xcode 中选择 `DailyPulseTests` 或直接按 `Command + U` 运行测试。当前测试覆盖积分计算、全部完成奖励、补卡连续规则、连续奖励节点和愿望兑换结果。
