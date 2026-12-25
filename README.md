# WebNBT 中文移动版 · 完整包

## 最省事（全程浏览器，不用命令行）

把本包**解压后**的这两个文件拖进 GitHub 仓库网页的上传框即可：

- `index.html`  ← 必须放在仓库**最外层根目录**，文件名一字不差
- `.nojekyll`   ← 可选，传不上也行

然后在 **Settings → Pages → Source** 选 `Deploy from a branch` / `main` / `/(root)`，保存，等 1–2 分钟，强刷 `https://<用户名>.github.io/<仓库名>/`。

`index.html` 是 1.1MB 的**单文件站点**：CSS、JS、中文文案、图标、jQuery、jstree、连 `NBT.wasm` 全都内嵌，双击本地文件也能直接跑，不依赖任何其他文件、不发任何外部请求。

`webNBT-master/` 是完整源码工程（含 `.github/workflows`、C++ 命令行工具、web-app 源码），**部署不需要它**，留着看代码/以后用 Actions 自动部署时才用。整个文件夹一起传上去也没事，不影响 Pages。

## 判断成功

页面出现全屏中文「拖放文件到此处 / 选择文件」「打开」「保存」，能点开 NBT 文件显示十六进制，即成功。
若仍是英文 README 页，说明根目录没有 `index.html`（文件名带了 `(1)`、大小写不对、或被套进了子文件夹）。
