# 网络电子宠物 · Surge × Scripting

一只住在主屏幕上的小动物。它吃 Surge 的实时数据：延迟低就精神，丢包就蔫，Surge 挂了就变成 🫠。

**戳它一下**：小动物会做一个动作——转圈 / 吃东西 / 思考——同时真的去测一次节点延迟，动作结束后心情和数字一起更新，亲密度 +1。

![预览](preview.jpg)

## 它做什么

三种动作轮换，点一次换一个：

| 动作 | 画面 | 文案 |
|---|---|---|
| 转圈 | 🐹🌀 → 🙃💫 | 转圈中… |
| 吃东西 | 🐹🍎 → 😋🍽️ | 吃东西… |
| 思考 | 🐹💭 → 🤔💡 | 思考中… |

动作期间会真实请求 Surge：

```
POST /v1/policies/test
{"policy_names":["当前节点"],"url":"http://www.gstatic.com/generate_204"}
→ {"云悠香港荃湾-HY2":{"receive":74,"available":1,"round-one-total":76}}
```

`receive` 就是这次体检的延迟。所以「思考」不是装样子，是真的在测。

## 心情表

| 表情 | 状态 | 条件 |
|---|---|---|
| 🐹 | 精神抖擞 | 延迟 < 120ms |
| 🐱 | 还算安稳 | 延迟 < 300ms |
| 🐢 | 有点喘 | 延迟 < 600ms |
| 🦥 | 不太舒服 | ≥ 600ms |
| 😴 | 睡着了 | 没连接、没速度 |
| 🫠 | 找不到 Surge | HTTP API 连不上 |

底部三个点 = 三条自建线的红绿灯，当前节点亮，其他灰。

## 文件

| 文件 | 作用 |
|---|---|
| `pet.ts` | 数据层：请求 Surge API、测延迟、动作状态、缓存、亲密度 |
| `widget.tsx` | 小组件界面（small / medium / 锁屏） |
| `app_intents.tsx` | 点击动作：选动作 → 测延迟 → 播帧 → 更新 |

## 安装

1. Scripting 新建脚本项目（例如「网络宠物」）。
2. 把 `pet.ts`、`widget.tsx`、`app_intents.tsx` 放进项目（`index.tsx` 保留默认即可）。
3. 确认 Surge 的 HTTP API 开着：Surge → 设置 → 高级 → HTTP API，端口 `6171`，密钥 `35838`。不一致就改 `pet.ts` 顶部的 `API` / `KEY`。
4. 改 `GROUP` 为你的策略组名（默认 `自建合集`），改 `LINES` 为三个节点名。
5. 主屏幕长按 → 添加 Scripting 小组件 → 选择这个脚本。

## 关于「动」

WidgetKit 不允许小组件里跑真正的动画。这里的做法是：

- 动作被分成 4 帧，每帧换一个 emoji
- `Widget.present` 的刷新策略设成 `after 320ms`
- `app_intents` 里每 320ms 主动 `Widget.reloadAll()`

系统会节流，所以实际可能只看到一两帧，或者动作一闪而过。但**点击后数据一定是新的**。

## 可调

- 动作速度：`pet.ts` 的 `actionFrame`（320ms）
- 动作时长：`app_intents.tsx` 的 4 帧循环
- 亲密度：10 次一级
- 表情：`pet.ts` 的 `MOOD` / `ACTIONS`

## 注意

- 小组件里 `fetch` 访问 `127.0.0.1` 需要真机验证；如果被拦，把 `collect()` 挪到 `app_intents.tsx`（点击时取数），小组件只读缓存——代码已兼容。
- 首次添加时缓存为空，会现场请求一次。
