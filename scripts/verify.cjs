'use strict';
// 根页面导航校验：repositories + 站长工具（ua-check.html）
// 用法：node scripts/verify.cjs

var fs = require('fs');
var path = require('path');
var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
var fails = [];

function ok(cond, msg) {
  if (!cond) fails.push(msg);
}

var links = /<p class="links">([\s\S]*?)<\/p>/.exec(html);
ok(!!links, '缺少 <p class="links"> 导航区');

if (links) {
  var row = links[1];
  var re = /<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  var items = [];
  var m;
  while ((m = re.exec(row)) !== null) {
    items.push({ href: m[1], text: m[2].replace(/<[^>]+>/g, '').trim() });
  }
  // 2026-12-14 增补「网络诊断」入口（?diag=1，rel=nofollow），导航区由 2 个变 3 个。
  ok(items.length === 3, '导航区应恰好 3 个链接（Repositories / 站长工具 / 网络诊断），实际 ' + items.length);
  if (items.length >= 1) {
    ok(items[0].text === 'Repositories', '左链接文案应为 Repositories（R 大写），实际「' + items[0].text + '」');
    ok(items[0].href === 'https://github.com/dujeongil-galaxy?tab=repositories', 'repositories 链接目标错误');
  }
  if (items.length >= 2) {
    ok(items[1].text === '站长工具', '第 2 个链接文案应为「站长工具」，实际「' + items[1].text + '」');
    ok(items[1].href === 'https://dujeongil-galaxy.github.io/shuangxiugou/ua-check.html', '站长工具链接目标错误');
    ok(row.indexOf('repositories') < row.indexOf('站长工具'), '站长工具应在 repositories 右侧');
  }
  if (items.length >= 3) {
    ok(items[2].text === '网络诊断', '第 3 个链接文案应为「网络诊断」，实际「' + items[2].text + '」');
    ok(items[2].href === 'https://dujeongil-galaxy.github.io/shuangxiugou/?diag=1', '网络诊断链接目标错误');
    ok(row.indexOf('站长工具') < row.indexOf('网络诊断'), '网络诊断应在站长工具右侧');
  }
  ok(html.indexOf('GitHub 全部仓库') === -1, '旧文案「GitHub 全部仓库」仍残留');
}

// 站长工具必须绕过 UA 分流：排除判断要出现在 preventDefault 之前
var skip = html.indexOf("if (href.indexOf('ua-check.html') !== -1) return;");
var stop = html.indexOf('ev.preventDefault();', skip < 0 ? 0 : skip);
ok(skip >= 0, '缺少 ua-check.html 分流例外');
ok(skip >= 0 && stop > skip, 'ua-check.html 例外必须放在 preventDefault 之前');

// AdSense 低价值内容整改：送审页面必须有原创实质内容，且不得含联属推广链接
// 依据：support.google.com/adsense/answer/10015918（独特有价值的内容）
//       support.google.com/publisherpolicies/answer/11035931（联属营销门页）
ok(html.indexOf('aff=') === -1, '根页面残留 aff 联属推广链接（低价值内容高危信号）');
var requiredSections = ['本站做什么', '评级口径', '证据怎么分级', '为什么做这件事', '数据纠错与来源', '常见问题'];
requiredSections.forEach(function (title) {
  ok(html.indexOf('<h2>' + title + '</h2>') >= 0, '缺少实质内容板块：' + title);
});
ok((html.match(/<section class="panel">/g) || []).length === requiredSections.length,
  '实质内容板块数量应为 ' + requiredSections.length);
ok((html.match(/<details>/g) || []).length >= 4, 'FAQ 条目不足 4 条');
ok(html.indexOf('"@type": "FAQPage"') >= 0, '缺少 FAQPage 结构化数据');
// 文案口径：招聘承诺的是「双休」，不得写成「双不休」（后者是状态描述，不能当承诺）
ok(html.indexOf('双不休') === -1, '根页面出现「双不休」拧巴表述（招聘承诺的是双休，不是双不休）');
ok(html.indexOf('「双休」是招聘话术里最难核实的一类承诺') >= 0, '「双休」承诺表述缺失');
// 去除脚本、样式、标签后统计正文中文字符数，防止退化成纯导航页
var visible = html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<[^>]+>/g, '');
var cjk = (visible.match(/[\u4e00-\u9fa5]/g) || []).length;
ok(cjk >= 900, '正文中文字符数不足 900（当前 ' + cjk + '），会被判低价值内容');

// ===== 2026-12-15 友链主题分类（站长指令：左侧分类导航，右侧组内按时间旧→新）=====
// 分类的 id/name/顺序在这里固定；卡片数量改为从真源 friendlinks.json 实时取，
// 这样自动收录新站（scripts/discover-friendlinks.mjs）不会让本校验变红。
var FL_SOURCE = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'friendlinks.json'), 'utf8'));
var FL_CATS = [
  { id: 'fl-cat-tools',   name: '教程 · 工具 · 理财' },
  { id: 'fl-cat-safety',  name: '安全 · 维权 · 应急' },
  { id: 'fl-cat-society', name: '社会事件 · 公共议题' },
  { id: 'fl-cat-data',    name: '数据 · 观察 · 随笔' }
].map(function (c) {
  var hit = (FL_SOURCE.categories || []).filter(function (x) { return x.id === c.id; })[0];
  c.n = hit && hit.items ? hit.items.length : 0;
  return c;
});
// 每个友链仓的首次 commit 时间（GitHub commit author date，UTC 日期），用于断言组内时间线非递减。
// 口径：跨组跨站统一按仓库首次 commit 时间，不按根站加入时间、不按仓库创建时间；同日按精确提交时间先后排序。
// 变更此表前先用 node scripts/verify-since-online.mjs 与线上仓库实际首提交核对，禁止手工估算。
// 首次 commit 时间（GitHub commit author date，UTC 日期）同样来自真源，按站点 URL 匹配，
// 口径不变：跨组跨站统一按仓库首次 commit 时间；变更时间请改真源，不要在这里手写。
// URL 作为匹配键可避免 tunnel-fire-escape 与 tunnel-fire-escape-sim 这类前缀冲突。
var FL_SINCE = Object.keys(FL_SOURCE.sites).map(function (slug) {
  var s = FL_SOURCE.sites[slug];
  return [String(s.url || ''), String(s.firstCommitUtc || '').slice(0, 10)];
});
function flSince(href) {
  for (var i = 0; i < FL_SINCE.length; i++) if (href.indexOf(FL_SINCE[i][0]) !== -1) return FL_SINCE[i][1];
  return '';
}
function checkFriendGroups(s) {
  var errs = [];
  var sm = /<section id="friend-links">([\s\S]*?)<\/section>/.exec(s);
  if (!sm) { errs.push('友链 section 缺失'); return errs; }
  var sec = sm[1];
  var nav = /<nav class="fl-nav">([\s\S]*?)<\/nav>/.exec(sec);
  if (!nav) errs.push('左侧分类导航 .fl-nav 缺失');
  else {
    var hrefs = [], nm, nre = /href="#([^"]+)"/g;
    while ((nm = nre.exec(nav[1])) !== null) hrefs.push(nm[1]);
    if (hrefs.length !== FL_CATS.length) errs.push('左侧导航分类数应为 ' + FL_CATS.length + '，实际 ' + hrefs.length);
    FL_CATS.forEach(function (c, i) {
      if (hrefs[i] !== c.id) errs.push('左侧导航第 ' + (i + 1) + ' 项应指向 #' + c.id + '，实际 #' + hrefs[i]);
    });
  }
  if (!/class="fl-layout"/.test(sec)) errs.push('左右布局 .fl-layout 缺失');
  var heads = [], hm, hre = /<h4 class="fl-cat" id="([^"]+)">([^<]*)/g;
  while ((hm = hre.exec(sec)) !== null) heads.push({ id: hm[1], name: hm[2], pos: hm.index });
  if (heads.length !== FL_CATS.length) errs.push('分类标题数应为 ' + FL_CATS.length + '，实际 ' + heads.length);
  FL_CATS.forEach(function (c, i) {
    if (!heads[i] || heads[i].id !== c.id) errs.push('第 ' + (i + 1) + ' 个分类标题 id 应为 ' + c.id);
    else if (heads[i].name.indexOf(c.name) === -1) errs.push('分类 ' + c.id + ' 标题文案应含「' + c.name + '」');
  });
  var total = (sec.match(/<a class="fl-card"/g) || []).length;
  var expect = FL_CATS.reduce(function (a, c) { return a + c.n; }, 0);
  if (total !== expect) errs.push('友链卡片总数应为 ' + expect + '，实际 ' + total);
  heads.forEach(function (h, i) {
    var end = (i + 1 < heads.length) ? heads[i + 1].pos : sec.length;
    var chunk = sec.slice(h.pos, end);
    var cards = [], cm, cre = /<a class="fl-card" href="([^"]+)"/g;
    while ((cm = cre.exec(chunk)) !== null) cards.push(cm[1]);
    if (cards.length !== FL_CATS[i].n) errs.push('分类 ' + h.id + ' 卡片数应为 ' + FL_CATS[i].n + '，实际 ' + cards.length);
    var prev = '';
    cards.forEach(function (href) {
      var d = flSince(href);
      if (!d) errs.push('分类 ' + h.id + ' 有未知友链（缺加入日期）：' + href);
      else {
        if (prev && d < prev) errs.push('分类 ' + h.id + ' 组内未按时间旧→新：' + d + ' 早于 ' + prev + '（' + href + '）');
        prev = d;
      }
    });
  });
  return errs;
}
checkFriendGroups(html).forEach(function (e) { fails.push('友链分类：' + e); });

// 2026-12-30 站长指令：每张站点友链小卡片补「上线日期 / 最后更新日期」一行。
// 日期来自 friendlinks.json 逐仓实测的 GitHub 首末提交（UTC），禁止估算或批量刷当天。
var FL_DATES = Object.keys(FL_SOURCE.sites).map(function (slug) {
  var s = FL_SOURCE.sites[slug];
  return [String(s.url || ''), String(s.firstCommitUtc || '').slice(0, 10), String(s.lastCommitUtc || '').slice(0, 10)];
});
function flDates(href) {
  for (var i = 0; i < FL_DATES.length; i++) if (href.indexOf(FL_DATES[i][0]) !== -1) return FL_DATES[i];
  return null;
}
function checkFriendDates(s) {
  var errs = [];
  var sm = /<section id="friend-links">([\s\S]*?)<\/section>/.exec(s);
  if (!sm) { errs.push('友链 section 缺失'); return errs; }
  var cre = /<a class="fl-card" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  var cm, cnt = 0;
  while ((cm = cre.exec(sm[1])) !== null) {
    var d = flDates(cm[1]);
    if (!d) continue; // 站点入口卡（根站首页）不属于 31 站
    cnt += 1;
    var dm = /<small class="fl-dates">上线 (\d{4}-\d{2}-\d{2}) · 更新 (\d{4}-\d{2}-\d{2})<\/small>/.exec(cm[2]);
    if (!dm) errs.push('卡片缺日期行：' + cm[1]);
    else if (dm[1] !== d[1] || dm[2] !== d[2]) errs.push('卡片日期与真源不符：' + cm[1] + '（页面 ' + dm[1] + '/' + dm[2] + '，真源 ' + d[1] + '/' + d[2] + '）');
  }
  if (cnt !== FL_DATES.length) errs.push('带日期的站点卡片数应为 ' + FL_DATES.length + '，实际 ' + cnt);
  return errs;
}
checkFriendDates(html).forEach(function (e) { fails.push('友链日期：' + e); });
// 故障注入：删掉一张卡片的日期行，必须判红
var injectDate = html.replace('<small class="fl-dates">', '<small class="fl-dates-removed">');
if (!checkFriendDates(injectDate).some(function (e) { return /缺日期行/.test(e); })) {
  fails.push('友链日期故障注入失效：删日期行未被判红');
}
// 站长 2026-12-15 指令：baoli / visa 已有正式 Pages 站点，友链必须用 github.io 站点链接，
// 不再挂 github.com 仓库页（回潮即判红）。QPetGamesWeb 无 Pages，站长明确放任不管。
['baoli-nianjian-weiquan', 'visa-mastercard-balance-ledger'].forEach(function (slug) {
  var siteHref = 'https://dujeongil-galaxy.github.io/' + slug + '/';
  var repoHref = 'https://github.com/dujeongil-galaxy/' + slug;
  if (html.indexOf('href="' + siteHref + '"') === -1) fails.push(slug + ' 友链应指向正式站点 ' + siteHref);
  if (html.indexOf(repoHref) !== -1) fails.push(slug + ' 友链仍残留仓库页链接（应换成 github.io 站点）');
});
// 故障注入 1：把组内「新」卡换到「旧」卡之前，必须判红
var visaM = /<a class="fl-card" href="https:\/\/dujeongil-galaxy.github.io\/visa-mastercard-balance-ledger\/"[^>]*>[\s\S]*?<\/a>/.exec(html);
var netM = /<a class="fl-card" href="https:\/\/dujeongil-galaxy.github.io\/computer-network-beginner-guide\/"[^>]*>[\s\S]*?<\/a>/.exec(html);
var injectOrder = (visaM && netM)
  ? html.replace(visaM[0], '__FL_TMP__').replace(netM[0], visaM[0]).replace('__FL_TMP__', netM[0]) : html;
if (injectOrder === html || !checkFriendGroups(injectOrder).some(function (e) { return /旧→新/.test(e); })) {
  fails.push('友链分类故障注入失效：组内乱序未被判红');
}
// 故障注入 2：去掉一个分类标题，必须判红
var injectHead = html.replace('<h4 class="fl-cat" id="fl-cat-safety">', '<h4 class="fl-cat-x" id="fl-cat-safety">');
if (!checkFriendGroups(injectHead).length) fails.push('友链分类故障注入失效：删分类标题未被判红');

// 2026-12-30 站长最终口径：更新日期 = 最后一次 Pages 访客可见内容提交；
// README / 许可声明 / CHANGELOG 记账 / 友链同步 / CI 脚本校验均不算。
// 新增站点（discover）与同步友链（sync）一律按此口径，同步提交不刷新更新日期。
var FL_RULE = require('./friendlink-commit-rule.cjs');
var flDateBad = Object.keys(FL_SOURCE.sites).filter(function (slug) {
  var s = FL_SOURCE.sites[slug];
  return !/^[0-9a-f]{7,64}$/.test(s.lastCommitSha || '')
    || !String(s.lastCommitTitle || '').trim()
    || FL_RULE.isExcludedCommitMessage(s.lastCommitTitle)
    || String(s.firstCommitUtc || '') > String(s.lastCommitUtc || '');
});
ok(flDateBad.length === 0, '友链更新日期口径：每站须登记 Pages 内容提交 SHA/标题且不得为 README/许可/记账/友链同步/CI 类提交，实际异常 ' + flDateBad.join(','));
ok(String(FL_SOURCE.datePolicy || '').indexOf('Pages') !== -1
  && String(FL_SOURCE.datePolicy || '').indexOf('README') !== -1,
  '真源 datePolicy 须写明「只算 Pages 内容变化、README/许可/记账/友链同步不算」的最终口径');
var discoverSrc = fs.readFileSync(path.join(__dirname, 'discover-friendlinks.mjs'), 'utf8');
var syncSrc = fs.readFileSync(path.join(__dirname, 'sync-friendlinks.mjs'), 'utf8');
ok(discoverSrc.indexOf('friendlink-commit-rule.cjs') !== -1
  && discoverSrc.indexOf('isPagesContentCommit') !== -1
  && discoverSrc.indexOf('/commits/${c.sha}') !== -1,
  '新增站点脚本必须逐提交读取实际改动文件、按 Pages 内容变化口径登记更新日期');
ok(!/lastCommitUtc\s*[:=]/.test(syncSrc),
  '同步友链脚本不得改写更新日期（同步提交不刷新更新日期）');
ok(syncSrc.indexOf('friendlink-i18n-tsv.mjs') !== -1
  && syncSrc.indexOf('tsvMissingTextNodes') !== -1
  && syncSrc.indexOf('tsvPatchedGeneratedPage') !== -1
  && syncSrc.indexOf('readmeMaxLines') !== -1
  && FL_SOURCE.sites.shuangxiugou.readmeMaxLines === 500
  && !FL_RULE.isPagesContentCommit({
    message: 'chore(friendlinks): 友链区块同步根站真源',
    files: [{ filename: 'README.md' }]
  }),
  '分发预检：四语字典缺条目整仓停推、译文页按人工字典同步、README 行数上限守住精简段');
// 故障注入：同步提交、README/许可/记账/CI/校验脚本、友链区块改动全部判排除；真实页面/图片/数据判计入
ok(FL_RULE.isExcludedCommitMessage(FL_RULE.SYNC_COMMIT_MESSAGE)
  && FL_RULE.isExcludedCommitMessage('docs: README 加许可声明')
  && FL_RULE.isExcludedCommitMessage('docs: 记账友链四语 i18n 恢复')
  && FL_RULE.isExcludedCommitMessage('style(friendlinks): 友链区套用根仓库分类模板')
  && !FL_RULE.isPagesContentFile('README.md')
  && !FL_RULE.isPagesContentFile('CHANGELOG.md')
  && !FL_RULE.isPagesContentFile('scripts/verify.mjs')
  && !FL_RULE.isPagesContentFile('assets/friendlinks/zh.frag')
  && FL_RULE.isPagesContentFile('index.html')
  && FL_RULE.isPagesContentFile('assets/git-objects.svg')
  && FL_RULE.isPagesContentFile('assets/zh.json')
  && FL_RULE.pickLastPagesCommit([
    { sha: 'aaaaaaa', utc: '2026-12-29T00:00:00Z', title: FL_RULE.SYNC_COMMIT_MESSAGE, files: ['index.html'] },
    { sha: 'bbbbbbb', utc: '2026-12-28T00:00:00Z', title: 'docs: README 加许可声明', files: ['README.md'] },
    { sha: 'ccccccc', utc: '2026-12-27T00:00:00Z', title: 'chore: CI 校验', files: ['scripts/verify.mjs'] },
    { sha: 'ddddddd', utc: '2026-12-24T00:00:00Z', title: 'feat: 正文新增小节', files: ['index.html'] }
  ]).sha === 'ddddddd',
  '友链 Pages 内容提交判定口径故障注入失效');

if (fails.length) {
  console.error('错误 ' + fails.length + ' 项：\n' + fails.map(function (f) { return ' - ' + f; }).join('\n'));
  process.exitCode = 1;
} else {
  console.log('根页面校验通过：导航（Repositories + 站长工具 + 网络诊断）、UA 分流例外、6 个实质内容板块、无 aff 链接、FAQPage 结构化数据、友链 4 分类 + 组内时间线');
}
