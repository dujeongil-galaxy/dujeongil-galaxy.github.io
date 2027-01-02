## 2027-01-02 · b447d55 · 刷新 6 站最后更新日期（仅 Pages 可见内容提交口径）

- 口径不动，按 `scripts/friendlink-commit-rule.cjs` 逐仓核对完整 Git 历史（34 站，其中 31 站有 Pages）：只认最后一次 Pages 访客可见内容提交（HTML/CSS/JS、页面文案、数据文件等）；README、许可、CHANGELOG 记账、友链同步、CI 与校验脚本提交不计。仓库里只有文档改动的提交一律不算。
- 28 站日期未变；6 站 `lastCommitUtc` / `lastCommitSha` / `lastCommitTitle` 刷新：
  - `tunnel-fire-escape-sim`：2026-12-30 → **2027-01-01**（`9949cf58` `chore(stats): 更新全球达成率`，改 `stats.json`）。
  - `shuangxiugou`：2026-12-30 → **2027-01-02**（08:48 UTC `6fc4bc45` `fix(labor): 删除劳动维权弹窗追加段末尾与原落款重复的括号内容（站长指令）`，改 `index.html` + `labor-rights.js`；复核更正）。
  - `dating-data-factcheck`：2026-12-24 → **2026-12-31**（`7fe93756` `feat(bgm): 首页新增背景音乐《Renegade》（THE SQUAD / IVE / PUBG），手机端悬浮按钮可关`）。
  - `why-i-like-korea`：2026-12-26 → **2027-01-01**（`f4afa8f8` `fix(release-date): 《짜라빠빠》与《牛奶歌》消歧义并备注原版发行日期，四语同步；SW v55`）。
  - `vocational-student-rights`：2026-12-20 → **2027-01-01**（10:53 UTC `b3ba55c7` `content(02): 《学校能否强制安排实习》更新官方条文核验标注并修正第十六、十七条措辞`，改 `docs/02-实习权益/学校能否强制安排实习.md`；复核更正）。
  - `cross-border-etiquette-report`：2027-01-01 15:54 UTC → **16:08 UTC**（`33379a5d` `还原页面为谷歌原版（一字不改）`，改 `index.html`；根站卡片同为 2027-01-01，日期行不显变化，真源字段已更新）。
- `gen-friendlinks.mjs --write` 重生成根站区块：仅 5 张卡片 `fl-dates` 日期行变化（cross-border 同日不显），其余卡片与排序未动；`gen-friendlinks.mjs` 干跑一致、`verify.cjs`、`verify-friendlinks.mjs`、`verify-readme-i18n.mjs` 全过。
- 仅本地提交，尚未推送；推送后由 `sync-friendlinks.yml` 自动分发到各子站（`sync` 不刷新更新日期）。
- 复核更正（`9df228a`）：首轮扫描时 git 默认 `core.quotepath` 把中文文件名转义成八进制带引号串，`isPagesContentFile` 判不出扩展名，`vocational-student-rights` 的 b3ba55c7 被漏掉（实际 2027-01-01 10:53 UTC 改了 `docs/02-实习权益/…md`）；`shuangxiugou` 则因当时远端引用未更新停在 c49ef821（实际最新 Pages 内容提交为 6fc4bc45，08:48 UTC，同日）。两处已改回正，其余 4 站不变。

## 2027-01-01 · 真源登记哈韩站 formulas 卡 desc 键位与 README 140 行上限

- i18nProfiles.why-i-like-korea.sites.investment-formulas 补 `desc: friendLinks.formulas.desc`：修复 sync 渲染时 formulas 卡中文描述无键位回退、漏进 en/ja/ko 页导致哈韩站 `verify-i18n` 友链中文残留判红。
- sites.why-i-like-korea 登记 `readmeMaxLines: 140`：同步不再把哈韩站 README 撑过其校验上限（超出时按既有预检机制跳过 README 写入）。
- 哈韩站侧配套提交 812a544（字典补键 + 友链块重渲 + README 四语同构精简），本地渲染与 sync 渲染逐字节一致。

## 2026-12-31 · 6d5d81c · 真源移除 workbuddy-to-you-2026 并写入 autoDiscover.exclude

- 站长明确「致 你 / workbuddy-to-you-2026」不参与友链：该站是同账号 Pages 站点，上一提交 `4776b88` 由 `discover-friendlinks.mjs --write` 同批自动收录，不属友链网络。
- 真源 `friendlinks.json`：删 `sites["workbuddy-to-you-2026"]` 与 `categories[fl-cat-society].items` 中对应条目（社会类 15 → 14 站，全站 34 → 33 站），并在 `autoDiscover.exclude` 写入 `workbuddy-to-you-2026`，防止下次自动发现再次收录。
- `gen-friendlinks.mjs --write` 重生成根站区块：仅社会类计数（15 → 14）与删掉该卡片两处变化，其余站点、日期与排序未动；`node scripts/verify.cjs` 通过。
- 子站分发由 `sync-friendlinks.yml` 在本提交推送后自动执行，各子站（含 `privacy-and-consumption`）页脚回落为 32 站点卡 + 1 站点入口 = 33 张。
- 推前先修掉阻断推送的 `shuangxiugou` CI 红灯（站点一致性校验 · 拼音搜索测试 · zunjie-report 11 语 SEO 验收）：`ea130ee1` 把 `scripts/test-zunjie-i18n.cjs` 的 `LANGS` 对齐 `build.mjs`（删 ar/ur、补 de/it），`9961d52b` 记账，CI 转绿后才推送本提交。

## 2026-12-31 · 新增站点 privacy-and-consumption / workbuddy-to-you-2026 · 友链真源自动收录（社会类）

- 新站 `privacy-and-consumption` 上线：05后女生的隐私与消费观（晒证件只遮证号 + 奶茶联名周边排队抢购；含隐私拼图与周边消费计算器），独立仓库，不折叠进双休购。
- 按真源流程收录：`discover-friendlinks.mjs --write` 自动补入真源（临时将 `autoDiscover.category` 切到 `fl-cat-society`，收录后恢复默认 `fl-cat-data`），两站均归入「社会事件 · 公共议题」（`fl-cat-society`，13 → 15 站）；`privacy-and-consumption` 记录 `firstCommitUtc 2026-12-31T15:12:48Z` / `lastCommitUtc 2026-12-31T15:14:29Z` / `lastCommitSha ed9b296`。
- 同时自动收录同批满足条件的 `workbuddy-to-you-2026`（上线 2026-12-31T12:20:27Z，更新 2026-12-31T12:44:46Z，`lastCommitSha d2ec4a8`）。
- `gen-friendlinks.mjs --write` 重新生成根站区块（社会类计数 13 → 15 + 两张新卡片，其余站点与日期未动）；`node scripts/verify.cjs` 通过。
- 子站分发由 `sync-friendlinks.yml` 在本提交推送后自动执行。

## 2026-12-31 · 3aaf6de · 根域名首页添加 Bing 站点验证标记

- 按 Bing Webmaster Tools 要求，在根域名首页 `<head>`（`<body>` 之前）加入 `msvalidate.01` 元标记，用于 `dujeongil-galaxy.github.io` 根域的站点所有权验证；主站 `/shuangxiugou/` 原有验证标记不变。
- 推送前 `node scripts/verify.cjs` 全绿，未用 `--no-verify`。

## 2026-12-30 · df08e1b · 分发推前预检：根治友链同步推红灯

- 晚间两仓 CI 红灯根因：同步脚本直接经 GitHub API 推 main，绕过子站 pre-push 校验。`shuangxiugou` 被写回 518 行 README 触发 §23k（997f142 / d04bd1e / 1b57e2fb 同因）；`dating-data-factcheck` 中文日期行与新站条目缺四语字典译文触发 `i18n_verify.py`（#94-#98）。
- 新增 `scripts/friendlink-i18n-tsv.mjs`：解析目标仓 `scripts/i18n-data.tsv`，友链区块缺译文即整仓停推（不猜、不自动翻译绕过人工审校）；译文页友链区块按人工字典逐节点同步，与 `i18n_build.py` 输出 15/15 逐字节一致。
- `sync-friendlinks.mjs` 增加 README 行数上限预检，`friendlinks.json` 为 `shuangxiugou` 登记 `readmeMaxLines: 500`；`verify.cjs` 增机器断言与故障注入。

## 2026-12-30 · 新增站点 hpv-vaccine-school-pressure · 友链真源收录（社会类）
- 新站 `hpv-vaccine-school-pressure` 上线：家长已签字拒绝 HPV 疫苗接种后学校仍反复找初三女生谈话施压的事件记录页，独立仓库，不挂双休购。
- 按真源流程收录：真源 `friendlinks.json` 新增站点条目（`hasPages: true`、`adapter: html`、`firstCommitUtc = lastCommitUtc = 2026-12-30T11:41:16Z`、`lastCommitSha = 2327bd5`），归入「社会事件 · 公共议题」（`fl-cat-society`，12 → 13 站），未使用 autoDiscover 默认分类。
- `gen-friendlinks.mjs --write` 重新生成根站区块：仅社会类计数与新增卡片两处变化，其余站点卡片与更新日期未动（同步不刷新日期口径保持）。
- `node scripts/verify.cjs` 通过（导航 / UA 分流例外 / 6 板块 / 无 aff / FAQPage / 友链 4 分类 + 组内时间线）。
- 子站分发由 `sync-friendlinks.yml` 在本提交推送后自动执行，本站友链区块随之下发到各子站。

## 2026-12-30 · 42e77a7 · 友链更新日期最终口径：只算 Pages 访客可见内容变化

- 站长指出上一版排除友链同步后仍有 22 站停在 2026-12-24 批量 README 许可声明，访客看不到，仍是批量假象；最终口径改为「最后一次 Pages 内容提交」。
- 计入 HTML/CSS/JS、页面文案、数据文件、图片等上线内容；不算仅 README / 许可声明 / CHANGELOG 记账 / 友链同步 / CI、脚本、校验文件变化。逐仓向 GitHub 拉取提交历史并按每次提交实际改动文件核对 31 站，`firstCommitUtc` 不变、卡片 UI 不变。
- `friendlink-commit-rule.cjs` 升级文件路径级判定（`isPagesContentFile` / `isPagesContentCommit` / `pickLastPagesCommit`），`discover-friendlinks.mjs` 新增站点逐提交查 `/commits/{sha}` 文件，`sync-friendlinks.mjs` 同步提交不刷新更新日期，`gen-friendlinks.mjs` / `verify.cjs` 同步强制并故障注入；真源 `datePolicy` 写明最终口径。
- `gen-friendlinks` / `verify.cjs` / `verify-friendlinks` / `verify-readme-i18n` 全绿。

## 2026-12-30 · 26bc6f8 · 友链更新日期重做：排除友链同步提交，取最后一次实质内容提交

- 站长指令：友链卡片「最后更新」日期改为各仓最后一次实质内容提交日期，排除自动友链同步提交；上线日期不变，UI 不变，以后新增站点与同步友链都按此口径。
- 通过已授权 GitHub 连接器逐仓核对 31 站，跳过 `chore(friendlinks): 友链区块同步根站真源（4 组分类 + 站点入口）` 等同步提交，取最近一条实质提交 author date（UTC），并在真源 `friendlinks.json` 登记 `lastCommitSha` / `lastCommitTitle` 供复核。
- 新增 `scripts/friendlink-commit-rule.cjs` 作为唯一口径：`discover-friendlinks.mjs` 新站登记跳过同步提交；`sync-friendlinks.mjs` 不改写更新日期（同步提交不刷新更新日期）；`gen-friendlinks.mjs` / `verify.cjs` 机器强制并做故障注入。
- `gen-friendlinks` / `verify.cjs` / `verify-friendlinks` / `verify-readme-i18n` 全绿。

## 2026-12-30 · a72088a · 31 站逐仓核对 GitHub 首末提交，友链卡片补上线与最后更新日期行

- 站长指令：每张友链小卡片补「上线日期、最后更新日期」，逐个仓库查 GitHub 核对，不许估算或批量刷今天，查不到标待核。
- 31 站全部通过已授权 GitHub 连接器逐仓实测 `commit.author.date`：上线日期取仓库首次提交（UTC；`shuangxiugou` 历史超 3000 条按 `until` 精准取到 `49587481` 初始导入），最后更新取默认分支最近一次提交；一并修正 `hosts-file-explained.firstCommitUtc` 为 `2026-12-21T14:53:37Z`。
- `friendlinks.json` 新增 `lastCommitUtc`；`gen-friendlinks.mjs` 与 `scripts/live-friendlinks.js` 同构渲染 `<small class="fl-dates">上线 YYYY-MM-DD · 更新 YYYY-MM-DD</small>`，卡片其余 UI 不变；`scripts/friendlinks-cards.css` 仅补日期行样式；`discover-friendlinks.mjs` 新站同时登记首末提交。
- `scripts/verify.cjs` 新增日期行逐卡比对与删日期行故障注入；`gen-friendlinks.mjs` / `verify-friendlinks.mjs` / `verify-readme-i18n.mjs` 全绿。

## 2026-12-25 · 7433a22 · 多语生成物站点暂停自动分发，防止同步剥译文

- 全仓排查同步剥 i18n：发现 `etc-fee-comparison` 被根站机器人 `1d1a52d` 把 en/ja/ko 友链区块整套剥成中文（本站 `verify_i18n.py` 判红 `VERIFY FAIL (428)`），已按 `i18n-data.tsv` 重建三语页修复（`etc-fee-comparison` `e39d34c`）。
- `friendlinks.json` 对 `etc-fee-comparison`、`chengdu-metro-16-years`、`internet-addiction-camps`、`jp-attacks` 加 `noAutoSync: true`，与 `dating-data-factcheck` 同口径：四语页属字典烘焙生成物，机器人直写未本地化区块会剥译文并让 CI 判红，需更新时先补字典再手工重建。
- `scripts/sync-friendlinks.mjs` 注释同步更新；其余四语站核查结果：`why-i-like-korea` / `crab-pain` 已纳入 `i18nProfiles`，其余生成物站当前四语完好且各自校验全绿。
- 根站 `gen-friendlinks.mjs` / `verify.cjs` 全绿。

## 2026-12-25 · 6919756 · 友链分发 i18nProfiles 扩展：内联字典 + crab-pain 同类遗留修复

- 全仓排查发现 crab-pain 四语页友链区块曾被 8cfee1b 同步剥掉 7 处 data-i18n（与 why-i-like-korea 同类历史遗留），而真源 i18nProfiles 只登记了 why-i-like-korea。
- friendlinks.json 新增 crab-pain profile：dict 用 inline:I18N（字典内联在各页 const I18N = {...}），登记 fl_head / fl_src / fl_nav_label / 4 个分类名键位，catNotePrefix 与 homeCatNoI18n 关闭无字典键的多余属性。
- gen-friendlinks.mjs：htmlDict 兼容扁平字典；srcAria 缺席时不输出 aria-label；catNotePrefix 为空时不输出分类计数属性；homeCatNoI18n 关闭站点入口分类标题的 span/属性。
- sync-friendlinks.mjs：新增 extractInlineObject()，loadSiteDict() 支持 inline:<变量名> 从 HTML 内联对象按括号配对提取。
- 逐字回归：crab-pain 四页、why-i-like-korea 四页与根站全部判 unchanged（零回归），两站与根站全套校验全绿。
## 2026-12-25 · ad8d758 · 友链分发保留四语 i18n 键位与译文

- 修 `scripts/gen-friendlinks.mjs` 的 `detectI18n()`：旧正则把 `</section>` 限制在 `<section id="friend-links">` 之后 600 字内，而友链区块长达数 KB，导致四语页恒被误判为无 i18n、同步时剥光 76 处 `data-i18n` / `data-i18n-aria-label`（见 why-i-like-korea PITFALLS §176）。
- `friendlinks.json` 新增 `i18nProfiles`：登记四语站点的字典路径、各语言页面映射与全部标题/分类/卡片 `data-i18n` 键位；`renderBlock()` 按目标语言从站点字典取译文并输出精确键位，未配置站点回退为原有无 i18n 行为。
- `scripts/sync-friendlinks.mjs` 加载站点字典并把 `profile / dict / lang` 透传给 `patchHtml()` / `seedHtml()`；同步四语页不再产生伪变更，后续真源更新也能直接分发到四语静态页。
- 本地逐字回归：修复后渲染的 `index.html / en / ja / ko` 与同步前 `cea5ff8^` 四页区块逐字一致，`patchHtml` 全部判 `unchanged`；根站区块与真源一致，`verify-friendlinks.mjs` / `verify-readme-i18n.mjs` / `verify.cjs` 全绿。

## 2026-12-20 · 友链自动收录新站 + 运行时自动同步

- 新增 `scripts/discover-friendlinks.mjs`：扫描 owner 名下「public + 有 Pages + 未登记 + 首页可访问」的仓库，自动补进 `friendlinks.json`（名称与简介取站点自身 `title` / `description`，首提交取 GitHub commit author date，归入 `autoDiscover.category`）。限流、网络、接口变更一律只告警退出，不阻断分发。
- `friendlinks.json` 新增 `autoDiscover` 配置：`enabled` / `category` / `exclude`。
- `sync-friendlinks.yml` 增加「自动收录新站到真源」步骤：真源有新增则重渲染根站区块、跑 `verify.cjs` 后直接提交推送，由推送触发的下一次运行完成分发，避免重复分发；无新增则照旧校验 + 分发。
- 新增 `scripts/live-friendlinks.js`：浏览器端运行时从根站 `friendlinks.json` 拉取并渲染同一套卡片结构，新站不必等构建期分发即可显示最新友链；请求失败时静默保留页面静态快照。
- `sync-friendlinks.mjs` 增加首次播种：站点首页完全没有友链区时，在 `</body>` 前插入完整块（含内联样式与标记），此后所有同步走标记分支，二次执行判为 unchanged（幂等）。
- `scripts/verify.cjs` 的友链分类数量与首提交时间线改为从 `friendlinks.json` 读取，自动收录新站不再需要手改断言；分类 id、名称、顺序仍固定校验。
- 新增 `doctor-and-the-accused`（医生该救谁）到「社会事件 · 公共议题」组，首提交 `2026-12-19T15:04:29Z`。
- 修复首次运行失败：根站推送原来借用 `FL_SYNC_TOKEN`（只授权子站仓库），改为本仓库 `GITHUB_TOKEN` 并开 `permissions: contents: write`；自动收录提交后不再提前结束，改为同一次运行内继续分发，不再依赖「推送再触发一次」。
- 自动收录的站名不再照搬模板标题：`og:title` → `h1` → `title` 分段依次取，过滤仓库名与「首页 / 内容索引」等通用词，全部无效时取简介首句，仍无效才退回仓库名。

## 2026-12-19 · 修复在线首提交核对的分页截断误判

- `verify-since-online.mjs` 提交分页上限由 5 页提升到 30 页（3000 条），并新增截断保护：触顶仍满页时记为「跳过未核对」，不再把截断处的提交误判为首提交。此前 `shuangxiugou`（2894 条）被 5 页截断，误报首提交为 2026-12-11；修复后实测 26 条友链首提交日期与 `FL_SINCE` 全部一致。

## 2026-12-19 · 新增「家庭教育 · 懂事孩子吃亏话题」站点到社会议题组

- 新增 `docile-kid-loses-out`：围绕「为什么越懂事的孩子越容易吃亏」的家庭教育话题讨论单页，归入社会事件 · 公共议题组；友链真源 `friendlinks.json` 补登记，首提交时间 `2026-12-19T15:23:44Z`。
- `scripts/verify.cjs` 同步把 society 组数量断言由 8 调整为 9，`FL_SINCE` 补 `docile-kid-loses-out / 2026-12-19`；本地 `verify.cjs`、`verify-friendlinks.mjs`、`verify-readme-i18n.mjs` 全绿（`verify-since-online.mjs` 受 API 限流跳过，不构成通过依据）。

## 2026-12-19 · 友链真源化：单一 friendlinks.json + 生成器 + 跨仓自动分发

- 新增 `friendlinks.json` 作为友链唯一真源：23 个站点的分类归属、名称、简介、链接（有 Pages 用站点地址、无 Pages 用仓库地址）、仓库首次提交时间（UTC）、适配器类型。根站 `index.html` 的友链区块改由 `scripts/gen-friendlinks.mjs` 渲染，不再手改。
- 新增 `scripts/friendlinks-cards.css`：卡片样式从页面抽离，根站与所有子站共用同一份，杜绝样式漂移。
- 新增 `scripts/sync-friendlinks.mjs` 与 `.github/workflows/sync-friendlinks.yml`：真源变更（push main）／每日 03:17 UTC 兜底／手动 dispatch 时，通过 GitHub API 把友链区块分发到各静态站点仓库。直推 main，幂等（渲染结果与线上一致则不产生提交），并发 3 个仓库，单仓失败记入 summary 不影响其它仓，写 ref 前重取 head、遇 409/422 重试。
- 2026-12-19 首轮分发结果：`crab-pain` 先行试点（4 页）线上校验通过后全量执行，19 个仓库更新成功；当时 `android-daily-checkin-reminder`、`investment-formulas`（无 HTML 页面）与 `shuangxiugou`（React 动态页脚）尚无适配器，已于同日补齐，现 23 站全部自动同步、无 manual/skip。
- 补齐三类载体适配器，实现全站闭环：① HTML 页面（替换 `FLN-CARDS` 标记块，无标记的按 `<style id="friend-links-cards">`+`<section id="friend-links">` 结构重写，重复 START 一并吞掉）；② README 友链段（`investment-formulas`、`android-daily-checkin-reminder`、`git-github-tutorial`，替换 `## 友链` 至下一个 `##` 之前，含 4 类 + 站点入口）；③ React 动态页脚（`shuangxiugou` 的 `friend-links-footer.js`，重写 `LINKS`/`CATEGORIES`/`LINK_CAT`，非本账号外链原样保留）。
- 分发前按仓库 Pages 的 `source.branch` 决定写入分支，不再一律写默认分支：`visa-mastercard-balance-ledger` 的 Pages 源为 `gh-pages`（legacy 构建），此前写 main 导致线上停在旧构建，改为写 `gh-pages` 后线上恢复 23 张卡片。
- 全量复核：`--dry-run` 汇总 `up-to-date=23`，无待更新、无人工项；线上抽检 `visa-mastercard-balance-ledger`、`parenting-switch-refund-debate` 均为 23 卡 / 5 组（含站点入口）/ 区块内自引用 0 / `FLN-CARDS:START` 唯一。
- 双休购页脚脚本的引用版本参数改为内容哈希（`friend-links-footer.js?v=<sha1 前 8 位>`），不再手写递增：脚本内容变化时版本号必变，浏览器不会拿到旧缓存；脚本未变时也会校准版本号，保持幂等。
- 各站友链区块统一为根站模板：4 组分类 + 站点入口、剔除自引用、组内按仓库首次提交时间从旧到新，卡片 23 张；`data-src-btn` 仍指向各自仓库。
- 防自证口径不变：`firstCommitUtc` 来自 GitHub API 各仓库首次 commit 的 author date，不以根站自身表格自证；修改真源日期前仍须跑 `scripts/verify-since-online.mjs`。

## 2026-12-18 · 友链时间线纠错：修正 4 处首提交日期、三组组内重排、校验防自证

- 复核 b3a51a1 发现 `FL_SINCE` 有 4 处日期与仓库事实不符，连带三组组内顺序整体错误：`why-i-like-korea` 记为 2026-12-13（实际 2026-11-13）、`crab-pain` 记为 2026-12-05（实际 2026-12-04）、`tunnel-fire-escape` 与 `tunnel-fire-escape-sim` 均记为 2026-12-13（实际 2026-12-05 / 2026-12-06）。日期既是排序依据、又被自身断言校验，属自证循环，故三套校验全绿也拦不住错误。
- 口径统一：一律取各仓库**首次 commit 的 author date（GitHub 提交时间，UTC 日期）**，不按「加入根站时间」、不按「仓库创建时间」；同日按精确提交时间先后排序。`shuangxiugou` 仓库创建 2026-09-29 但首次 commit 为 2026-10-14（历史重写），按首次 commit 计。
- 组内重排（分类与计数不变，tools 5 / safety 6 / society 7 / data 5）：安全组改为 `tunnel-fire-escape` → `tunnel-fire-escape-sim` → `12321` → 南京 2·23 → 车主年检 → 手机被盗；社会组改为莆田名单 → `crab-pain` → `jp-attacks` → 戒网瘾学校 → 师生冲突 → Switch 退货 → 女儿自信；数据组改为 ETC → 双休购 → 婚恋核查 → 哈韩理由 → 成都地铁。
- 新增 `scripts/verify-since-online.mjs`：用 GitHub API 直接拉各仓库首次 commit 与 `FL_SINCE` 逐条比对，把「表」与「事实」解耦；不接入 CI（避免 API 限流或网络抖动阻断构建），修改时间表前须本地跑通。`scripts/verify.cjs` 的 `FL_SINCE` 注释同步写明口径与来源。
- 本地三套校验全绿（verify.cjs / verify-friendlinks.mjs / verify-readme-i18n.mjs）。

## 2026-12-18 · 友链按仓库首次提交时间重排，分类归位与数量断言修正

- 逐仓库核对账号下 23 个自有项目（剔除 fork 的 QPetGamesWeb），组内卡片按仓库首次提交时间从旧到新重排：安全组由 5 调整为 6（南京 2·23 火灾复盘归入维权安全组），数据组由 6 调整为 5（`crab-pain` 归入社会议题组）。
- 纠正原数据组/社会议题组内的错位卡片：ETC 对比 → 双休购 → 婚恋核查 → 成都地铁 → 哈韩理由；社会议题组按莆田名单 → 两起事件 → 戒网瘾学校 → 螃蟹痛觉 → 师生冲突 → Switch 退货 → 女儿自信排序。
- `scripts/verify.cjs` 同步更新分类数量（tools 5 / safety 6 / society 7 / data 5）与 `FL_SINCE` 时间线断言；本地三套校验全绿。

## 2026-12-15 · c253c22 · 两个友链改用正式 Pages 站点链接

- 站长核查账号下以 `dujeongil-galaxy.github.io` 域名为准的 Pages 覆盖：19 个可访问站点，17 个已用站点链接；`baoli-nianjian-weiquan`（车主年检维权）与 `visa-mastercard-balance-ledger`（卡余额账本）此前挂的是 github.com 仓库页，实测两者已有正式站点（200、标题正常），按站长指令改成对应 github.io 站点链接。
- `QPetGamesWeb`（QQ 宠物 SWF 收藏）未开 Pages、域名下 404，站长明确放任不管，不新增友链；`android-daily-checkin-reminder` / `git-github-tutorial` / `investment-formulas` 无 Pages，仓库页链接合理，不动。
- `scripts/verify.cjs` 新增断言：这两个 slug 必须指向 github.io 站点、不得残留 github.com 仓库页；同步更新组内乱序故障注入正则（visa 新 href）。三套校验全绿。
- CI #955（站点一致性校验）确认为 SUCCESS，上一轮遗留项收尾完成。

## 2026-12-15 · 7563209 · 首页友链按主题分类 + 导航断言修复

- 站长反馈友链越来越多、平铺太乱。22 个友链按主题分 4 类：教程·工具·理财（5）、安全·维权·应急（5）、社会事件·公共议题（6）、数据·观察·随笔（6）。
- 布局：左侧 sticky 分类导航（桌面）/ 顶部横排 chips（手机），右侧分组卡片；保持单一 `fl-grid` 容器，`fl-cat` 标题跨整行分隔，不改 `fl-card`/`src-btn` 结构。组内按首次加入日期从旧到新排列（同日按既有顺序），日期取自 git 历史，不新增字段。
- `scripts/verify.cjs` 新增友链分类结构断言：4 分类 id/文案/数量、左侧导航锚点、卡片总数、组内时间线非递减 + 2 项故障注入（组内乱序、删分类标题均判红）。
- 顺带修复基线 CI 红灯：12-14 加的「网络诊断」链接让导航区变成 3 个链接，但校验断言仍写死 2 个，导致 #22/#23 workflow 失败。断言改为 3 个链接并逐项核对文案与目标。
- 验证：三套校验全绿；无头浏览器实测桌面（左导航 sticky 186px + 右分组）与手机（横排导航 + 单列卡片）布局正常，22 卡齐全。

## 2026-12-10 · 新增 Android 每日打卡提醒友链

- 全站友链区新增 https://github.com/dujeongil-galaxy/android-daily-checkin-reminder，与账号下其他仓库相互挂链；多语页面按语种显示卡片文案。
- 该仓库为纯 Android 源码、无 GitHub Pages，按约定挂 GitHub 仓库页。

## 2026-12-10 · 新增 Visa / Mastercard 多币种余额账本友链

- 全站友链区新增 https://github.com/dujeongil-galaxy/visa-mastercard-balance-ledger，与账号下其他仓库相互挂链；多语页面按语种显示卡片文案。
- WorkBuddy 托管项目按站长约定只挂 GitHub 仓库页，不挂托管域名。


## 2026-12-10 · b90f75a · 全站源码按钮 + 暴力年检链接修正

- 每个网页挂指向本仓库 GitHub 的源码按钮（a[data-src-btn="1"]），四语文案；新增 verify-friendlinks.mjs 断言 + 故障注入（删按钮必判红）。
- 友链清单里暴力年检从 Pages 改 GitHub 仓库链接。

## 2026-12-10 · 9b4294a · 全站统一友链卡片

- 所有网页页脚统一为卡片式友链（17 个账号内项目互推，按页面语言显示四语文案，跳过本站自身）。
- 删除此前批量插入的纯文字链区块；全站禁止 qpet，新增 scripts/verify-friendlinks.mjs 机器断言（含故障注入）。
# CHANGELOG · dujeongil-galaxy.github.io（根仓库）

本文件自 2026-11-20 起建立，逐条记录根页面的实际改动，条目附真实提交哈希与提交时间。

## 2026-12-03

### `4b26548` · 2026-12-03 · fix: 首页文案「双不休」改为「双休」，消除承诺表述歧义

- 起因：上一轮 `bdccaf1` 写入的「『双不休』是招聘话术里最难核实的一类承诺」逻辑拧巴——招聘承诺的是「双休」，没人「承诺双不休」。站长指出后按站长指定改为「双休」二字，句子其余部分原样不动（「官方不说、门店各排、员工不敢讲」）。
- `index.html`：该句「双不休」→「双休」。
- `scripts/verify.cjs`：新增两条文案口径断言——不得出现「双不休」、必须含「『双休』是招聘话术里最难核实的一类承诺」，防止退化回拧巴表述。
- 验证：`node scripts/verify.cjs` 全绿；6 项故障注入（加回 aff / 删板块 / 退化成导航页 / 删 FAQPage / 删 UA 例外 / 文案退回「双不休」）全部判红。
- 注意：本条哈希 `4b26548` 指改动本体提交；CHANGELOG 回填是紧随其后的独立提交。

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
