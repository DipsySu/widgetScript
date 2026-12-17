# widgetScript

面向 iOS / iPadOS **[Scriptable](https://apps.apple.com/cn/app/scriptable/id1405459188)** 的桌面小组件脚本仓库。

> **v2.0 已全面适配 Scriptable 1.8+（iOS 17 / 18 / 26 / 27）**：支持桌面端按钮直接交互、原生进度条与进度环、原生透明背景、免 Key 天气源、多尺寸响应式布局及离线容错缓存。

## 主要特性 (`helloSelf.js` v2.0)

- **桌面端直接交互（Scriptable 1.8）**：无需打开 App 或改代码，点击小组件右上角按钮即可一键切换 **「天气 / 诗词」** 模式、换一首诗词或刷新天气。
- **原生进度条与进度环**：使用 Scriptable 1.8 原生 `addProgress` 绘制全年进度、今日进度、设备电量及人生进度（低版本 Scriptable 自动降级兼容）。
- **零配置开箱即用**：默认接入免费且免 API Key 的 **Open-Meteo** 天气服务；如果你有彩云天气 Token，也可在配置中填入继续使用，且支持失败自动降级。
- **离线缓存永不白屏**：所有网络请求自带超时保护和本地缓存，断网或接口波动时自动展示上次缓存数据。
- **全尺寸适配**：支持 **小号 (Small)**、**中号 (Medium)**、**大号 (Large / ExtraLarge)** 以及 **锁屏小组件 (Lock Screen)**。
- **多主题风格**：内置 `auto`（跟随系统深浅色）、`dark`（极夜深色）、`light`（清新浅色）和 `transparent`（iOS 27.2+ 原生透明背景）。
- **App 内预览菜单**：在 Scriptable 中直接运行脚本，可预览各种尺寸的小组件、切换模式/主题或强制刷新缓存。

## 快速开始

1. 在 iPhone / iPad 上安装最新版 **[Scriptable](https://apps.apple.com/cn/app/scriptable/id1405459188)**（推荐 **1.8+** 以体验交互按钮、原生进度条和透明背景）。
2. 复制仓库中的 [`helloSelf.js`](./helloSelf.js) 全部代码。
3. 打开 Scriptable，点击 `+` 新建脚本并粘贴代码，保存命名为 `helloSelf`。
4. 按需修改脚本顶部的 `USER_CONFIG`（直接不改也能开箱运行）。
5. 回到主屏幕长按添加 Scriptable 小组件（推荐 **中号** 或 **大号**），长按编辑小组件并选择 `helloSelf`。

## 配置说明 (`USER_CONFIG`)

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `name` | `'两好三坏'` | 问候语中显示的昵称 |
| `motto` | `'谦谦君子，温润如玉'` | 大号小组件副标题展示的座右铭（留空隐藏） |
| `weatherProvider` | `'auto'` | `'auto'`（有彩云 Token 用彩云，否则用 Open-Meteo）\| `'open-meteo'` \| `'caiyun'` |
| `caiyunToken` | `''` | 可选，[彩云天气](https://dashboard.caiyunapp.com/) API Token |
| `location` | `{ longitude, latitude, auto: false }` | 默认手动经纬度（响应最快）；设为 `auto: true` 可自动定位并缓存 6 小时 |
| `defaultMode` | `'weather'` | 默认模式：`'weather'`（天气）或 `'poem'`（今日诗词），桌面可一键切换 |
| `weatherEmoji` | `false` | `false` 使用系统 SF Symbols 图标（推荐）；`true` 使用 Emoji |
| `theme` | `'auto'` | 主题：`'auto'` \| `'dark'` \| `'light'` \| `'transparent'` |
| `birthDate` | `''` | 填写出生日期（如 `'1998-05-20'`）开启「人生进度」显示 |
| `lifeExpectancy` | `80` | 预期寿命（年），配合 `birthDate` 使用 |
| `refreshIntervalMinutes` | `30` | 建议系统刷新的最短间隔（分钟） |
| `memorialDays` | 常见节假日映射 | `MM-dd` 格式，当天问候语优先显示对应节日/纪念日 |

### 通过小组件参数快速覆盖 (`Parameter`)

在桌面长按编辑小组件时，可以在 **Parameter** 栏填入关键词（支持空格或逗号分隔），轻松在同一桌面上放置不同风格的多个小组件：

- 模式覆盖：`weather` / `poem`
- 主题覆盖：`auto` / `dark` / `light` / `transparent`

示例：填入 `poem, transparent` 即可固定展示透明背景的诗词小组件。

## v2.0 更新日志

- 适配 Scriptable 1.8：`setAction` 交互按钮、`addProgress` 线性/环形进度、`backgroundStyle = "transparent"` 原生透明背景。
- 接入 Open-Meteo 免费天气源，移除硬编码的旧版彩云 Token，修复夜间 `CLEAR_NIGHT` 显示 `undefined` 问题。
- 修复充电状态下电量文案被覆盖、重复的 `08-01` 纪念日键、重复文件头注释、缺少 `Script.complete()` 等历史问题。
- 实现原 `isShowLife` TODO（支持配置出生日期展示人生进度），并新增今日进度、大号仪表盘与锁屏小组件布局。
- 移除过时的截图裁剪方案，改为 App 内交互式预览与设置菜单。

## Thanks

- 灵感最初致谢 [xkerwin/Scriptbale](https://github.com/xkerwin/Scriptbale/tree/main/Weather)
- 天气数据支持：[Open-Meteo](https://open-meteo.com/) & [彩云天气](https://caiyunapp.com/)
- 诗词数据支持：[今日诗词](https://www.jinrishici.com/)
