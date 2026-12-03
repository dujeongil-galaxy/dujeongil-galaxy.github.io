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
  ok(items.length === 2, '导航区应恰好 2 个链接，实际 ' + items.length);
  if (items.length >= 1) {
    ok(items[0].text === 'Repositories', '左链接文案应为 Repositories（R 大写），实际「' + items[0].text + '」');
    ok(items[0].href === 'https://github.com/dujeongil-galaxy?tab=repositories', 'repositories 链接目标错误');
  }
  if (items.length >= 2) {
    ok(items[1].text === '站长工具', '右链接文案应为「站长工具」，实际「' + items[1].text + '」');
    ok(items[1].href === 'https://dujeongil-galaxy.github.io/shuangxiugou/ua-check.html', '站长工具链接目标错误');
    ok(row.indexOf('repositories') < row.indexOf('站长工具'), '站长工具应在 repositories 右侧');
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

if (fails.length) {
  console.error('错误 ' + fails.length + ' 项：\n' + fails.map(function (f) { return ' - ' + f; }).join('\n'));
  process.exitCode = 1;
} else {
  console.log('根页面校验通过：导航（Repositories + 站长工具）、UA 分流例外、6 个实质内容板块、无 aff 链接、FAQPage 结构化数据');
}
