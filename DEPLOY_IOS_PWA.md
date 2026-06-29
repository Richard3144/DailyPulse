# DailyPulse iOS 离线使用方案

## 最推荐方案：GitHub Pages HTTPS PWA

对当前项目来说，最合适的方法是把 `WebPreview/` 发布成 HTTPS 的 PWA，然后在 iPhone Safari 里“添加到主屏幕”。

原因：

- iOS 上 Service Worker 离线缓存需要 HTTPS，局域网 `http://192.168...` 适合预览，但不适合可靠离线。
- GitHub Pages 免费、自带 HTTPS，当前仓库已经有自动部署工作流。
- 不需要 App Store 审核，也不需要开发者账号。
- 你的打卡数据会保存在手机本地浏览器存储中，不上传到服务器。

## 已准备好的文件

- `WebPreview/`：静态 PWA 应用。
- `WebPreview/manifest.webmanifest`：主屏幕安装信息。
- `WebPreview/service-worker.js`：离线缓存，当前缓存版本为 `dailypulse-ios-v10`。
- `.github/workflows/deploy-webpreview.yml`：自动部署到 GitHub Pages。

## 发布步骤

1. 把整个项目上传或推送到 GitHub 仓库。
2. 在 GitHub 仓库打开 `Settings -> Pages`。
3. 把 `Source` 设置为 `GitHub Actions`。
4. 推送到 `main` 或 `master` 分支，或者在 `Actions` 里手动运行 `Deploy WebPreview to GitHub Pages`。
5. 工作流完成后，GitHub 会显示一个 HTTPS 地址，例如：
   `https://你的用户名.github.io/仓库名/`

## iPhone 离线安装步骤

1. 用 iPhone Safari 打开 GitHub Pages 的 HTTPS 地址。
2. 等页面完全载入后，随便切换一次“今日 / 日历 / 个人中心”，让核心资源完成缓存。
3. 等 20-30 秒。
4. 点击 Safari 底部分享按钮。
5. 选择“添加到主屏幕”。
6. 从主屏幕图标打开 DailyPulse。
7. 打开一次后，关闭 Wi-Fi 和蜂窝网络，重新从主屏幕图标打开，确认可以离线进入。

## 更新 APP 后如何让手机拿到新版

1. 修改代码后重新推送到 GitHub。
2. 等 GitHub Actions 部署完成。
3. iPhone 打开主屏幕上的 DailyPulse。
4. 如果仍是旧版本，先联网打开一次，停留 30 秒，再完全关闭 APP 后重新打开。
5. 若仍不更新，可删除主屏幕图标，重新用 Safari 打开 HTTPS 地址并“添加到主屏幕”。

## 当前不推荐的方式

- 局域网地址：`http://192.168.0.106:8000/`
  - 适合临时预览。
  - 不适合可靠离线，因为不是 HTTPS，iOS Service Worker 不会稳定注册。

- 直接双击 `index.html`
  - 适合电脑预览。
  - 不适合 iPhone 离线安装。

## 数据说明

- 打卡、积分、CFA 计划完成记录都保存在当前 iPhone 的本地浏览器存储中。
- 删除 Safari 网站数据、删除主屏幕 PWA、清理系统缓存或更换手机，可能导致本地数据丢失。
- 当前版本没有账号系统，也没有云同步。

## 长期正式方案

如果以后要上架 App Store 或做多设备同步，应该继续开发 `DailyPulse.xcodeproj` 原生 iOS 版，并增加 iCloud 或后端同步。当前 HTTPS PWA 是最快、成本最低、最适合现在离线使用的方案。
