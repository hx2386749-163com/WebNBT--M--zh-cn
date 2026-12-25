# webNBT（中文移动版）

基于 Emscripten 的网页版 Minecraft NBT 编辑器，可直接在浏览器里打开并编辑 NBT 文件，无需安装任何东西。

本仓库在上游 [iRath96/webNBT](https://github.com/iRath96/webNBT) 的基础上做了前端重构：**增加手机 UA 适配、界面按钮与提示全面中文化**，WASM 内核与 `nbt-utils` 命令行工具未改动。改造细节见 [CHANGELOG.md](CHANGELOG.md)；上游演示站为 http://irath96.github.io/webNBT/ 。

## 最省事：全程浏览器，不用命令行

仓库根目录只需要 **3 个文件**：`index.html`、`NBT.wasm`、`.nojekyll`。所有 CSS、JS、字典、图片都已内联进 `index.html`，没有任何 CDN 外链，也没有子目录。

1. 打开 https://github.com/new ，仓库名随意（例如 `webNBT`），选 **Public**，点 **Create repository**。
2. 仓库页点 **Add file → Upload files**，把上面 3 个文件拖进上传框，点 **Commit changes**。
3. **Settings → Pages → Build and deployment → Source** 选 **Deploy from a branch**，分支 `main`、目录 `/(root)`，点 **Save**。
4. 等 1–2 分钟，访问 `https://<用户名>.github.io/<仓库名>/`。

`.nojekyll` 让 Pages 跳过 Jekyll 处理。站点在子路径下也能正常跑：`NBT.wasm` 是相对页面 URL 加载的。

## 想用 GitHub Actions 自动部署（可选）

仓库已内置 [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)：把 `web-app/` 作为站点根，`rsync` 剔除 `NBT.wat` 与 jstree 的 demo/test/src 后上传为 Pages 产物，推送到 `main` 自动部署。

```bash
git remote add origin https://github.com/<用户名>/<仓库名>.git
git push -u origin main
```

然后 **Settings → Pages → Source** 选 **GitHub Actions**（不要选 Deploy from a branch）。推送后也可在 Actions 页手动 **Run workflow** 重新部署。

## 本地预览

```bash
cd web-app
python3 -m http.server 8000
# 打开 http://localhost:8000/
```

必须经 HTTP 访问（不能直接双击 `index.html`），否则 WASM 与 XHR 会被浏览器的本地文件策略拦住。

## 目录结构

```
.github/workflows/deploy-pages.yml   Pages 自动部署工作流（可选）
web-app/                            完整站点源码（开发用）
├── index.html                      页面入口（中文）
├── NBT.js / NBT.wasm               Emscripten 内核（未改动）
├── src/                            I18n / Device / App / TagLibrary / HighlightedString
├── style/app.css                   桌面样式 + 移动端适配
└── lib/                            jQuery 本地回退、jstree、FileSaver
nbt-utils/                          C++ 命令行工具源码（输出仍为英文）
Makefile                            em++ 构建 WASM
```

## 部署后自检清单

- 页面标题为「NBT 编辑器」，按钮显示「打开 / 保存 / 操作」
- 手机浏览器打开时，顶栏两行、按钮 ≥44px、无横向滚动
- 控制台无 404，`NBT.wasm` 成功加载（能打开 NBT 文件即说明内核就绪）
- 微信内打开会提示「在浏览器中打开」；iOS 保存提供「打开预览页」兜底

## 已知限制

- **许可**：上游仓库根没有 LICENSE 文件，公开分发前请先确认授权并补齐许可与署名。
- 微信内置浏览器无法由页面直接下载，只能引导用户在浏览器中打开；iOS 的 Blob 下载依赖系统版本。
- jQuery 2.1.3 / jstree 3.0.9 / FileSaver 均为 2014–2015 年版本，升级需单独回归右键菜单与下载链路。
