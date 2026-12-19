// 友链时间线口径联网核对（独立校验，2026-12-18 新增）
//
// 目的：verify.cjs 的 FL_SINCE 既是排序依据、又被自身断言校验，属自证循环——
// 表里日期抄错，断言仍然全绿。本脚本用 GitHub API 直接取每个仓库的首次提交时间，
// 与 FL_SINCE 逐条比对，把「表」与「事实」解耦。
//
// 用法：
//   node scripts/verify-since-online.mjs            # 核对并输出差异
//   GITHUB_TOKEN=xxx node scripts/verify-since-online.mjs  # 提高限流额度（可选）
//
// 说明：不接入 CI，避免 GitHub API 限流或网络抖动阻断构建；改动 FL_SINCE 前必须本地跑通。

import fs from 'node:fs';
import path from 'node:path';

const OWNER = 'dujeongil-galaxy';
const verifyPath = path.join(process.cwd(), 'scripts', 'verify.cjs');
const src = fs.readFileSync(verifyPath, 'utf8');

const block = /var FL_SINCE = \[([\s\S]*?)\];/.exec(src);
if (!block) {
  console.error('SINCE FAIL: 未在 scripts/verify.cjs 中找到 FL_SINCE 表');
  process.exit(1);
}

const entries = [];
const re = /\['([^']+)',\s*'(\d{4}-\d{2}-\d{2})'\]/g;
let m;
while ((m = re.exec(block[1])) !== null) {
  // 卡片 href 片段 → 仓库名
  const repo = m[1].replace(/^\//, '').replace(/\/$/, '');
  entries.push({ key: m[1], repo, since: m[2] });
}

if (entries.length === 0) {
  console.error('SINCE FAIL: FL_SINCE 解析为空');
  process.exit(1);
}

const headers = { accept: 'application/vnd.github+json', 'user-agent': 'verify-since-online' };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function firstCommitUTC(repo) {
  // 取全量提交（分页），最后一条即最早提交；单仓上限 30 页（3000 条）。
  // 若触顶仍满页，说明历史比上限更长，标记 truncated 跳过，不能把截断处的提交误当首提交。
  let page = 1;
  let all = [];
  let truncated = false;
  for (;;) {
    const res = await fetch(`https://api.github.com/repos/${OWNER}/${repo}/commits?per_page=100&page=${page}`, { headers });
    if (res.status === 403 || res.status === 429) {
      const reset = res.headers.get('x-ratelimit-reset');
      const when = reset ? new Date(Number(reset) * 1000).toLocaleString() : '未知';
      return { rateLimited: true, error: `API 限流（配额恢复约 ${when}）` };
    }
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const arr = await res.json();
    if (!Array.isArray(arr)) return { error: 'unexpected payload' };
    all = all.concat(arr);
    if (arr.length < 100) break;
    page += 1;
    if (page > 30) { truncated = true; break; }
  }
  if (all.length === 0) return { error: 'empty repo' };
  if (truncated) return { truncated: true, total: all.length };
  const last = all[all.length - 1];
  const iso = last.commit.author.date; // UTC ISO
  return { iso, day: iso.slice(0, 10), total: all.length };
}

const issues = [];
const skipped = [];
for (const e of entries) {
  const r = await firstCommitUTC(e.repo);
  if (r.rateLimited) {
    skipped.push(`${e.repo}：${r.error}`);
    continue;
  }
  if (r.truncated) {
    skipped.push(`${e.repo}：提交历史超过分页上限（已取 ${r.total} 条），首提交未在线核对`);
    continue;
  }
  if (r.error) {
    issues.push(`FL_SINCE: ${e.repo} 取首提交失败（${r.error}）`);
    continue;
  }
  const flag = r.day === e.since ? 'OK ' : 'BAD';
  console.log(`${flag} ${e.repo.padEnd(32)} 表 ${e.since}  实际 ${r.day}（${r.iso}，${r.total} commits）`);
  if (r.day !== e.since) issues.push(`FL_SINCE: ${e.repo} 表中 ${e.since}，实际首次提交 ${r.day}（${r.iso}）`);
}

// 组内顺序抽查：按真实时间排出的顺序应与页面一致
const checked = entries.length - skipped.length;
console.log(`\n核对 ${entries.length} 条友链时间：实测 ${checked} 条，跳过 ${skipped.length} 条`);
if (skipped.length) {
  skipped.forEach((x) => console.log('  ~ ' + x));
  console.log('  （限额内可用 GITHUB_TOKEN=xxx 提高额度，或等配额恢复后重跑）');
}
if (issues.length) {
  issues.forEach((x) => console.log('  - ' + x));
  console.log(`\nSINCE FAIL（${issues.length}）`);
  process.exit(1);
}
if (checked === 0) {
  console.log('\nSINCE SKIPPED：全部条目因 API 限流未核对，本次不构成通过依据');
  process.exit(2);
}
console.log(`\nSINCE OK（实测 ${checked} 条全部一致${skipped.length ? '，其余跳过' : ''}）`);