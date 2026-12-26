# WallpaperWidget · ACG 壁纸小组件

充满二次元风格的 iOS 桌面小组件，随机展示高质量 ACG 图片。

## 功能

- 🎨 随机展示高质量 ACG 图片（多个图源自动轮换，JPEG 优先、webp 兜底）
- ⏱ 自定义刷新间隔（5–1440 分钟）
- 🖼 可指定特定图片（填写图片链接，始终显示那张）
- 📱 适配小 / 中 / 大号 iOS 小组件
- 🔄 点小组件右下角刷新按钮立即换一张
- 🔗 支持快捷指令「运行脚本」刷新

## 安装

1. 用 [Scripting](https://apps.apple.com/app/scripting/id6478745949) App 打开本 `.scripting` 包导入；
2. 打开脚本，可在设置页配置图片来源、刷新间隔、角标显示；
3. 在主屏幕长按 → 添加小组件 → 选 Scripting → 选「ACG 壁纸小组件」及尺寸。

## 原理（v2 重写要点）

旧版用 `Image imageUrl={远程URL}` 靠 WidgetKit 的 AsyncImage 异步拉图，在小组件快照里经常卡「加载中」或直接空白。

v2 改为：

1. 自己 `fetch` 图片字节，校验能解码（`UIImage.fromData`）后写入 App Group 本地缓存文件；
2. 小组件用 `Image filePath` 同步渲染本地文件，绝不再依赖 AsyncImage；
3. 点刷新按钮走 AppIntent，在 App 进程里抓图写缓存，不占用小组件扩展的时间预算；
4. 抓图失败时自动退回旧缓存或占位图，保证 `Widget.present` 永远能渲染。

## 图源

| 来源 | 类型 |
| --- | --- |
| api.btstu.cn（必应动漫） | JPEG |
| www.dmoe.cc | JPEG |
| www.loliapi.com | WebP |
| img.paulzzh.com（东方） | WebP |
| t.alcy.cc | WebP |

图片版权归原作者所有，仅供个人桌面使用。

## 版本

- v2.0.0 — 重写图片加载链路：本地文件缓存 + 同步渲染，修复「刷不出图」问题
- v1.0.0 — 初版（AsyncImage 方案，已弃用）
