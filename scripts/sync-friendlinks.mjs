#!/usr/bin/env node
/* 友链自动分发：把本仓库 friendlinks.json（唯一真源）分发到同账号下各站点仓库。
 * 由 .github/workflows/sync-friendlinks.yml 在真源变更时触发，也可本地手动跑。
 *
 * 环境变量：
 *   GITHUB_TOKEN / FL_SYNC_TOKEN  需具备对 dujeongil-galaxy 名下相关仓库的 contents:write
 *
 * 参数：
 *   --dry-run            只报告将要发生的变更，不写任何仓库
 *   --only=a,b           只处理指定 slug
 *   --include-pending    把 adapter=pending（README 类）的站点也列进报告
 *   --no-seed            关闭首次播种（新站页面还没有友链区时，不再自动插入友链块）
 *
 * 设计要点：
 *   - 幂等：渲染结果与目标文件现状一致时不产生提交（无空提交、无抖动）
 *   - 并发：默认 3 个仓库并行，单仓失败不阻断其它仓
 *   - 竞态：写 ref 前重取 head，遇 409/422 重新取 head 再试（最多 2 轮）
 *   - 边界：只替换 FLN-CARDS 标记块（首次为兼容旧格式做一次结构化替换），不触碰其它内容
 *   - 播种：站点首页完全没有友链区时，在 </body> 前插入完整块（含内联样式与标记），
 *           让新上线站点也能自动拿到友链；此后所有同步都走标记分支，不再碰结构
 *   - 日期口径（2026-12-30 最终）：本脚本产生的同步提交一律不刷新友链卡片「最后更新日期」，
 *     也不改写真源 friendlinks.json 的 lastCommitUtc / lastCommitSha / lastCommitTitle；
 *     更新日期只认最后一次 Pages 访客可见内容提交，判定见 scripts/friendlink-commit-rule.cjs
 *   - 推送前预检（2026-12-30 晚间）：四语站字典缺条目整仓停推（不推红灯）、译文页按人工字典
 *     同步友链区块、目标登记 readmeMaxLines 时保留精简 README（见 friendlink-i18n-tsv.mjs）
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { loadModel, patchHtml, detectI18n, detectI18nLang, patchReadme, patchFooterJs, renderFullBlock } from './gen-friendlinks.mjs';
import { parseTsvDict, tsvMissingTextNodes, tsvPatchedGeneratedPage } from './friendlink-i18n-tsv.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const API = 'https://api.github.com';
const OWNER = 'dujeongil-galaxy';
const CONCURRENCY = 3;
const MAX_FILES_PER_REPO = 30;

const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const SEED = !args.includes('--no-seed');
const onlyArg = args.find((a) => a.startsWith('--only='));
const ONLY = onlyArg ? onlyArg.slice(7).split(',').map((s) => s.trim()).filter(Boolean) : null;
const TOKEN = process.env.FL_SYNC_TOKEN || process.env.GITHUB_TOKEN;

// 仅供本机调试：部分机器安全软件会做 TLS 中间人，Node 内置 CA 校验会失败。
// GitHub Actions 环境不需要，也不要设置该变量。
if (process.env.FL_SYNC_INSECURE === '1') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

if (!TOKEN) {
  console.error('缺少 FL_SYNC_TOKEN / GITHUB_TOKEN，无法调用 GitHub API');
  process.exit(2);
}

async function gh(p, { method = 'GET', body, accept, raw } = {}) {
  const headers = {
    Authorization: `Bearer ${TOKEN}`,
    'User-Agent': 'friendlinks-sync',
    Accept: accept || 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const res = await fetch(API + p, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status} ${method} ${p} :: ${text.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return raw ? text : JSON.parse(text);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getHead(repo, branch) {
  const ref = await gh(`/repos/${OWNER}/${repo}/git/ref/heads/${encodeURIComponent(branch)}`);
  return ref.object.sha;
}

async function readFileRaw(repo, filePath, branch) {
  const q = branch ? `?ref=${encodeURIComponent(branch)}` : '';
  return gh(`/repos/${OWNER}/${repo}/contents/${encodeURI(filePath)}${q}`, {
    accept: 'application/vnd.github.raw',
    raw: true,
  });
}

/* 发布分支：Pages 若指向 gh-pages 等非默认分支，必须写该分支，否则线上不生效 */
async function resolvePublishBranch(repo, fallback) {
  try {
    const pg = await gh(`/repos/${OWNER}/${repo}/pages`);
    const b = pg && pg.source && pg.source.branch;
    if (b) return b;
  } catch (e) {
    /* 未开启 Pages 或无权读取 */
  }
  return fallback;
}

function isSeedTarget(filePath) {
  // 只在站点首页播种，避免改动多页站点的结构
  return /(^|\/)index\.html?$/i.test(filePath);
}

function seedHtml(model, html, opts) {
  const idx = html.toLowerCase().lastIndexOf('</body>');
  if (idx === -1) return '';
  const before = html.slice(0, idx);
  const sep = /\n$/.test(before) ? '' : '\n';
  return before + sep + renderFullBlock(model, opts) + '\n' + html.slice(idx);
}

/* 从 HTML 内联字典（如 crab-pain 的 const I18N = {...}）中按括号配对截取对象字面量 */
function extractInlineObject(html, varName) {
  const re = new RegExp(`(?:const|let|var)\\s+${varName}\\s*=\\s*\\{`);
  const m = re.exec(html);
  if (!m) return null;
  const start = m.index + m[0].length - 1;
  let depth = 0, quote = null, escaped = false;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (c === '\\') { escaped = true; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return html.slice(start, i + 1);
    }
  }
  return null;
}

/* 读取四语站点的 i18n 字典：独立 JS（assets/i18n.js）或 HTML 内联对象（inline:I18N），
 * 仅当真源配置了 i18nProfiles 时加载。失败时返回 null：渲染退化为无 i18n 属性，
 * 绝不因单站字典缺失阻断全量同步。 */
async function loadSiteDict(repo, branch, profile) {
  if (!profile || !profile.dict) return null;
  // 真源内联字典：dict 直接是 { lang: { html, attr } } 对象（如 theocracy-and-women 的 9 语），
  // 无需读取子站仓库文件。
  if (typeof profile.dict === 'object') return profile.dict;
  try {
    const inline = /^inline:([A-Za-z_$][\w$]*)$/.exec(profile.dict);
    if (inline) {
      const html = await readFileRaw(repo, profile.dictFile || 'index.html', branch);
      const literal = extractInlineObject(html, inline[1]);
      return literal ? vm.runInNewContext('(' + literal + ')', {}) : null;
    }
    const js = await readFileRaw(repo, profile.dict, branch);
    const sandbox = { window: {} };
    vm.runInNewContext(js, sandbox);
    const key = (profile.global || 'window.SITE_I18N').replace(/^window\./, '');
    return sandbox.window[key] || null;
  } catch {
    return null;
  }
}

/* 处理单个仓库：返回 {slug,status,commit,files:[],note} */
async function syncRepo(model, slug) {
  const site = model.sites[slug];
  const repo = slug;
  const result = { slug, adapter: site.adapter, status: 'noop', files: [], note: '' };

  if (site.adapter === 'pending') {
    result.status = 'pending';
    result.note = '暂无自动适配器，需人工或后续适配';
    return result;
  }

  const meta = await gh(`/repos/${OWNER}/${repo}`);
  const branch = await resolvePublishBranch(repo, meta.default_branch || 'main');
  const headSha = await getHead(repo, branch);
  const commit = await gh(`/repos/${OWNER}/${repo}/git/commits/${headSha}`);
  const treeSha = commit.tree.sha;
  const tree = await gh(`/repos/${OWNER}/${repo}/git/trees/${treeSha}?recursive=1`);

  const candidates = site.adapter === 'js-footer'
    ? []
    : (tree.tree || [])
      .filter((n) => n.type === 'blob' && /\.html?$/i.test(n.path) && !n.path.startsWith('.') && n.size > 800)
      .map((n) => n.path)
      .slice(0, 60);
  // README.md 是所有仓库的固定入口：31 站 README 统一挂四分类友链，因此即使仓库没有 html 页面也不跳过
  const readmes = (tree.tree || [])
    .filter((n) => n.type === 'blob' && /^README\.md$/i.test(n.path))
    .map((n) => n.path);
  if (!candidates.length && !readmes.length && site.adapter !== 'js-footer') {
    result.status = 'skip';
    result.note = '仓库内既没有 html 页面也没有 README.md';
    return result;
  }

  const profile = (model.i18nProfiles || {})[slug] || null;
  const dict = profile ? await loadSiteDict(repo, branch, profile) : null;
  // TSV 四语站：译文页由目标仓 i18n_build.py 按字典烘焙，根站只改中文源页，
  // 再用同一份字典同步译文页友链区块（字典缺条目则整仓停推，见下方预检）。
  const hasTsvDict = (tree.tree || []).some((n) => n.path === 'scripts/i18n-data.tsv');
  const tsvDict = hasTsvDict ? parseTsvDict(await readFileRaw(repo, 'scripts/i18n-data.tsv', branch)) : null;
  const writes = [];
  // noFriendLinks 站点只同步 README，不动网页（游戏页/画布页塞卡片会破版）
  const htmlTargets = site.noFriendLinks ? [] : candidates.filter((p) => !tsvDict || !/^(en|ja|ko)\//i.test(p));
  for (const filePath of htmlTargets) {
    if (writes.length >= MAX_FILES_PER_REPO) break;
    let html;
    try {
      html = await readFileRaw(repo, filePath, branch);
    } catch (e) {
      continue;
    }
    const i18n = detectI18n(html);
    const lang = detectI18nLang(profile, filePath);
    const opts = { selfSlug: slug, i18n, profile, dict, lang };
    if (html.indexOf('<section id="friend-links">') === -1 && html.indexOf('<!-- FLN-CARDS:START -->') === -1) {
      // 播种：站点首页还没有任何友链区（多为刚上线的仓库），在 </body> 前插入完整块，
      // 让新站无需人工改造即可拿到根站友链；只动首页，且只在完全没有友链区时执行。
      if (!SEED || !isSeedTarget(filePath)) continue;
      const seeded = seedHtml(model, html, opts);
      if (seeded) writes.push({ path: filePath, content: seeded });
      continue;
    }
    const patched = patchHtml(model, html, opts);
    if (patched.action === 'synced') {
      writes.push({ path: filePath, content: patched.html });
    }
  }

  // ② README 友链段（31 站统一入口：有 Pages 的挂网页，README 同步挂四分类，旧平铺名单直接替换）
  // README 只有一份，不受单仓库页面数上限约束，务必每次都校验
  {
    for (const p of readmes) {
      try {
        const md = await readFileRaw(repo, p, branch);
        const r = patchReadme(model, md, { selfSlug: slug, seed: SEED });
        if (r.action === 'synced' || r.action === 'seeded') writes.push({ path: p, content: r.md });
      } catch (e) {
        /* 单文件失败不阻断 */
      }
    }
  }

  // ③ React 动态页脚（双休购）
  if (site.adapter === 'js-footer' && writes.length < MAX_FILES_PER_REPO) {
    const scripts = (tree.tree || [])
      .filter((n) => n.type === 'blob' && /(^|\/)friend-links-footer\.js$/i.test(n.path))
      .map((n) => n.path);
    for (const p of scripts) {
      try {
        const js = await readFileRaw(repo, p, branch);
        const r = patchFooterJs(model, js, { selfSlug: slug });
        if (r.action === 'synced') writes.push({ path: p, content: r.js });
        // ④ 版本参数改用内容哈希，避免浏览器缓存旧友链（脚本未变也要校准版本号）
        {
          const ver = crypto.createHash('sha1').update(r.action === 'synced' ? r.js : js, 'utf8').digest('hex').slice(0, 8);
          const pages = (tree.tree || [])
            .filter((n) => n.type === 'blob' && /(^|\/)index\.html$/i.test(n.path) && !n.path.startsWith('.') && n.size < 3 * 1024 * 1024)
            .slice(0, 10)
            .map((n) => n.path);
          for (const page of pages) {
            try {
              const html = await readFileRaw(repo, page, branch);
              if (html.indexOf('friend-links-footer.js?v=') === -1) continue;
              const next = html.replace(/friend-links-footer\.js\?v=[\w.-]+/g, `friend-links-footer.js?v=${ver}`);
              if (next !== html) writes.push({ path: page, content: next });
            } catch (e) {
              /* 单页失败不阻断 */
            }
          }
        }
      } catch (e) {
        /* 单文件失败不阻断 */
      }
    }
  }

  // ⑤ 推送前预检（2026-12-30 晚间两仓 CI 红灯根治）：
  //   a) 四语字典缺条目 → 整仓停推（不猜日期、不自动翻译绕过人工审校），避免推红灯；
  //   b) 目标登记 readmeMaxLines 时，若同步会把 README 撑过上限，保留目标精简段不写 README。
  const notes = [];
  if (tsvDict) {
    const zhPages = writes.filter((w) => /^[^/]*\.html?$/i.test(w.path)).map((w) => w.content);
    const missing = tsvMissingTextNodes(zhPages, tsvDict);
    if (missing.length) {
      result.status = 'blocked-preflight';
      result.note = `四语字典缺 ${missing.length} 条（${missing.slice(0, 3).join(' | ')}…），跳过本仓同步避免推红灯`;
      return result;
    }
    // 中文源页有变化时，用同一份人工字典同步译文页的友链区块（逐节点与 i18n_build.py 一致）
    const zhWrites = new Map(writes.filter((w) => /^[^/]*\.html?$/i.test(w.path)).map((w) => [w.path, w.content]));
    for (const p of candidates) {
      const m = /^(en|ja|ko)\/([^/]+\.html?)$/i.exec(p);
      if (!m) continue;
      const lang = m[1].toLowerCase();
      const zhPath = m[2];
      let zhHtml = zhWrites.get(zhPath);
      if (!zhHtml) {
        try { zhHtml = await readFileRaw(repo, zhPath, branch); } catch { continue; }
      }
      let genHtml;
      try { genHtml = await readFileRaw(repo, p, branch); } catch { continue; }
      const next = tsvPatchedGeneratedPage(zhHtml, genHtml, tsvDict, lang);
      if (next && next !== genHtml) writes.push({ path: p, content: next });
    }
  }
  const cap = Number(site.readmeMaxLines) || 0;
  if (cap > 0) {
    for (let i = writes.length - 1; i >= 0; i -= 1) {
      const w = writes[i];
      if (!/^README\.md$/i.test(w.path)) continue;
      const lines = w.content.split('\n').length;
      if (lines > cap) {
        writes.splice(i, 1);
        notes.push(`README 保留精简段（同步后 ${lines} 行 > ${cap} 行上限）`);
      }
    }
  }
  if (notes.length) result.note = notes.join('；');

  if (!writes.length) {
    result.status = 'up-to-date';
    return result;
  }
  result.files = writes.map((w) => w.path);
  if (DRY) {
    result.status = 'would-update';
    return result;
  }

  // 提交（带一次竞态重试）
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const blobs = [];
      for (const w of writes) {
        const blob = await gh(`/repos/${OWNER}/${repo}/git/blobs`, {
          method: 'POST',
          body: { content: Buffer.from(w.content, 'utf8').toString('base64'), encoding: 'base64' },
        });
        blobs.push({ path: w.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      const newTree = await gh(`/repos/${OWNER}/${repo}/git/trees`, {
        method: 'POST',
        body: { base_tree: treeSha, tree: blobs },
      });
      const message = `${model.sync.commitMessage}\n\n真源: ${OWNER}/${model.rootRepo}/friendlinks.json (${model.version})\n同步站点: ${writes.length} 个页面；自动生成，请勿手改`;
      const newCommit = await gh(`/repos/${OWNER}/${repo}/git/commits`, {
        method: 'POST',
        body: { message, tree: newTree.sha, parents: [headSha] },
      });
      await gh(`/repos/${OWNER}/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, {
        method: 'PATCH',
        body: { sha: newCommit.sha, force: false },
      });
      result.status = 'updated';
      result.commit = newCommit.sha.slice(0, 7);
      return result;
    } catch (e) {
      const retriable = e.status === 409 || e.status === 422 || e.status === 403;
      if (!retriable || attempt === 2) {
        result.status = 'failed';
        result.note = e.message;
        return result;
      }
      await sleep(1200 * (attempt + 1));
      try {
        const freshHead = await getHead(repo, branch);
        if (freshHead === headSha) continue;
      } catch {
        /* ignore */
      }
    }
  }
  result.status = 'failed';
  result.note = result.note || '重试耗尽';
  return result;
}

async function pool(items, worker, limit) {
  const out = [];
  let idx = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const cur = items[idx];
      idx += 1;
      try {
        out.push(await worker(cur));
      } catch (e) {
        out.push({ slug: cur, status: 'failed', note: e.message, files: [] });
      }
    }
  });
  await Promise.all(runners);
  return out;
}

async function main() {
  const model = loadModel(ROOT);
  // noFriendLinks: true 的站点（2026-12-21 tunnel-fire-escape-sim）不往网页注入
  // #friend-links / FLN-CARDS 区块（游戏页布局由画布接管，塞卡片会破版），
  // 但 README 仍按统一规则挂四分类友链——README 是 31 站统一入口。
  // noAutoSync: true 的站点暂停自动分发（2026-12-24 dating-data-factcheck 起，
  // 2026-12-25 扩展至 etc-fee-comparison / chengdu-metro-16-years /
  // internet-addiction-camps / jp-attacks）：这些站点的 en/ja/ko 页面是
  // scripts/i18n_build.py 或 build-i18n.mjs 按字典烘焙出来的生成物，
  // 机器人直接写入未本地化区块会剥掉四语译文、让「构建产物必须与中文源页同步」CI 判红；
  // 需更新友链时先补字典、再手工重建四语生成页后提交，重建稳定前不自动分发。
  let targets = Object.keys(model.sites).filter(
    (s) => s !== model.rootRepo && !(model.sites[s] && model.sites[s].noAutoSync)
  );
  if (ONLY) targets = targets.filter((s) => ONLY.includes(s));
  const sites = await pool(targets, (slug) => syncRepo(model, slug), CONCURRENCY);
  sites.sort((a, b) => (a.slug < b.slug ? -1 : 1));

  const rows = sites.map((r) => {
    const files = r.files.length ? r.files.join(' ') : '-';
    const note = r.note ? r.note.replace(/\|/g, '/').slice(0, 90) : '-';
    return `| ${r.slug} | ${r.adapter} | ${r.status} | ${r.commit || '-'} | ${files} | ${note} |`;
  });
  const counts = sites.reduce((m, r) => ((m[r.status] = (m[r.status] || 0) + 1), m), {});
  const summary = [
    `# 友链同步${DRY ? '（dry-run）' : ''} · ${new Date().toISOString().replace('T', ' ').slice(0, 19)}Z`,
    '',
    `真源 ${OWNER}/${model.rootRepo}/friendlinks.json · 站点 ${Object.keys(model.sites).length} 个 · 本次目标 ${targets.length} 个`,
    '',
    '| 站点 | 适配器 | 状态 | commit | 变更页面 | 备注 |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
    `汇总：${Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(' · ')}`,
  ].join('\n');

  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  }
  const failed = sites.filter((r) => r.status === 'failed');
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error('友链同步失败：', e);
  process.exit(1);
});