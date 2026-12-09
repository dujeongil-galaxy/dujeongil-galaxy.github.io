> 语言：**中文** · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md)
> **README 同步规则（2026-12-05 新增，长期有效）**：中文 README 一旦更新，其他语言 README（English / 日本語 / 한국어）必须同步翻译并更新；不允许只改中文源文、让译文停在旧版本。
> **CI 推送规则（2026-12-07 新增，长期有效）**：每次推送前必须先在本地跑一遍全量校验、确认所有 CI 检查项全绿，全绿才准推送；禁止推完再补验、等 CI 红了再修——「推完才出问题」会不断触发邮件告警。README 改动也要四语同步后再推。
> **推送硬规则（机器强制，2026-12-07 定）**：本机 `.git/hooks/pre-push` 已装好，推送时自动跑全量校验；任一校验项判红，push 直接被拒——这不是靠自觉，是钩子拦截。禁止用 `--no-verify` 绕过，禁止推完再补验。


# dujeongil-galaxy.github.io（根仓库）

GitHub Pages 用户主仓库。作用：

1. **消除域名根路径 404**：此前 `https://dujeongil-galaxy.github.io/` 整个 404，AdSense 审核与爬虫对根域的印象分受损。
2. **承载 ads.txt**：Google 只认「主机根目录」的 ads.txt（`dujeongil-galaxy.github.io/ads.txt`），子路径 `/shuangxiugou/ads.txt` 无效。本仓库部署后该文件即可访问。

## 部署步骤（站长执行，或已由 AutoClaw 代办）

```powershell
cd github-root-dujeongil-galaxy
git init -b main
git add index.html ads.txt robots.txt README.md
git commit -m "init: 根页面 + ads.txt 占位 + robots.txt（AdSense 接入准备）"
git remote add origin https://github.com/dujeongil-galaxy/dujeongil-galaxy.github.io.git
git push -u origin main
```

若远端仓库不存在，先在 GitHub 创建名为 `dujeongil-galaxy.github.io` 的**公开**仓库（不要勾选任何初始化文件）。
仓库需在 GitHub → Settings → Pages 启用（Deploy from branch → main → / (root)）。通常推送后自动启用。

## 验证

- `https://dujeongil-galaxy.github.io/` 返回 200（本页）
- `https://dujeongil-galaxy.github.io/ads.txt` 返回 200（占位内容）
- `https://dujeongil-galaxy.github.io/robots.txt` 返回 200

## AdSense 开通后

2026-11-17 已填入真实发布商 ID（pub-5270311938787209），根页面亦已挂 google-adsense-account 元标记；
后续如更换发布商 ID，改 `ads.txt` 数据行并提交推送即可。

## 内置浏览器与 QQ 浏览器拦截（2026-11-18 建立，11-19 扩围）

根页面自身不拦；但 UA 命中下列浏览器时，点击指向 `/shuangxiugou` 的链接（「进入双休购」按钮与页脚各链接）一律不导航，弹全屏拦截层要求复制地址到系统浏览器打开。UA 口径与主站 `ua-guard.js` 一致：MicroMessenger/wxwork、QQ/数字、Tim，以及 2026-11-19 起加入的独立 QQ 浏览器（MQQBrowser/数字、QQBrowser/数字）。

例外（2026-11-20）：导航区右侧的「站长工具」`ua-check.html` 用于诊断当前浏览器，必须原样打开，不进上述分流；否则被拦截的浏览器恰好最需要这个诊断页。

## AdSense 低价值内容整改（2026-12-03）

AdSense 送审的是根域 `dujeongil-galaxy.github.io`，原根页只是一张导航卡（一句话 + 按钮 + aff 推广链接 + 页脚链接），被判「低价值内容」。整改后根页含 6 个原创实质内容板块：本站做什么、评级口径、证据分级、为什么做这件事、数据纠错与来源、常见问题；删除带 `aff=` 参数的推广链接（联属营销门页高危信号）；加 Organization / WebSite / WebPage / FAQPage 结构化数据。文案只取自主站已有的事实与口径，不新增立场。

校验脚本 `scripts/verify.cjs` 同步加了断言：无 aff 链接、6 个板块齐全、FAQ ≥ 4 条、FAQPage 结构化数据存在、去标签后正文中文字符 ≥ 900。5 项故障注入（加回 aff / 删板块 / 退化成导航页 / 删 FAQPage / 删 UA 例外）均判红。改动必记账，提交后在此补真实哈希。

## 导航区（2026-11-20）

卡片中部一行两个链接：左侧 `Repositories`（R 大写，站长 2026-11-21 指定；GitHub 仓库列表，原「GitHub 全部仓库」按站长要求改短），右侧「站长工具」→ `https://dujeongil-galaxy.github.io/shuangxiugou/ua-check.html`。由 `scripts/verify.cjs` + `.github/workflows/verify.yml` 双重校验文案、目标与顺序。

扩围依据：主仓库 `archive/wechat-liciaotiao-2023/` 收录的两篇 2023-08-24 微信文章（腾讯方律师函与作者回应），记录了「李跳跳」屏蔽 QQ 浏览器广告服务的争议；站长据此决定把 QQ 浏览器与微信/QQ 内置浏览器同等对待。

<!-- FLN:START -->
## 友链

同一账号下的其他项目，内容各自独立，按兴趣自取：

- [12321 投诉骚扰电话指南](https://dujeongil-galaxy.github.io/12321-complaint-guide/)
- [Git 与 GitHub 中文教程](https://github.com/dujeongil-galaxy/git-github-tutorial)
- [隧道火灾逃生模拟](https://dujeongil-galaxy.github.io/tunnel-fire-escape-sim/)
- [戒网瘾学校之后](https://dujeongil-galaxy.github.io/internet-addiction-camps/)
- [隧道火灾逃生指南](https://dujeongil-galaxy.github.io/tunnel-fire-escape/)
- [Q 宠游戏收藏](https://qpetlover.cn/QPetGamesWeb/)
- [投资理财五个公式](https://github.com/dujeongil-galaxy/investment-formulas)
- [两起恶性事件记录](https://dujeongil-galaxy.github.io/jp-attacks/)
- [关于疼痛的观察笔记](https://dujeongil-galaxy.github.io/crab-pain/)
- [哈韩的一个理由](https://dujeongil-galaxy.github.io/why-i-like-korea/)
- [双休购 · 查公司双休评级](https://dujeongil-galaxy.github.io/shuangxiugou/)
- [成都地铁 16 年](https://dujeongil-galaxy.github.io/chengdu-metro-16-years/)
- [车载 ETC 与 NOA 收费对比](https://dujeongil-galaxy.github.io/etc-fee-comparison/)
- [婚恋数据溯源核查](https://dujeongil-galaxy.github.io/dating-data-factcheck/)
- [莆田系医院名单](https://dujeongil-galaxy.github.io/putian-hospital-list/)

<!-- FLN:END -->
