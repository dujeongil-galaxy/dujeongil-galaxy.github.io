/* 友链卡片日期口径（2026-12-30 站长明确，长期有效）：
 *   - 上线日期 = 仓库首次提交 author date（UTC），一经登记不随同步变化；
 *   - 最后更新日期 = 最后一次「实质内容提交」author date（UTC），
 *     必须排除友链自动同步提交（chore(friendlinks): 友链区块同步根站真源… 等）。
 * 新增站点（discover-friendlinks.mjs）与日期核对都按此口径；
 * 同步友链（sync-friendlinks.mjs / friendlinks-sync 工作流）产生的同步提交不刷新更新日期。
 *
 * ESM 用 `import rule from './friendlink-commit-rule.cjs'`，CJS 用 `require('./friendlink-commit-rule.cjs')`。
 */
'use strict';

const SYNC_COMMIT_MESSAGE = 'chore(friendlinks): 友链区块同步根站真源（4 组分类 + 站点入口）';

const SYNC_PATTERNS = [
  /^chore\(friendlinks\):\s*友链区块同步根站真源/,
  /^friendlinks:\s*自动收录新站/,
  /^chore:\s*add .* friend link$/i,
];

function firstLine(message) {
  return String(message || '').split('\n')[0].trim();
}

/* 是否为「友链同步提交」（不刷新卡片更新日期） */
function isFriendlinkSyncCommit(message) {
  const m = firstLine(message);
  return SYNC_PATTERNS.some((re) => re.test(m));
}

function normalizeUtc(date) {
  const d = date ? new Date(date) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/* 从按时间倒序（新→旧）排列的提交数组中挑出最后一次实质内容提交。
 * 返回 { sha, utc, title }，全为同步提交时返回 null。 */
function pickLastSubstantiveCommit(commits) {
  if (!Array.isArray(commits)) return null;
  for (const c of commits) {
    const title = firstLine(c && (c.title || c.commit?.message));
    if (!title || isFriendlinkSyncCommit(title)) continue;
    const utc = normalizeUtc(c && (c.utc || c.commit?.author?.date || c.commit?.committer?.date));
    const sha = String(c && (c.sha || '')).trim();
    if (!utc || !sha) continue;
    return { sha, utc, title };
  }
  return null;
}

module.exports = {
  SYNC_COMMIT_MESSAGE,
  SYNC_PATTERNS,
  firstLine,
  isFriendlinkSyncCommit,
  normalizeUtc,
  pickLastSubstantiveCommit,
};
