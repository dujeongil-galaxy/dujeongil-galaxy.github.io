/* 友链渲染器（单一出口）。
 * 真源：仓库根 friendlinks.json；样式：scripts/friendlinks-cards.css。
 * 根站与所有子站的友链区块都由本文件渲染，禁止任何站点手工编辑区块内容。
 *
 * 用法：
 *   node scripts/gen-friendlinks.mjs            # 干跑：比对根站 index.html 是否与真源一致
 *   node scripts/gen-friendlinks.mjs --write    # 把真源渲染结果写回根站 index.html
 *   node scripts/gen-friendlinks.mjs --site=crab-pain [--i18n]   # 打印某子站的区块（供 sync 复用）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const rule = createRequire(import.meta.url)('./friendlink-commit-rule.cjs');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

export const START = '<!-- FLN-CARDS:START -->';
export const END = '<!-- FLN-CARDS:END -->';
const SITE_SECTION_BLOCK = '<!-- FLN-SITE:START -->';
const SITE_SECTION_END = '<!-- FLN-SITE:END -->';

export function loadModel(rootDir = ROOT) {
  const model = JSON.parse(fs.readFileSync(path.join(rootDir, 'friendlinks.json'), 'utf8'));
  const cssPath = path.join(rootDir, 'scripts', 'friendlinks-cards.css');
  const css = fs.readFileSync(cssPath, 'utf8').replace(/^\uFEFF/, '').trimEnd();
  model._css = css;
  model._rootDir = rootDir;
  validate(model);
  return model;
}

export function validate(model) {
  const errs = [];
  const sites = model.sites || {};
  for (const [slug, s] of Object.entries(sites)) {
    if (!s.name) errs.push(`${slug}: 缺 name`);
    if (!s.url) errs.push(`${slug}: 缺 url`);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s.firstCommitUtc || '')) {
      errs.push(`${slug}: firstCommitUtc 必须是 UTC ISO（YYYY-MM-DDTHH:MM:SSZ），实际 ${s.firstCommitUtc}`);
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s.lastCommitUtc || '')) {
      errs.push(`${slug}: lastCommitUtc 必须是 UTC ISO（YYYY-MM-DDTHH:MM:SSZ），实际 ${s.lastCommitUtc}`);
    }
    // 2026-12-30 最终口径：更新日期只能是最后一次 Pages 内容提交（见 friendlink-commit-rule.cjs）
    if (!/^[0-9a-f]{7,64}$/.test(s.lastCommitSha || '')) {
      errs.push(`${slug}: 缺 lastCommitSha（Pages 内容提交 SHA），实际 ${s.lastCommitSha}`);
    }
    if (!String(s.lastCommitTitle || '').trim()) {
      errs.push(`${slug}: 缺 lastCommitTitle（Pages 内容提交标题）`);
    } else if (rule.isExcludedCommitMessage(s.lastCommitTitle)) {
      errs.push(`${slug}: lastCommitTitle 属排除类提交（友链同步 / README / 记账 / CI），不得用作更新日期依据：${s.lastCommitTitle}`);
    }
    if (s.firstCommitUtc && s.lastCommitUtc && s.firstCommitUtc > s.lastCommitUtc) {
      errs.push(`${slug}: firstCommitUtc 晚于 lastCommitUtc`);
    }
  }
  const seen = new Map();
  for (const c of model.categories || []) {
    for (const slug of c.items) {
      if (!sites[slug]) errs.push(`分类 ${c.id} 引用了不存在的站点 ${slug}`);
      if (seen.has(slug)) errs.push(`站点 ${slug} 同时出现在 ${seen.get(slug)} 与 ${c.id}`);
      seen.set(slug, c.id);
    }
  }
  for (const slug of Object.keys(sites)) {
    if (!seen.has(slug)) errs.push(`站点 ${slug} 未归入任何分类`);
  }
  if (errs.length) {
    console.error('friendlinks.json 校验失败：\n  ' + errs.join('\n  '));
    process.exit(1);
  }
  return true;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function sortByFirstCommit(model, slugs) {
  return slugs.slice().sort((a, b) => {
    const fa = model.sites[a].firstCommitUtc;
    const fb = model.sites[b].firstCommitUtc;
    if (fa !== fb) return fa < fb ? -1 : 1;
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

/* 渲染单个站点的友链区块。
 * selfSlug: 当前站点仓库名；根站传 null（用 model.rootRepo 判断）。
 * i18n: 是否输出 data-i18n 属性（按目标页面原有风格决定，不强制改变既有站点的多语支持）。
 * profile/dict/lang: 四语站点由 friendlinks.json 的 i18nProfiles + 目标站字典渲染对应语言文案
 *                    与精确 i18n 键位，保证根站分发后四语静态页与 i18n 属性都完整（PITFALLS §176）。
 */
export function renderBlock(model, { selfSlug = null, i18n = false, profile = null, dict = null, lang = 'zh' } = {}) {
  const isRoot = !selfSlug || selfSlug === model.rootRepo;
  const srcRepo = isRoot ? model.rootRepo : selfSlug;
  const srcHref = `https://github.com/${model.owner}/${srcRepo}`;
  const p = i18n && profile ? profile : null;
  const pack = p && dict ? dict[lang] || dict : null;
  /* 兼容两种字典结构：{ html:{...}, attr:{...} }（why-i-like-korea）与扁平 { key: value }（crab-pain 内联 I18N） */
  const htmlDict = pack ? pack.html || pack : {};
  const attrDict = pack ? pack.attr || {} : {};
  const A = (k) => (i18n ? ` data-i18n="${k}"` : '');
  const PA = (k) => (p && k ? ` data-i18n="${k}"` : '');
  /* 中文文案以真源为准；en/ja/ko 由站点字典提供（build-i18n.mjs 同样直接写 trusted HTML 片段） */
  const txt = (k, fallback) => (p && k && Object.prototype.hasOwnProperty.call(htmlDict, k) ? htmlDict[k] : esc(fallback));
  const attr = (k, fallback) => (p && k && Object.prototype.hasOwnProperty.call(attrDict, k) ? attrDict[k] : esc(fallback));
  const lines = [];

  lines.push('<section id="friend-links">');
  lines.push(`  <h3 class="fl-head"${p ? PA(p.heading) : A('fl_head')}>${p ? txt(p.heading, '友情链接') : esc('友情链接')}</h3>`);
  lines.push(
    '  <a class="src-btn" href="' + srcHref + '" target="_blank" rel="noopener" data-src-btn="1"'
    + (p && p.srcAria ? ` aria-label="${attr(p.srcAria, '在 GitHub 查看本站源码（新窗口打开）')}" data-i18n-aria-label="${p.srcAria}"` : '')
    + `${p ? PA(p.srcLabel) : A('fl_src')}>${p ? txt(p.srcLabel, '查看源码 ↗') : esc('查看源码 ↗')}</a>`
  );
  lines.push('  <div class="fl-layout">');
  lines.push('  <nav class="fl-nav">');
  lines.push(`    <b${p ? PA(p.navLabel) : A('fl_nav_label')}>${p ? txt(p.navLabel, '按主题分类') : esc('按主题分类')}</b>`);

  const groups = model.categories.map((c) => ({
    id: c.id,
    name: c.name,
    i18nKey: c.i18nKey || '',
    homeCard: false,
    items: sortByFirstCommit(model, c.items.filter((s) => s !== selfSlug)),
  }));
  const noHomeCard = !!(selfSlug && model.sites[selfSlug] && model.sites[selfSlug].noHomeCard);
  if (!isRoot && !noHomeCard) {
    groups.push({
      id: model.homeGroup.id,
      name: model.homeGroup.name,
      i18nKey: model.homeGroup.i18nKey || '',
      homeCard: true,
      items: [],
    });
  }

  for (const g of groups) {
    const n = g.homeCard ? 1 : g.items.length;
    const key = g.i18nKey || `fl_cat_${g.id.replace('fl-cat-', '')}`;
    /* 站点入口分类标题：profile 可用 homeCatNoI18n 关闭（crab-pain 字典无 fl_cat_home 键） */
    const i18nAttr = p
      ? ((g.homeCard && p.homeCatNoI18n) ? '' : PA(key))
      : (g.homeCard ? '' : A(key));
    lines.push(`    <a href="#${g.id}"><span${i18nAttr}>${p ? txt(key, g.name) : esc(g.name)}</span> <em>${n}</em></a>`);
  }
  lines.push('  </nav>');
  lines.push('');
  lines.push('  <div class="fl-grid">');

  for (const g of groups) {
    const catKey = g.i18nKey || `fl_cat_${g.id.replace('fl-cat-', '')}`;
    const catText = p
      ? (g.homeCard && p.homeCatNoI18n ? esc(g.name) : `<span${PA(catKey)}>${txt(catKey, g.name)}</span>`)
      : esc(g.name);
    if (g.homeCard) {
      const hc = model.homeGroup.card;
      const nk = p && p.catNotePrefix ? `${p.catNotePrefix}1` : '';
      const nf = '1 个站点';
      const hn = p ? p.homeName : '';
      const hd = p ? p.homeDesc : '';
      lines.push(`<h4 class="fl-cat" id="${g.id}">${catText} <em${PA(nk)}>${p ? txt(nk, nf) : esc(nf)}</em></h4>`);
      lines.push(
        `<a class="fl-card" href="${model.rootPagesUrl}" target="_blank" rel="noopener">`
        + `<b${PA(hn)}>${p ? txt(hn, hc.name) : esc(hc.name)}</b>`
        + `<span${PA(hd)}>${p ? txt(hd, hc.desc) : esc(hc.desc)}</span></a>`
      );
      continue;
    }
    const noteKey = p && p.catNotePrefix ? `${p.catNotePrefix}${g.items.length}` : '';
    const noteFallback = `${g.items.length} 个站点 · 按建站时间从旧到新`;
    lines.push(
      `<h4 class="fl-cat" id="${g.id}">${catText} <em${PA(noteKey)}>`
      + `${p ? txt(noteKey, noteFallback) : esc(noteFallback)}</em></h4>`
    );
    for (const slug of g.items) {
      const s = model.sites[slug];
      const sk = p && (p.sites || {})[slug] || {};
      const span = s.desc
        ? `<span${PA(sk.desc)}>${p ? txt(sk.desc, s.desc) : esc(s.desc)}</span>`
        : '';
      /* 2026-12-30 站长指令：每张站点卡片补「上线 / 最后更新」日期行（UTC，取自真源实测提交日期）。
         上线 = 首提交；更新 = 最后一次 Pages 访客可见内容提交（排除 README/许可/记账/友链同步/CI，见 friendlink-commit-rule.cjs）。
         日期行不带 data-i18n：数字日期跨语言通用，标签保持中文，避免改动各站四语字典。 */
      const dates = `<small class="fl-dates">上线 ${esc(s.firstCommitUtc.slice(0, 10))} · 更新 ${esc(s.lastCommitUtc.slice(0, 10))}</small>`;
      lines.push(
        `<a class="fl-card" href="${s.url}" target="_blank" rel="noopener">`
        + `<b${PA(sk.name)}>${p ? txt(sk.name, s.name) : esc(s.name)}</b>${span}${dates}</a>`
      );
    }
  }

  lines.push('  </div>');
  lines.push('  </div>');
  lines.push('</section>');
  return lines.join('\n');
}

/* 完整区块（样式 + 友链区），用于根站 index.html 的标记块内，也用于子站首次注入。 */
export function renderFullBlock(model, opts = {}) {
  return [START, '', '<style id="friend-links-cards">', model._css, '</style>', renderBlock(model, opts), END].join('\n');
}

/* 子站用：把目标 HTML 里的友链区替换为最新渲染结果（支持一页多处）。
 * 兼容三种现状：① 已有 FLN-CARDS 标记；② 只有 <style id="friend-links-cards"> + <section id="friend-links">；
 * ③ 只有 <section id="friend-links">。替换后统一带标记，后续同步只走标记分支。
 * 返回 { html, action, count }。
 */
export function patchHtml(model, html, opts) {
  const { selfSlug, i18n } = opts;
  const full = renderFullBlock(model, opts);
  const sec = renderBlock(model, opts);
  let count = 0;
  // ① 成对标记块：开头连续的重复 START 一并吃掉（历史批量替换曾叠加出双标记）
  let next = html.replace(/(?:<!-- FLN-CARDS:START -->[ \t]*\n?)+[\s\S]*?<!-- FLN-CARDS:END -->/g, () => {
    count += 1;
    return full;
  });
  // ② 孤立标记（只有 START、没有配对 END）：先剥掉标记，交给下面的结构化分支重写
  if (count === 0 && /<!-- FLN-CARDS:(?:START|END) -->/.test(next)) {
    next = next.replace(/<!-- FLN-CARDS:(?:START|END) -->[ \t]*\n?/g, '');
  }
  if (count === 0) {
    next = next.replace(
      /<style id="friend-links-cards">[\s\S]*?<\/style>\s*<section id="friend-links">[\s\S]*?<\/section>/g,
      () => {
        count += 1;
        return full;
      }
    );
  }
  if (count === 0) {
    next = next.replace(/<section id="friend-links">[\s\S]*?<\/section>/g, () => {
      count += 1;
      return sec;
    });
  }
  if (count === 0) return { html, action: 'no-block', count: 0 };
  return { html: next, action: next === html ? 'unchanged' : 'synced', count };
}

export function detectI18n(html) {
  /* 必须在整个 section 内查找：友链区块长达数 KB，旧版 600 字上限永远匹配不到
     闭合 </section>，导致四语页被误判为「无需 i18n」而剥掉全部 data-i18n 属性。 */
  const m = /<section id="friend-links">[\s\S]*?<\/section>/.exec(html);
  return !!m && /data-i18n(?:-aria-label)?=/.test(m[0]);
}

/* 按目标页面路径取语言（优先使用 i18nProfiles.langs 精确映射） */
export function detectI18nLang(profile, filePath) {
  const key = String(filePath).replace(/\\/g, '/');
  if (profile && profile.langs && profile.langs[key]) return profile.langs[key];
  const m = /^([a-z]{2})\/index\.html?$/i.exec(key);
  return m ? m[1].toLowerCase() : 'zh';
}

/* ===== README 友链段（无 Pages 仓库 / 四语 README） ===== */
export function renderReadmeBlock(model, { selfSlug = null } = {}) {
  const lines = [];
  lines.push('## 友链');
  lines.push('');
  lines.push('同一账号下的其他项目（有 GitHub Pages 的挂网页，没网页的挂仓库页），按建站时间从旧到新排列。');
  for (const c of model.categories) {
    const items = sortByFirstCommit(model, c.items.filter((s) => s !== selfSlug));
    if (!items.length) continue;
    lines.push('');
    lines.push(`### ${c.name}`);
    lines.push('');
    for (const slug of items) lines.push(`- [${model.sites[slug].name}](${model.sites[slug].url})`);
  }
  if (selfSlug && selfSlug !== model.rootRepo && !(model.sites[selfSlug] && model.sites[selfSlug].noHomeCard)) {
    const hc = model.homeGroup.card;
    lines.push('');
    lines.push(`### ${model.homeGroup.name}`);
    lines.push('');
    lines.push(`- [${hc.name}](${model.rootPagesUrl}) ${hc.desc}`);
  }
  return lines.join('\n');
}

export function patchReadme(model, md, { selfSlug, seed = false }) {
  const block = renderReadmeBlock(model, { selfSlug });
  // README 混着 LF / CRLF 两种写法：先在 LF 口径下处理，写完再还原原换行风格，避免误判成"无友链段"而重复追加
  const crlf = md.includes('\r\n');
  const src = crlf ? md.replace(/\r\n/g, '\n') : md;
  // 块首允许出现在文件开头（README 以友链结尾的极少，但开头出现时不能漏匹配）
  const re = /(^|\n)## 友链[ \t]*\n[\s\S]*?(?=\n## |$)/;
  const m = re.exec(src);
  const restore = (s) => (crlf ? s.replace(/\n/g, '\r\n') : s);
  if (!m) {
    // 播种：README 里还没有「## 友链」段（新站或从未挂过友链的仓库），
    // 直接在文末补一整块四分类友链，无需人工改造；已有段的仓库只替换不改位置。
    if (!seed) return { md, action: 'no-block' };
    const body = src.replace(/\s+$/, '');
    const next = restore((body ? body + '\n\n' : '') + block + '\n');
    return { md: next, action: next === md ? 'unchanged' : 'seeded' };
  }

  const before = src.slice(0, m.index);
  const after = src.slice(m.index + m[0].length);
  // 段前段后统一留一个空行（保留原有的 FLN 注释标记行），重复执行结果不变
  const head = before.replace(/[ \t]+$/, '').replace(/\n+$/, '');
  let next = head === '' ? '' : head + '\n\n';
  next += block;
  if (after.trim() !== '') next += after.replace(/^\n+/, '\n\n');
  if (src.endsWith('\n') && !next.endsWith('\n')) next += '\n';
  next = restore(next);
  return { md: next, action: next === md ? 'unchanged' : 'synced' };
}

/* ===== React 页脚脚本（双休购）：var LINKS / CATEGORIES / LINK_CAT 三块 ===== */
const OWN_LINK_RE = /dujeongil-galaxy\.github\.io|github\.com\/dujeongil-galaxy\//;

function q(s) {
  return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/* 从原脚本抽出外链条目（非本账号项目）及其分类，保留站长的自有外链 */
export function parseFooterSource(js) {
  const links = [];
  const re = /\{\s*href:\s*'((?:\\.|[^'])*)',\s*text:\s*'((?:\\.|[^'])*)',\s*desc:\s*'((?:\\.|[^'])*)',?\s*\}/g;
  let m;
  while ((m = re.exec(js))) {
    links.push({ href: m[1].replace(/\\'/g, "'"), text: m[2].replace(/\\'/g, "'"), desc: m[3].replace(/\\'/g, "'") });
  }
  const catMap = {};
  const reCat = /'((?:\\.|[^'])*)':\s*'(fl-cat-[a-z]+)'/g;
  while ((m = reCat.exec(js))) catMap[m[1].replace(/\\'/g, "'")] = m[2];
  const keepLinks = links
    .filter((l) => !OWN_LINK_RE.test(l.href))
    .map((l) => ({ ...l, cat: catMap[l.text] || 'fl-cat-data' }));
  // 原文件顺序即站长钉死的排布：生成时沿用，只在末尾补新站，不许重排
  const order = links.map((l) => ({ href: l.href, text: l.text }));
  // 原 LINKS 块里的手写注释（如 JEV 撤链留档）必须随块迁移，不能丢
  const comments = [];
  const i0 = js.indexOf('var LINKS');
  if (i0 >= 0) {
    const i1 = js.indexOf('\n  ];', i0);
    if (i1 > i0) {
      for (const line of js.slice(i0, i1).split('\n')) {
        const t = line.trim();
        if (t.startsWith('//') && !/本块由根站 friendlinks\.json 自动生成/.test(t)) comments.push(t);
      }
    }
  }
  return { links, keepLinks, order, comments };
}

/* 按原文件顺序排布：原有条目守原位，新条目插在首个站长手写外链之前（末尾段），保证 §36f 顺序断言不破 */
function orderByExisting(list, orderLinks, keepLinks) {
  if (!orderLinks.length) return list;
  const byHref = new Map();
  const byText = new Map();
  orderLinks.forEach((l, i) => {
    if (!byHref.has(l.href)) byHref.set(l.href, i);
    if (l.text && !byText.has(l.text)) byText.set(l.text, i);
  });
  const posOf = (l) => (byHref.has(l.href) ? byHref.get(l.href) : (byText.has(l.text) ? byText.get(l.text) : -1));
  // 新站插在「最后一条本账号项目」之后、站长手写外链（如开源榜）之前
  let lastOwn = -1;
  orderLinks.forEach((l, i) => { if (OWN_LINK_RE.test(l.href)) lastOwn = i; });
  const insertAt = lastOwn >= 0 ? lastOwn + 0.5 : orderLinks.length;
  return list
    .map((l, i) => ({ l, k: posOf(l) >= 0 ? posOf(l) : insertAt + i * 1e-6, i }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((x) => x.l);
}

export function renderFooterArrays(model, { selfSlug = null, keepLinks = [], order = [], comments = [] } = {}) {
  const own = [];
  for (const c of model.categories) {
    for (const slug of sortByFirstCommit(model, c.items.filter((s) => s !== selfSlug))) {
      const s = model.sites[slug];
      own.push({ href: s.url, text: s.name, desc: s.desc || '', cat: c.id });
    }
  }
  // 站点入口（homeGroup）：与 HTML 版区块口径一致，动态页脚同样补这一组，
  // 卡片指向根站首页，组内固定一张。
  // 例外：noHomeCard: true 的站点不吃这一组（shuangxiugou §36f：站长 2026-11-29 指令「根域名仓库不放友链」）。
  const home = selfSlug && model.sites[selfSlug] && model.sites[selfSlug].noHomeCard ? null : model.homeGroup;
  const groups = model.categories.slice();
  if (home) {
    groups.push({ id: home.id, name: home.name, items: [] });
    own.push({ href: model.rootPagesUrl, text: home.card.name, desc: home.card.desc || '', cat: home.id });
  }
  const all = orderByExisting(keepLinks.concat(own), order, keepLinks);

  const links = ['var LINKS = [', '    // 本块由根站 friendlinks.json 自动生成，手改会被覆盖；改根站真源后再同步。'];
  for (const c of comments) links.push('    ' + c);
  for (const l of all) {
    links.push('    {');
    links.push(`      href: '${q(l.href)}',`);
    links.push(`      text: '${q(l.text)}',`);
    links.push(`      desc: '${q(l.desc)}',`);
    links.push('    },');
  }
  links.push('  ];');

  const categories = ['var CATEGORIES = ['];
  for (const c of groups) categories.push(`    { id: '${c.id}', title: '${q(c.name)}' },`);
  categories.push('  ];');

  const map = ['var LINK_CAT = {'];
  for (const l of all) map.push(`    '${q(l.text)}': '${l.cat || 'fl-cat-data'}',`);
  map.push('  };');

  return { links: links.join('\n'), categories: categories.join('\n'), map: map.join('\n') };
}

function replaceVarBlock(js, name, closer, block) {
  const i = js.indexOf(`var ${name}`);
  if (i < 0) return js;
  const j = js.indexOf(closer, i);
  if (j < 0) return js;
  return js.slice(0, i) + block + js.slice(j + closer.length);
}

export function patchFooterJs(model, js, { selfSlug }) {
  const { keepLinks, order, comments } = parseFooterSource(js);
  const rendered = renderFooterArrays(model, { selfSlug, keepLinks, order, comments });
  let next = js;
  next = replaceVarBlock(next, 'LINKS', '\n  ];', rendered.links);
  next = replaceVarBlock(next, 'CATEGORIES', '\n  ];', rendered.categories);
  next = replaceVarBlock(next, 'LINK_CAT', '\n  };', rendered.map);
  return { js: next, action: next === js ? 'unchanged' : 'synced' };
}

/* ===== CLI ===== */
const args = process.argv.slice(2);
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const model = loadModel();
  const siteArg = args.find((a) => a.startsWith('--site='));
  if (siteArg) {
    const slug = siteArg.slice('--site='.length);
    process.stdout.write(renderBlock(model, { selfSlug: slug, i18n: args.includes('--i18n') }) + '\n');
    process.exit(0);
  }
  const indexFile = path.join(ROOT, 'index.html');
  const html = fs.readFileSync(indexFile, 'utf8');
  const block = renderFullBlock(model, { selfSlug: null, i18n: false });
  const si = html.indexOf(START);
  const ei = html.indexOf(END);
  if (si === -1 || ei === -1) {
    console.error('根站 index.html 缺少 FLN-CARDS 标记，无法定位友链区块');
    process.exit(2);
  }
  const current = html.slice(si, ei + END.length);
  if (args.includes('--dump')) {
    process.stdout.write(block + '\n');
    process.exit(0);
  }
  const identical = current === block;
  const changed = html.slice(0, si) + block + html.slice(ei + END.length);
  const counts = model.categories.map((c) => `${c.id}=${c.items.length}`).join(' ');
  console.log(`真源站点数 ${Object.keys(model.sites).length}，分组 ${counts}`);
  if (identical) {
    console.log('ROOT FLN OK · 根站区块与真源一致');
    process.exit(0);
  }
  const diff = changed.split('\n').filter((l, i) => current.split('\n')[i] !== l).length;
  console.log(`ROOT FLN DIFF · 根站区块与真源不一致（约 ${diff} 行差异）`);
  if (args.includes('--write')) {
    const tmp = indexFile + '.tmp';
    fs.writeFileSync(tmp, changed, 'utf8');
    fs.renameSync(tmp, indexFile);
    console.log('已写回根站 index.html');
    process.exit(0);
  }
  console.log('干跑结束；加 --write 写回根站');
  process.exit(1);
}
