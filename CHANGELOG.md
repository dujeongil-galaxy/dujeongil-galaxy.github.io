# CHANGELOG · dujeongil-galaxy.github.io（根仓库）

本文件自 2026-11-20 起建立，逐条记录根页面的实际改动，条目附真实提交哈希与提交时间。

## 2026-12-03

### `bdccaf1` · 2026-12-03 · fix: 根页面补实质原创内容并移除 aff 推广链接，应对 AdSense 低价值内容判定

- 起因：AdSense 送审 `dujeongil-galaxy.github.io` 被判「低价值内容」。送审入口原是一张导航卡（一句话 + 进入按钮 + aff 推广链接 + 页脚链接），爬虫看不到实质发布商内容；实质内容全在 `/shuangxiugou/` 子路径。依据 Google 帮助 10015918 / 9044175 / 11035931 / 9335564。
- `index.html`：正文改为 6 个原创说明板块——本站做什么、评级口径（S/A/B/C/D/U）、证据怎么分级、为什么做这件事、数据纠错与来源、常见问题（4 条 `<details>`）；删除带 `aff=` 参数的推广链接（「原创内容极少的联属营销页面」高危信号）；补 Organization / WebSite / WebPage / FAQPage JSON-LD；更新 title / description；保留进入按钮、微信/QQ UA 分流与站长工具例外原样不动。
- 文案只取自主站已有事实与口径，未新增任何未经站长表达的立场。数字不写死，规避主仓库 meta 173/416 与公示区 193/553 的既有口径差异。
- `scripts/verify.cjs`：新增无 aff 链接、6 板块齐全、FAQ ≥ 4 条、FAQPage 结构化数据、去标签后正文中文字符 ≥ 900 断言。
- 验证：`node scripts/verify.cjs` 全绿；5 项故障注入（加回 aff / 删板块 / 退化成导航页 / 删 FAQPage / 删 UA 例外）全部判红。
- 注意：本条哈希 `bdccaf1` 指改动本体提交；CHANGELOG 回填是紧随其后的独立提交。

## 2026-11-21

### `a3d461a` · 2026-11-21 · fix: 导航链接 repositories → Repositories（仅 R 大写，其余不变）

- 站长指定把首页导航左链接文案的首字母大写：`repositories` → `Repositories`，链接目标（`https://github.com/dujeongil-galaxy?tab=repositories`）、右链接与 UA 分流例外一律不动。
- `scripts/verify.cjs` 断言同步为 `Repositories`（含「仅 R 大写」提示）、README 导航说明同步；校验通过。

## 2026-11-20

### `f9d0ecc` · 2026-11-20 01:00 · feat: 导航改 repositories + 新增站长工具入口（ua-check.html）

- 卡片中部导航行：左链接文案「GitHub 全部仓库」→ `repositories`（目标不变：`https://github.com/dujeongil-galaxy?tab=repositories`）。
- 右链接新增「站长工具」→ `https://dujeongil-galaxy.github.io/shuangxiugou/ua-check.html`，用于诊断浏览器 UA/指纹。
- UA 分流脚本增加例外：`ua-check.html` 不进微信/QQ 拦截层、也不被 QQ 浏览器重定向到专题报道页——诊断当前浏览器的入口必须原样打开，否则最需要诊断的浏览器反而打不开。
- README.md 同步导航区说明与分流例外；新增 `scripts/verify.cjs`（校验文案、目标、左右顺序、UA 例外位置）+ `.github/workflows/verify.yml`（push / PR 自动运行）。
- 验证：`node scripts/verify.cjs` 通过；四项故障注入（文案回退 / 目标写错 / 顺序颠倒 / 删 UA 例外）全部判红；无头 Edge 真渲染截图确认一行两个链接无溢出。
