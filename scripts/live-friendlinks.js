/* 友链运行时渲染器（gen-friendlinks.mjs 的浏览器端对等实现）。
 * 目的：子站不必等构建期分发，页面打开即从根站真源取最新友链；真源一改，全站即时跟随。
 * 与构建期机制的关系（两条腿，互不冲突）：
 *   1. sync-friendlinks.mjs 仍会把静态快照写进各站页面（无 JS 也有友链，且过 verify-friendlinks.mjs）；
 *   2. 本脚本在浏览器里覆盖渲染同一区块，把静态快照升级为「打开即最新」。
 * 结构必须与 gen-friendlinks.mjs 的 renderBlock 完全同构，否则两套产出会来回抖动。
 *
 * 用法（子站页面）：
 *   <script src="https://dujeongil-galaxy.github.io/scripts/live-friendlinks.js" defer></script>
 * 可选属性：
 *   data-self="仓库名"   覆盖自我识别（默认按 github.io 的一级路径段推断，根站为空）
 *   data-src="真源地址"  覆盖真源地址（默认根站 friendlinks.json）
 * 失败策略：任何异常都静默退出，页面内已有的静态快照保持原样。
 */
(function () {
  'use strict';

  var ROOT = 'https://dujeongil-galaxy.github.io/';

  function currentScript() {
    if (document.currentScript) return document.currentScript;
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i -= 1) {
      if (/live-friendlinks\.js(\?|$)/.test(all[i].src || '')) return all[i];
    }
    return null;
  }

  function detectSelf(tag) {
    var forced = tag && tag.getAttribute('data-self');
    if (forced) return forced;
    var host = location.hostname || '';
    if (!/\.github\.io$/i.test(host)) return '';
    var seg = (location.pathname || '/').split('/').filter(Boolean)[0] || '';
    return seg;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function sortSlugs(model, slugs) {
    return slugs.slice().sort(function (a, b) {
      var fa = (model.sites[a] || {}).firstCommitUtc || '';
      var fb = (model.sites[b] || {}).firstCommitUtc || '';
      if (fa !== fb) return fa < fb ? -1 : 1;
      return a < b ? -1 : a > b ? 1 : 0;
    });
  }

  /* 与 gen-friendlinks.mjs:renderBlock 同构；全部走 textContent，真源里即便有标签也只当文字 */
  function buildSection(model, selfSlug) {
    var isRoot = !selfSlug || selfSlug === model.rootRepo;
    var srcRepo = isRoot ? model.rootRepo : selfSlug;

    var section = el('section');
    section.id = 'friend-links';
    section.appendChild(el('h3', 'fl-head', '友情链接'));

    var btn = el('a', 'src-btn', '查看源码 ↗');
    btn.href = 'https://github.com/' + model.owner + '/' + srcRepo;
    btn.target = '_blank';
    btn.rel = 'noopener';
    btn.setAttribute('data-src-btn', '1');
    section.appendChild(btn);

    var layout = el('div', 'fl-layout');
    var nav = el('nav', 'fl-nav');
    nav.appendChild(el('b', null, '按主题分类'));

    var groups = (model.categories || []).map(function (c) {
      return {
        id: c.id,
        name: c.name,
        items: sortSlugs(model, (c.items || []).filter(function (s) { return s !== selfSlug; })),
      };
    });
    if (!isRoot && model.homeGroup) {
      groups.push({ id: model.homeGroup.id, name: model.homeGroup.name, homeCard: true, items: [] });
    }

    groups.forEach(function (g) {
      var a = el('a');
      a.href = '#' + g.id;
      a.appendChild(el('span', null, g.name));
      a.appendChild(document.createTextNode(' '));
      a.appendChild(el('em', null, g.homeCard ? 1 : g.items.length));
      nav.appendChild(a);
    });
    layout.appendChild(nav);

    var grid = el('div', 'fl-grid');
    groups.forEach(function (g) {
      var head = el('h4', 'fl-cat', g.name + ' ');
      head.id = g.id;
      if (g.homeCard) {
        head.appendChild(el('em', null, '1 个站点'));
        grid.appendChild(head);
        var home = el('a', 'fl-card');
        home.href = model.rootPagesUrl;
        home.target = '_blank';
        home.rel = 'noopener';
        home.appendChild(el('b', null, model.homeGroup.card.name));
        home.appendChild(el('span', null, model.homeGroup.card.desc));
        grid.appendChild(home);
        return;
      }
      head.appendChild(el('em', null, g.items.length + ' 个站点 · 按建站时间从旧到新'));
      grid.appendChild(head);
      g.items.forEach(function (slug) {
        var s = model.sites[slug];
        if (!s) return;
        var card = el('a', 'fl-card');
        card.href = s.url;
        card.target = '_blank';
        card.rel = 'noopener';
        card.appendChild(el('b', null, s.name || slug));
        if (s.desc) card.appendChild(el('span', null, s.desc));
        /* 与 gen-friendlinks.mjs 同构：每张站点卡片补上线 / 最后更新日期行（UTC 实测提交日期） */
        if (s.firstCommitUtc && s.lastCommitUtc) {
          card.appendChild(el('small', 'fl-dates',
            '上线 ' + s.firstCommitUtc.slice(0, 10) + ' · 更新 ' + s.lastCommitUtc.slice(0, 10)));
        }
        grid.appendChild(card);
      });
    });
    layout.appendChild(grid);

    section.appendChild(layout);
    return section;
  }

  /* 页面没内联卡片样式时补一份（静态快照通常已带 <style id="friend-links-cards">） */
  function ensureCss() {
    if (document.getElementById('friend-links-cards')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.id = 'friend-links-cards';
    link.href = ROOT + 'scripts/friendlinks-cards.css';
    (document.head || document.documentElement).appendChild(link);
  }

  function apply(model, selfSlug) {
    var next = buildSection(model, selfSlug);
    var old = document.getElementById('friend-links');
    ensureCss();
    if (old && old.parentNode) {
      old.parentNode.replaceChild(next, old);
    } else {
      (document.body || document.documentElement).appendChild(next);
    }
    return next;
  }

  function start() {
    var tag = currentScript();
    var selfSlug = detectSelf(tag);
    var src = (tag && tag.getAttribute('data-src')) || ROOT + 'friendlinks.json';
    if (!window.fetch) return;
    fetch(src, { cache: 'no-cache', credentials: 'omit' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (model) {
        if (!model || !model.sites || !model.categories) return;
        apply(model, selfSlug);
      })
      .catch(function () {
        /* 真源不可达：保留静态快照，不打断页面 */
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();