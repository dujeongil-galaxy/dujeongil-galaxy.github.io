/* 友链卡片日期口径（2026-12-30 站长最终明确，长期有效）：
 *   - 上线日期 = 仓库首次提交 author date（UTC），一经登记不随同步变化；
 *   - 最后更新日期 = 最后一次「Pages 访客可见内容变化」的 author date（UTC）。
 *
 *   计入：HTML/CSS/JS（页面实际运行的脚本）、页面文案、数据文件、图片/字体/音视频等上线内容。
 *   不计入：仅 README / 许可声明 / CHANGELOG 记账 / 友链同步 / CI、脚本、校验文件变化。
 *
 *   判定以提交实际改动文件为准（而非只看提交标题），同时显式排除友链同步提交
 *   （它们会改 HTML 友链区块，但不算本站内容更新）。
 *   新增站点（discover-friendlinks.mjs）与日期核对都按此口径；
 *   同步友链（sync-friendlinks.mjs / friendlinks-sync 工作流）产生的提交不刷新更新日期。
 *
 * ESM 用 `createRequire(import.meta.url)('./friendlink-commit-rule.cjs')`，CJS 用 `require(...)`。
 */
'use strict';

const SYNC_COMMIT_MESSAGE = 'chore(friendlinks): 友链区块同步根站真源（4 组分类 + 站点入口）';

const SYNC_PATTERNS = [
  /^chore\(friendlinks\):\s*友链区块同步根站真源/,
  // 友链区块同步 / 注入 / 片段 / 样式 / 友链四语字典重建：均属友链同步范畴，不算本站内容更新
  /^[a-z]+\(friendlinks\)(?:\([^)]*\))?:/i,
  /^friendlinks(?:\([^)]*\))?:/i,
  /^fix\(i18n\):\s*[^\n]*(友链|friendlinks)/i,
  /^(chore|style):\s*[^\n]*友链/i,
  /^友链(互挂|去重|补充|同步|区块|注入|整理|补全)/,
  // 仅 README / 许可声明 / CHANGELOG 记账 / CI：访客看不到，不算内容更新
  /^docs(\([^)]*\))?:\s*README 加许可声明/i,
  /^docs(\([^)]*\))?:\s*(记账|bookkeeping|CHANGELOG|更新日志)/i,
  /^ci(\([^)]*\))?:/i,
  // 仅刷写页面「最后更新日期」的记账式提交，不算内容更新
  /^chore:\s*[^\n]*(最后更新日期|更新日期)统一/i,
  /friend link/i,
  /每页挂本仓库源码按钮/,
  /全站统一友链卡片/,
  /页脚增加友链导航/,
  /友链改为卡片网格/,
  /并入友链与 README 规则/,
  /^feat\(links\):\s*友链/,
  /^feat\(footer\):\s*(友链|友情链接)/,
  /友链加入/,
  /新增源码按钮/,
  /^fix\(links\):\s*[^\n]*友链/,
  /^feat\(seo\):\s*仓库.*改名/,
  /^fix:\s*sync i18n dictionary/i,
  // 仓库更名同步 canonical/og/sitemap/Issue 链接（仅元数据与链接，无访客内容变化）
  /^refactor:\s*仓库更名为[^\n]*canonical/i,
];

function firstLine(message) {
  return String(message || '').split('\n')[0].trim();
}

/* 是否为「友链同步 / 记账 / 非内容类提交」（虽可能改页面友链区块，但不刷新更新日期） */
function isFriendlinkSyncCommit(message) {
  const m = firstLine(message);
  return SYNC_PATTERNS.some((re) => re.test(m));
}
const isExcludedCommitMessage = isFriendlinkSyncCommit;

/* 明确不计入 Pages 访客内容的文件路径 */
const EXCLUDED_FILE_PATTERNS = [
  // 文档与记账
  /^(README|CHANGELOG|PITFALLS|BUG-ROOT-CAUSES|LICENSE|CONTRIBUTING|最近更新|员工实测)/i,
  /(^|\/)(README|CHANGELOG|PITFALLS|BUG-ROOT-CAUSES|LICENSE|CONTRIBUTING|最近更新|员工实测)(\.|$)/i,
  /(^|\/)PITFALLS?(\.|$)/i,
  // CI / 仓库配置 / SEO 元文件
  /^\.github\//i,
  /^\.git(hooks|attributes|ignore|modules)$/i,
  /^\.(nojekyll|htaccess)$/i,
  /^(CNAME|robots\.txt|sitemap.*\.xml)$/i,
  // 工程与依赖配置
  /^(package(-lock)?\.json|yarn\.lock|pnpm-lock\.yaml|tsconfig[^/]*|jsconfig[^/]*|\.eslintrc[^/]*|\.prettierrc[^/]*)$/i,
  /(^|\/)(package(-lock)?\.json|yarn\.lock|pnpm-lock\.yaml|tsconfig[^/]*|\.eslintrc[^/]*)$/i,
  /(^|\/)(vite|webpack|rollup|postcss|tailwind|jest|vitest)\.config\./i,
  // 校验 / 构建 / 分发 / 安装脚本与友链真源
  /(^|\/)(verify|test-|check-|i18n_verify|gen-|sync-|discover-|build-|install-|audit)[^/]*$/i,
  /(^|\/)scripts\//i,
  /^friendlinks\.json$/i,
];
/* scripts/ 下确属页面运行时的 JS（如 scripts/live-friendlinks.js）例外计入；Node 校验脚本一律排除 */
const RUNTIME_SCRIPT = /^scripts\/[^/]+\.js$/i;

const CONTENT_EXT = /\.(html?|css|js|json|csv|tsv|xml|md|svg|png|jpe?g|gif|webp|avif|ico|mp4|webm|mp3|ogg|woff2?|ttf|otf|eot|pdf)$/i;
const NODE_SCRIPT = /\.(mjs|cjs|py|sh|ps1|bat)$/i;

function isPagesContentFile(filename) {
  const f = String(filename || '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (!f || NODE_SCRIPT.test(f)) return false;
  if (RUNTIME_SCRIPT.test(f) && !/(verify|test-|check-|sync-|gen-|build-|audit)/i.test(f)) return true;
  if (EXCLUDED_FILE_PATTERNS.some((re) => re.test(f))) return false;
  return CONTENT_EXT.test(f);
}

/* 提交是否包含 Pages 访客可见内容变化。
 * args: { message, files: string[] }（files 来自 GitHub commit.stats 的 filename 列表） */
function isPagesContentCommit(args) {
  if (!args || isFriendlinkSyncCommit(args.message)) return false;
  const files = Array.isArray(args.files) ? args.files : [];
  return files.some(isPagesContentFile);
}

function normalizeUtc(date) {
  const d = date ? new Date(date) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/* 从按时间倒序（新→旧）排列、且已附 files 数组的提交中挑出最后一次 Pages 内容提交。
 * 返回 { sha, utc, title, files }，没有则返回 null（标待核，禁止估算）。 */
function pickLastPagesCommit(commits) {
  if (!Array.isArray(commits)) return null;
  for (const c of commits) {
    const title = firstLine(c && (c.title || c.commit?.message));
    const files = Array.isArray(c?.files) ? c.files : [];
    if (!isPagesContentCommit({ message: title, files })) continue;
    const utc = normalizeUtc(c && (c.utc || c.commit?.author?.date || c.commit?.committer?.date));
    const sha = String(c && (c.sha || '')).trim();
    if (!utc || !sha) continue;
    return { sha, utc, title, files };
  }
  return null;
}

/* 兼容旧入口：只按提交标题挑最后一次非同步提交（discover 不使用此入口） */
function pickLastSubstantiveCommit(commits) {
  if (!Array.isArray(commits)) return null;
  for (const c of commits) {
    const title = firstLine(c && (c.title || c.commit?.message));
    if (!title || isFriendlinkSyncCommit(title)) continue;
    const utc = normalizeUtc(c && (c.utc || c.commit?.author?.date || c.commit?.committer?.date));
    const sha = String(c && (c.sha || '')).trim();
    if (!utc || !sha) continue;
    return { sha, utc, title, files: Array.isArray(c?.files) ? c.files : [] };
  }
  return null;
}

module.exports = {
  SYNC_COMMIT_MESSAGE,
  SYNC_PATTERNS,
  EXCLUDED_FILE_PATTERNS,
  CONTENT_EXT,
  firstLine,
  isFriendlinkSyncCommit,
  isExcludedCommitMessage,
  isPagesContentFile,
  isPagesContentCommit,
  normalizeUtc,
  pickLastPagesCommit,
  pickLastSubstantiveCommit,
};
