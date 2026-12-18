# widgetScript

面向 iOS / iPadOS **[Scriptable](https://apps.apple.com/cn/app/scriptable/id1405459188)** 的交互式桌面小组件脚本合集。

> **全面适配 Scriptable 1.8+（iOS 17 / 18 / 26 / 27）**：所有脚本均开箱即用（零 API Key），支持桌面端按钮直接交互（`setAction`）、原生进度条/环（`addProgress`）、多尺寸响应式布局及 iOS 27.2+ 原生透明背景（`backgroundStyle = 'transparent'`）。

## 脚本一览

| 脚本 | 名称 | 核心玩法 / 功能 | 支持尺寸 |
| --- | --- | --- | --- |
| [`sync-all.js`](./sync-all.js) | **一键同步安装器** | 在手机上只复制一次，运行即可自动拉取并更新本仓库全部小组件脚本 | App 内运行 |
| [`hello-self.js`](./hello-self.js) | **个人仪表盘 v2.0** | 问候语、节假日提醒、免 Key 天气 / 今日诗词桌面一键切换、全年/今日/人生进度与电量 | Small / Medium / Large / 锁屏 |
| [`desk-pet.js`](./desk-pet.js) | **桌面电子宠物** | 桌面直接喂食、撸一撸、哄睡觉；随真实时间消耗状态，互动攒经验升级进化 | Small / Medium / Large / 锁屏 |
| [`focus-timer.js`](./focus-timer.js) | **桌面番茄钟** | 桌面一键开始/暂停/重置/切休息；iOS 原生实时逐秒倒计时 + 结束本地推送 + 今日目标环 | Small / Medium / Large / 锁屏 |
| [`daily-decision.js`](./daily-decision.js) | **每日决策盲盒** | 专治选择困难症！桌面一键抽「今天吃什么」「今日运势签」「硬币 & 骰子」 | Small / Medium / Large |

> 命名规范：仓库内所有脚本统一使用 `kebab-case`（短横线分隔小写，如 `hello-self.js`、`desk-pet.js`）。

---

## 快速开始

1. 在 iPhone / iPad 上安装最新版 **[Scriptable](https://apps.apple.com/cn/app/scriptable/id1405459188)**（推荐 **1.8+** 以体验桌面交互按钮、原生进度条和透明背景）。
2. **推荐方式（一键同步）**：只需复制 [`sync-all.js`](./sync-all.js) 到 Scriptable 中运行，选择 **「一键同步全部」** 即可自动下载并更新仓库里的全部小组件脚本（以后有新版本再点一下即可更新）。
3. **手动方式**：也可直接复制单个脚本文件，在 Scriptable 中新建脚本粘贴保存。
4. 在主屏幕长按添加 Scriptable 小组件（推荐 **中号** 或 **大号**），长按编辑小组件并选择对应脚本。
5. **提示**：在 Scriptable 内直接点运行，每个小组件脚本都会弹出交互式菜单，方便预览不同尺寸或修改状态。

### 通用小组件参数覆盖 (`Parameter`)

所有脚本都支持在桌面编辑小组件的 **Parameter** 栏填入主题关键词覆盖默认样式：
- 主题：`auto`（自动深浅色）/ `dark` / `light` / `transparent`（iOS 27.2+ 原生透明背景）
- 部分脚本支持额外模式参数（空格或逗号分隔）：
  - `hello-self.js`：`weather` / `poem`（例如 `poem, transparent`）
  - `daily-decision.js`：`food` / `fortune` / `oracle`（例如 `fortune, dark`）

---

## 各脚本详细说明

### 1. `hello-self.js` — 个人仪表盘 v2.0

- **桌面端直接交互**：右上角按钮一键切换「天气 / 诗词」、换一首诗词或刷新天气。
- **零配置免 Key 天气**：默认使用免费的 **Open-Meteo**；若配置了 `caiyunToken` 则优先使用彩云天气并在异常时自动降级。
- **离线容错缓存**：断网或接口超时自动展示缓存数据，永不白屏。

主要配置项（`USER_CONFIG`）：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `name` | `'两好三坏'` | 问候语昵称 |
| `motto` | `'谦谦君子，温润如玉'` | 大号小组件副标题座右铭（留空隐藏） |
| `weatherProvider` | `'auto'` | `'auto'` \| `'open-meteo'` \| `'caiyun'` |
| `caiyunToken` | `''` | 可选，[彩云天气](https://dashboard.caiyunapp.com/) API Token |
| `location` | `{ longitude, latitude, auto: false }` | 手动经纬度或 `auto: true` 自动定位 |
| `weatherEmoji` | `false` | `false` 使用 SF Symbols 图标；`true` 使用 Emoji |
| `birthDate` | `''` | 填写出生日期（如 `'1998-05-20'`）开启「人生进度」 |
| `memorialDays` | 常见节假日 | `MM-dd` 格式，当天问候语优先展示 |

### 2. `desk-pet.js` — 桌面电子宠物

- **桌面互动**：点击小组件底部 **喂食 / 撸一撸 / 睡觉（叫醒）** 直接与宠物互动并弹出对话气泡。
- **成长与物种**：支持在 `USER_CONFIG.species` 中切换 `'cat'`（小猫）、`'dog'`（小狗）、`'dragon'`（小龙），互动累积 XP 从神秘蛋一路升级进化。
- **真实时间模拟**：饱食度、心情、精力会随真实流逝时间自然变化，睡觉时精力快速恢复。

### 3. `focus-timer.js` — 桌面番茄钟

- **实时逐秒倒计时**：运行中调用 `WidgetDate.applyTimerStyle()`，主屏幕与锁屏实时跳秒。
- **自动通知提醒**：开始计时自动预约本地通知（带提示音），暂停或重置时自动取消。
- **每日打卡**：跨天自动重置今日完成番茄数与专注总时长，大号小组件还提供番茄进度墙。

### 4. `daily-decision.js` — 每日决策盲盒

- **三种盲盒一键切换**：
  - **今天吃什么**：内置 24+ 精选菜单（可在 `USER_CONFIG.foods` 自由增删），自动防连续抽重。
  - **今日运势签**：上上签/大吉/中吉等签文，附带幸运色、幸运数字与今日宜忌。
  - **决策硬币骰**：一键抛硬币 + 掷 6 面骰子 + 行动建议。
- **历史记录**：大号小组件自动展示最近抽取记录与累计次数。

---

## Thanks

- 灵感最初致谢 [xkerwin/Scriptbale](https://github.com/xkerwin/Scriptbale/tree/main/Weather)
- 天气数据支持：[Open-Meteo](https://open-meteo.com/) & [彩云天气](https://caiyunapp.com/)
- 诗词数据支持：[今日诗词](https://www.jinrishici.com/)
