# WallpaperWidget · ACG 壁纸小组件

充满二次元风格的 iOS 桌面小组件，随机或指定展示 loliapi 图库的高质量 ACG 图片。

## 功能

- 🎨 单一图源：loliapi 二次元图库（随机 / 指定 ID 两种模式）
- 🔄 右下角 **ACG 渐变角标** = 刷新按钮，点一下立即换图
- ⏱ 自定义刷新间隔（5–1440 分钟）
- 🔢 指定图片 ID（固定显示某张图）
- 📱 适配小 / 中 / 大号 iOS 小组件
- 🔗 支持快捷指令「运行脚本」刷新

## 安装

1. 用 [Scripting](https://apps.apple.com/app/scripting/id6478745949) App 打开本 `.scripting` 包导入；
2. 打开脚本，在设置页配置图片来源（随机 / 指定 ID）、刷新间隔；
3. 主屏幕长按 → 添加小组件 → 选 Scripting → 选「ACG 壁纸小组件」及尺寸。

## 原理

1. 自己 `fetch` 图片字节 → 校验可解码 → 写进 App Group 本地缓存文件（单文件覆盖，不占额外空间）；
2. 小组件用 `Image filePath` 同步渲染，不依赖 WidgetKit AsyncImage；
3. 刷新按钮走 AppIntent，在 App 进程抓图写缓存后 reload，不占小组件扩展时间预算；
4. 抓图失败退回旧缓存 / 占位图，保证 `Widget.present` 永远能渲染。

## 图源

loliapi ACG 图库：

- 随机：`https://www.loliapi.com/acg/pc/`（302 到随机 webp）
- 指定 ID：`https://www.loliapi.com/acg/pc/?id={N}&type=json`

图片版权归原作者所有，仅供个人桌面使用。

## 版本

- v3.0.0 — 单一 loliapi 图源 + 指定 ID；刷新按钮改为 ACG 渐变角标；设置页精致化
- v2.0.0 — 重写图片加载链路：本地文件缓存 + 同步渲染，修复「刷不出图」问题
- v1.0.0 — 初版（AsyncImage 方案，已弃用）
