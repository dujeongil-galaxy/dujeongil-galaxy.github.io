/* 自动发现并收录新站。
 * 目的：新站上线后不再需要人工登记真源——本脚本把 owner 名下「有 Pages、未登记」的公开仓库补进 friendlinks.json，
 *       之后由 gen-friendlinks.mjs 重渲染根站、由 sync-friendlinks.mjs 分发到各站，形成完整自动闭环。
 *
 * 判据（全部满足才收录）：
 *   1. 非 fork、非 archived、非 disabled、public；
 *   2. has_pages === true，且站点首页可访问（HTTP 200）；
 *   3. 仓库名不等于根站仓库名（根站本身不进友链）；
 *   4. 未出现在真源 sites 或 autoDiscover.exclude 名单里。
 *
 * 名字与简介不再手写：取站点页面 <title> 与 <meta name="description">，取不到才退回仓库名。
 * 分类默认用 autoDiscover.category（默认「数据 · 观察 · 随笔」），收录后可在真源里手工改分类。
 *
 * 用法：
 *   node scripts/discover-friendlinks.mjs            # 只报告，不写盘
 *   node scripts/discover-friendlinks.mjs --write    # 写入 friendlinks.json（不改页面，需再跑 gen-friendlinks.mjs --write）
 * 环境变量：
 *   FL_SYNC_TOKEN / GITHUB_TOKEN  —— 有则认证（限额 5000/h），无则匿名（60/h，仓库多时易触顶）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const rule = createRequire(import.meta.url)('./friendlink-commit-rule.cjs');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOKEN = process.env.FL_SYNC_TOKEN || process.env.GITHUB_TOKEN || '';
const API = 'https://api.github.com';
const WRITE = process.argv.includes('--write');

function headers() {
  const h = { Accept: 'application/vnd.github+json', 'User-Agent': 'friendlinks-discover' };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  return h;
}

async function apiGet(url) {
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub API ${res.status} ${url} ${body.slice(0, 120)}`);
  }
  return res;
}

async function listRepos(owner) {
  const out = [];
  for (let page = 1; page <= 20; page += 1) {
    const res = await apiGet(`${API}/users/${owner}/repos?per_page=100&type=owner&page=${page}`);
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) break;
    out.push(...items);
    if (items.length < 100) break;
  }
  return out;
}

/* 仓库「上线 / 最后更新」日期口径（2026-12-30 站长最终明确，长期有效）：
 *   first = 首提交 author date（UTC，GitHub 只给正序分页：读 Link 头末页取 1 条）；
 *   last  = 最后一次「Pages 访客可见内容变化」提交 author date（UTC）。
 *   从首页倒序翻页，逐条取 /commits/{sha} 的实际改动文件，按
 *   scripts/friendlink-commit-rule.cjs 排除 README / 许可 / 记账 / 友链同步 / CI 脚本校验类提交。
 * 返回 { first, last, lastSha, lastTitle }；取不到首提交返回 null，
 * 取不到 Pages 内容提交则 lastSha/lastTitle 留空（不估算，不拿同步提交冒充）。 */
async function commitDatesUtc(owner, repo) {
  const head = await fetch(`${API}/repos/${owner}/${repo}/commits?per_page=1`, { headers: headers() });
  if (head.status === 409) return null; // 空仓库
  if (!head.ok) throw new Error(`commits ${head.status} ${owner}/${repo}`);
  const link = head.headers.get('link') || '';
  const last = /[?&]page=(\d+)>;\s*rel="last"/.exec(link);
  let commits;
  if (last) {
    const res = await apiGet(`${API}/repos/${owner}/${repo}/commits?per_page=1&page=${last[1]}`);
    commits = await res.json();
  } else {
    commits = await head.json();
  }
  if (!Array.isArray(commits) || !commits.length) return null;
  const first = rule.normalizeUtc(commits[0]?.commit?.author?.date || commits[0]?.commit?.committer?.date);
  if (!first) return null;

  let content = null;
  for (let page = 1; page <= 30 && !content; page += 1) {
    const arr = await (await apiGet(`${API}/repos/${owner}/${repo}/commits?per_page=100&page=${page}`)).json();
    if (!Array.isArray(arr) || !arr.length) break;
    for (const c of arr) {
      const title = rule.firstLine(c?.commit?.message);
      if (rule.isExcludedCommitMessage(title)) continue; // 友链同步/记账类直接跳过，省一次详情请求
      const detail = await (await apiGet(`${API}/repos/${owner}/${repo}/commits/${c.sha}`)).json();
      const files = Array.isArray(detail.files) ? detail.files.map((f) => f.filename) : [];
      if (!rule.isPagesContentCommit({ message: title, files })) continue;
      content = {
        sha: c.sha,
        utc: rule.normalizeUtc(c?.commit?.author?.date || detail.commit?.author?.date),
        title,
      };
      break;
    }
    if (arr.length < 100) break;
  }
  // 全仓找不到 Pages 内容提交：不估算、不拿同步提交冒充，留空待核
  return {
    first,
    last: content ? content.utc : '',
    lastSha: content ? content.sha : '',
    lastTitle: content ? content.title : '',
  };
}

function clip(s, n) {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n).trimEnd() + '…' : t;
}

function clean(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* 站点名兜底黑名单：这些词说明页面没给出真正的站名 */
const GENERIC_NAME = new Set(['首页', '主页', 'home', 'index', '内容索引', '目录', '文档', '欢迎', 'welcome', 'untitled', 'new page']);

/* 站名优先级：og:title → h1 → title 分段；全部无效时取简介首句，再退回仓库名。
 * 目的：避免把「内容索引 | 仓库名」这类模板标题直接塞进友链。 */
function pickName(html, slug) {
  const cands = [];
  const og = /<meta[^>]+property=["']og:title["'][^>]+content=["']([\s\S]*?)["']/i.exec(html);
  if (og) cands.push(og[1]);
  for (const m of html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)) cands.push(m[1]);
  const tm = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (tm) tm[1].split(/[|｜·・]\s*|\s+[-–—]\s+/).forEach((seg) => cands.push(seg));
  for (const raw of cands) {
    const t = clean(raw);
    if (t.length < 2) continue;
    if (t.toLowerCase() === String(slug).toLowerCase()) continue;
    if (t.toLowerCase().includes('github')) continue;
    if (GENERIC_NAME.has(t.toLowerCase())) continue;
    return clip(t, 28);
  }
  return '';
}

/* 简介首句，作为站名兜底 */
function firstClause(desc) {
  const t = clean(desc).split(/[。；;：:，,（(]/)[0].trim();
  return t.length >= 4 ? clip(t, 28) : '';
}

/* 判断仓库里有没有可分发的 HTML 源文件（docs/index.html 也算）。
 * 纯 Markdown 仓库由 Pages 构建出页面，源里没有 HTML，sync 会空转，这里标成 pending。 */
async function hasHtmlSource(owner, repo, branch) {
  try {
    const res = await apiGet(`${API}/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch || 'main')}?recursive=1`);
    const tree = (await res.json()).tree || [];
    return tree.some((n) => n.type === 'blob' && /\.html?$/i.test(n.path) && !n.path.startsWith('.') && n.size > 800);
  } catch {
    return true; // 取不到就按 html 处理，宁可空转也不漏分发
  }
}

/* 从站点页面取站名与简介；不可达则返回空，交给调用方回退 */
async function readSiteMeta(url, slug) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'friendlinks-discover' } });
    if (!res.ok) return { ok: false, name: '', desc: '' };
    const html = await res.text();
    const dm = /<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i.exec(html)
      || /<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["']/i.exec(html);
    const desc = dm ? clip(clean(dm[1]), 42) : '';
    const name = pickName(html, slug) || firstClause(desc);
    return { ok: true, name, desc };
  } catch {
    return { ok: false, name: '', desc: '' };
  }
}

async function main() {
  const model = JSON.parse(fs.readFileSync(path.join(ROOT, 'friendlinks.json'), 'utf8'));
  const cfg = model.autoDiscover || {};
  if (cfg.enabled === false) {
    console.log('autoDiscover.enabled=false，跳过自动发现');
    process.exit(0);
  }
  const owner = model.owner;
  const category = cfg.category || 'fl-cat-data';
  const exclude = new Set((cfg.exclude || []).map(String));
  const known = new Set(Object.keys(model.sites || {}));
  const cat = (model.categories || []).find((c) => c.id === category);
  if (!cat) {
    console.error(`真源里没有分类 ${category}，请检查 autoDiscover.category`);
    process.exit(2);
  }

  const repos = await listRepos(owner);
  const pagesRepos = repos.filter((r) => r && !r.fork && !r.archived && !r.disabled && r.has_pages && r.visibility !== 'private');

  const added = [];
  for (const r of pagesRepos) {
    const slug = r.name;
    if (slug === model.rootRepo || known.has(slug) || exclude.has(slug)) continue;
    const url = `https://${owner}.github.io/${slug}/`;
    const meta = await readSiteMeta(url, slug);
    if (!meta.ok) {
      console.log(`跳过 ${slug}：${url} 不可访问（可能尚未发布）`);
      continue;
    }
    const dates = await commitDatesUtc(owner, slug);
    if (!dates) {
      console.log(`跳过 ${slug}：取不到首次提交时间`);
      continue;
    }
    const adapter = (await hasHtmlSource(owner, slug, r.default_branch)) ? 'html' : 'pending';
    const entry = {
      name: meta.name || slug,
      desc: meta.desc ? `—— ${meta.desc}` : `—— ${slug}`,
      url,
      repo: `${owner}/${slug}`,
      hasPages: true,
      adapter,
      firstCommitUtc: dates.first,
      lastCommitUtc: dates.last,
      lastCommitSha: dates.lastSha,
      lastCommitTitle: dates.lastTitle,
    };
    model.sites[slug] = entry;
    cat.items.push(slug);
    added.push([slug, entry]);
  }

  if (!added.length) {
    console.log(`自动发现：${pagesRepos.length} 个 Pages 仓库，均已登记，无新增`);
    process.exit(0);
  }

  console.log(`自动发现：新增 ${added.length} 个站点（归入 ${category}）`);
  for (const [slug, e] of added) console.log(`  + ${slug} · ${e.name} · 上线 ${e.firstCommitUtc} · 更新 ${e.lastCommitUtc} · ${e.url}`);

  if (!WRITE) {
    console.log('干跑结束；加 --write 写入 friendlinks.json，再跑 node scripts/gen-friendlinks.mjs --write');
    process.exit(1);
  }
  fs.writeFileSync(path.join(ROOT, 'friendlinks.json'), JSON.stringify(model, null, 2) + '\n', 'utf8');
  console.log('已写入 friendlinks.json');
}

main().catch((err) => {
  // 自动发现是增值步骤：限流、网络、API 变更都不应让同步链路变红，失败只告警
  console.error(`自动发现失败（不阻断分发）：${(err && err.message) || err}`);
  process.exit(0);
});
