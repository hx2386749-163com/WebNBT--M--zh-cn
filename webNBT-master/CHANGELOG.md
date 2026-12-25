# webNBT 重构说明：手机 UA 适配 + 中文界面

本次直接重构了 `web-app/` 前端交互层，**WASM 内核（`NBT.js` / `NBT.wasm` / `NBT.wat`）、`nbt-utils` 命令行工具、Makefile 与 Xcode 工程均未改动**。

## 一、新增文件

| 文件 | 作用 |
|---|---|
| `web-app/src/I18n.js` | 中文文案字典，`I18n.t()` / `I18n.typeName()`，含原英文对照注释 |
| `web-app/src/Device.js` | UA 判定层：识别移动端 / iOS / 微信 / Safari / 安卓，结果以 class 写入 `<html>` |
| `web-app/lib/jquery-2.1.3.min.js` | jQuery 本地副本，CDN 不可达时自动回退 |
| `CHANGELOG.md` | 本说明 |

## 二、改动文件

- **`web-app/index.html`**：加 `viewport`（含 `viewport-fit=cover`）、`lang="zh-CN"`、`<meta charset>`；拖拽区改为中文 + 大号「选择文件」按钮；按钮/占位符/标题挂 `data-i18n-*`；新增操作面板与轻提示容器；`TOTAL_MEMORY` 换成 `INITIAL_MEMORY`（32MB 起步，Makefile 已开 `ALLOW_MEMORY_GROWTH`）；jQuery 加本地回退。
- **`web-app/src/App.js`**（重写）：文案全部走 I18n；新增触屏交互层（操作面板、长按、提示条、动态顶栏高度同步）；保存改为三级回退；修复 `runsInSafari` 隐式全局、hexview 按钮状态取错全局变量的 bug；搜索增补 `input` 事件（兼容中文输入法）。
- **`web-app/src/TagLibrary.js`**：`pluralize` 改为中文数量表达；类型显示名走 `I18n.typeName()`；`(unnamed)` → `（未命名）`。**`typeMap` 键名未动**，仍是 `Module.makeTag()` 的逻辑参数。
- **`web-app/style/app.css`**：追加移动端组件样式与 `html.is-mobile` 规则；中文优先字体栈；44px 触控高度、16px 输入框（防 iOS 缩放）、两行顶栏、hexview 改底部 40vh 面板、树行高 34px、安全区适配。

## 三、主要文案对照

| 原英文 | 现中文 |
|---|---|
| NBT Editor | NBT 编辑器 |
| Drop file here / or select file | 拖放文件到此处 / 或选择文件 |
| Feedback? / Contact me | 反馈问题？ / 联系作者 |
| Open / Save | 打开 / 保存 |
| Search... | 搜索… |
| `>` / `<`（hexview 按钮） | 显示十六进制 / 隐藏十六进制 |
| New / Add / Delete / Rename... | 新建 / 添加 / 删除 / 重命名… |
| Change Type / Change Element Type | 修改类型 / 修改元素类型 |
| Edit value... / New value? | 编辑值… / 输入新值 |
| Set True / Set False / Set unnamed | 设为真 / 设为假 / 设为未命名 |
| Could not parse your file... | 无法解析该文件… |
| Your browser is behind... | 浏览器版本过旧… |
| ByteTag / IntTag / CompoundTag ... | 字节 / 整型 / 复合 …（仅显示层） |
| (unnamed)、`3 ints`、`3 IntTag entries` | （未命名）、`3 个整数`、`3 个整型条目` |

完整清单见 `web-app/src/I18n.js`。

## 四、手机 UA 适配做了什么

1. **判定**：`Device.js` 用 UA 识别 iOS / 微信，用 `maxTouchPoints`、`pointer:coarse`、视口宽度判断移动形态；布局与交互由 `html.is-mobile` 驱动，UA 只用于必须走特殊路径的环境。
2. **布局**：viewport + 响应式 CSS，桌面端视觉保持不变；移动端顶栏两行、内容区高度按实测顶栏动态定位、hexview 收进底部面板且默认收起。
3. **交互**：桌面保留 jstree 右键菜单与双击编辑；移动端补「操作」按钮 + 500ms 长按唤起操作面板（含二级类型子菜单），并提供"点遮罩/取消/返回/Esc"关闭。
4. **文件选择**：手机无拖拽，改为点击大号「选择文件」标签触发 `input[type=file]`；保留桌面拖拽。
5. **保存**：`saveAs` → iOS 提示并提供「打开预览页」→ 微信内提示"右上角用浏览器打开"；未加载文件时给中文提示。
6. **稳定性**：jQuery CDN 失败回退本地副本；无选中节点、解析失败、下载失败均有中文提示。

## 五、验证结果

用 Chromium 无头浏览器以三种 UA / 视口实测（本地静态服务器加载真实 WASM）：

| 场景 | 结果 |
|---|---|
| 桌面 Chrome 1280×800 | `is-desktop`；按钮中文；hexview 右栏布局不变；无脚本错误 |
| iPhone Safari 375×667 触屏 | `is-mobile has-touch is-ios is-safari`；顶栏 107px 与内容区对齐；按钮 44px；无脚本错误 |
| 微信内置浏览器 | `is-wechat`；显示中文引导提示 |

端到端用例全部通过：加载最小 NBT 文件 → 树渲染 → 选中节点 → 打开中文操作面板 → 进入「新建」子菜单（13 个中文类型名）→ 返回/取消；十六进制切换显示正确 hex 文本；保存给出中文 iOS 回退提示与「打开预览页」按钮；500ms 长按可唤起面板且不会被紧随的 click 关掉。

## 六、已知限制

- 微信内置浏览器无法由页面直接下载，只能引导"在浏览器中打开"；iOS 的 Blob 下载仍依赖系统版本，预览页长按保存是兜底手段。
- jQuery 2.1.3 / jstree 3.0.9 / FileSaver 均为 2014–2015 年版本，升级需单独回归右键菜单与下载链路。
- 上游仓库根无 LICENSE 文件，二次分发前请补齐许可与署名。
- `nbt-utils` 命令行输出仍为英文，按要求未纳入改造。
