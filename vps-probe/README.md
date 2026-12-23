# VPS 探针（Scripting 小组件）

读取 Komari 面板的 Ping 延迟探测（TCP）数据，把小/中/大号小组件变成 VPS 三网延迟看板。

![types](https://img.shields.io/badge/widget-small%20%7C%20medium%20%7C%20large-blue)

## 功能

- **延迟曲线**：Y 轴延迟刻度 + 横向网格线，X 轴底部时间刻度（HH:mm），主探针折线 + 面积填充；丢包采样自动断线，并在图底部用红色短刻度标出丢包位置；可在大号里叠加显示所有已选探针
- **延迟走势**：每条探针独立的小走势图 + 走势箭头（近段 1/5 均值 − 全窗均值的偏差，上升变红 / 下降变绿 / 平稳「平」）
- **TCP 延迟显示 + 丢包**：头部有 TCP 标签；每条探针显示最新 TCP 延迟（ms）、均值、最低、最高、丢包率（丢包大于 0 时标红）
- **自定义探针**：勾选面板上的省/市级三大电信运营商探针（电信 / 联通 / 移动一键筛选），也可以把名单粘贴/从剪贴板导入（每行一个或用逗号、顿号分隔，如 `北京电信、上海联通、广东移动`）；名字能自动匹配「贵州省电信」「中国联通-北京」这类写法
- **节点切换**：一个面板多个 VPS 节点时，设置页选节点即可
- **点按交互**：中/大号里点任意探针行 → 立刻把它设为小号主探针；头部刷新按钮立刻重新拉数据
- 离线时显示上次缓存快照（头部显示「缓存」和时间）

## 数据来源

面板是 Komari 的公开 JSON-RPC（`POST {面板}/api/rpc2`，无需登录，不需要 API Key）：

| 方法 | 用途 |
|---|---|
| `public:getNodesInformation` | VPS 节点列表 |
| `public:getPublicPingTasks` | 探针任务列表（名字、类型 tcp、间隔、参与的节点） |
| `common:getNodesLatestStatus` | 节点在线状态 + 每条探针最新值 / 均值 / 丢包 |
| `common:getRecords`（`type: ping`） | 历史采样点 + 窗口统计（avg / min / max / p50 / p99 / loss），`maxCount` 由服务端按任务数等距降采样 |

面板地址在脚本里自己填写，任何 Komari 面板都能用（公开版不带任何人的面板地址）。

> 想新增探针（例如北京电信、上海联通），需要先在 Komari 面板后台添加 Ping 任务，保存后脚本里点「连接面板」就能读到并勾选/导入。

## 安装

1. 一键导入：[`VpsProbe.scripting`](https://raw.githubusercontent.com/Yjwj205/scripting-widgets/main/VpsProbe.scripting)
   - 导入链接：`https://www.scripting.fun/import_scripts/?urls=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2FYjwj205%2Fscripting-widgets%2Fmain%2FVpsProbe.scripting%22%5D`
2. 打开脚本 → 确认面板地址 → 点「连接面板」
3. 选 VPS 节点 → 勾选 / 导入要显示的探针 → 选小号主探针 → 点「保存并立即刷新」
4. 主屏幕添加 Scripting 小组件，选择「VPS 探针」，小 / 中 / 大号都支持

## 小组件样式

- **小号**：主探针名 + TCP 延迟大字 + 走势箭头 + 延迟曲线（带面积）+ 均值 / 最低 / 最高、丢包率
- **中号**：头部（节点名 + 在线点 + TCP + 更新时间 + 刷新按钮）+ 左侧带坐标轴曲线 + 右侧加大字号的探针列表（与 X 轴底边持平、每条带丢包，点行切主探针）
- **大号**：大曲线（可叠加全部探针）+ 每条探针一行：颜色、名字、TCP/丢包、走势小图、最新延迟、均值与走势箭头

## 文件

- `widget.tsx` 小组件入口
- `index.tsx` 设置页
- `app_intents.tsx` 刷新 / 设主探针按钮动作
- `services/komari.ts` Komari RPC 客户端与快照构建
- `services/settings.ts` Storage 配置 / 快照 / 任务缓存
- `services/format.ts` 延迟、丢包格式化；探针名归一化与导入匹配
- `components/chart.tsx` Path2D 折线 / 面积图（旧版退回柱状图）
- `components/WidgetViews.tsx` 小 / 中 / 大号视图
- `components/theme.ts` 配色（电信蓝、联通红、移动绿）
