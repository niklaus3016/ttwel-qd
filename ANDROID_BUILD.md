# 《天天520》Android APK 打包指南（Capacitor 方案）

本项目已预装 `@capacitor/core`、`@capacitor/cli`、`@capacitor/android`，并生成了原生 `android/` 工程目录及后端 CORS 适配。

## 打包前准备
- 本地安装 **Node.js 20+** 与 **Android Studio**（内置 JDK 17+ 与 Android SDK）。
- 将本项目代码导出到本地（或同步至 GitHub 后 `git clone`）。

---

## 方式 A：离线前端包 + 公网后端接口（推荐，加载最快）

1. 先把当前后端 `server.ts` 部署到你的公网 HTTPS 域名（例如 `https://api.yourdomain.com`）。
2. 在本地项目根目录创建 `.env.production` 文件并写入后端地址：
   ```env
   VITE_API_BASE_URL=https://api.yourdomain.com
   ```
3. 安装依赖并同步构建产物到 `android/` 工程：
   ```bash
   npm install
   npm run android:sync
   ```
4. 打开 Android Studio 构建 APK：
   ```bash
   npm run cap:open:android
   ```
   在 Android Studio 等待 Gradle 同步完成后：
   - **测试包（Debug APK）**：菜单 `Build → Build Bundle(s) / APK(s) → Build APK(s)`，产物位于 `android/app/build/outputs/apk/debug/app-debug.apk`。
   - **正式上架包（Release APK）**：菜单 `Build → Generate Signed Bundle / APK → APK`，选择或新建签名 `.jks` 证书即可生成已签名 APK。

---

## 方式 B：线上地址套壳（支持网页热更新）

如果你已直接发布本应用到公网 HTTPS（例如 Cloud Run 线上地址），无需配置 `VITE_API_BASE_URL`，只需在 `capacitor.config.json` 的 `server` 字段里加入 `"url"` 即可让 APK 直接加载线上站点：

```json
"server": {
  "url": "https://你的公网域名",
  "androidScheme": "https"
}
```

保存后执行同步并打开 Android Studio：
```bash
npm run cap:sync
npm run cap:open:android
```

---

## 命令行直接出 Debug APK（不打开 Android Studio）

如果本地已配置好 `ANDROID_HOME` 与 JDK 17：

```bash
cd android
./gradlew assembleDebug
```

Windows PowerShell 下执行：
```powershell
cd android
.\gradlew.bat assembleDebug
```

## 常用自定义位置
- **应用名称与包名**：`capacitor.config.json`（`appId`、`appName`）与 `android/app/build.gradle`
- **应用图标与启动页**：替换 `android/app/src/main/res/mipmap-*` 图标资源
- **原生插件位置**：
  - `android/app/src/main/java/com/ttwel/app/AppUpdaterPlugin.java`（已内置版本号读取、`DownloadManager` 下载进度回传与 `FileProvider` 自动安装 APK）
  - `android/app/src/main/java/com/ttwel/app/JPushBridgePlugin.java`（已内置 Android 13+ 通知权限申请、系统通知设置跳转、极光 SDK 桥接与通知点击路由）

---

## 预留后端接口契约（供你后端对接）

### 1. B 版版本自动更新检测
App 启动（处于 B 面）或用户点击「我的 → 检查更新」时，前端会自动请求：

`GET /api/v1/app/version/check?platform=android&versionCode=1&versionName=1.0.0&abMode=B`

（也可直接把 `update` 对象内联放在现有 `GET /api/v1/app/config` 响应中）

返回 JSON 结构：
```json
{
  "hasUpdate": true,
  "channel": "APK",
  "latestVersionCode": 2,
  "latestVersionName": "1.1.0",
  "minSupportedVersionCode": 1,
  "forceUpdate": false,
  "title": "发现新版本",
  "releaseNotes": [
    "新增消息推送提醒，好友助力与提现到账实时通知",
    "优化四大导购页加载速度与返金币体验"
  ],
  "downloadUrl": "https://你的CDN域名/tiantian520-v1.1.0.apk",
  "fileSizeText": "26.8 MB",
  "effectiveAbModes": ["B"]
}
```
- `forceUpdate: true` 或客户端 `versionCode < minSupportedVersionCode` 时，弹窗自动切换为不可关闭的强制更新态。
- `effectiveAbModes` 默认为 `["B"]`，A 面审核期间不会弹出更新提示。

### 2. 极光推送（JPush）设备绑定与点击回执
1. **登录绑定设备**：`POST /api/v1/push/jpush/register`
   ```json
   {
     "registrationId": "160a3797c8...",
     "alias": "tt520_u_10086",
     "tags": ["mode_B", "android"],
     "platform": "android",
     "vendor": "XIAOMI",
     "appVersion": "1.0.0",
     "notificationsEnabled": true
   }
   ```
2. **退出解绑设备**：`POST /api/v1/push/jpush/unregister`
   ```json
   { "registrationId": "160a3797c8...", "alias": "tt520_u_10086" }
   ```
3. **消息送达 / 点击回执**：`POST /api/v1/push/jpush/ack`
   ```json
   { "msgId": "jp_123456", "action": "received" }
   ```
4. **服务端下发极光 `extras` 跳转字段约定**（点击通知栏自动直达对应页面）：
   ```json
   {
     "targetTab": "redpacket | douyin | taobao | pinduoduo | jd | profile",
     "targetSubPage": "team | ledger | poster",
     "ledgerTab": "withdraw | commission",
     "action": "open_assist | open_rules | open_update"
   }
   ```

### 3. 在 Android Studio 中激活极光推送（3 步）
1. 打开 `android/app/build.gradle`，将 `JPUSH_APPKEY` 替换为你在极光后台创建的真实 AppKey，并取消注释 `cn.jiguang.sdk:jpush` 及所需厂商通道（华为/小米/OPPO/vivo/荣耀）依赖；
2. 打开 `android/app/src/main/java/com/ttwel/app/JPushBridgePlugin.java`，取消 4 处 `// TODO(JPush):` 注释；
3. 在你接入的极光 `JPushMessageReceiver` 回调中调用 `JPushBridgePlugin.dispatchNotificationReceived(...)` 和 `JPushBridgePlugin.dispatchNotificationOpened(...)`，即可自动打通前端横幅展示与点击页面跳转。
