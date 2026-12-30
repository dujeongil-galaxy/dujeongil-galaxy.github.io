/* 友链分发的四语站推送前预检（2026-12-30 CI 红灯根治）。
 *
 * 目标仓若带 scripts/i18n-data.tsv（如 dating-data-factcheck），中文原文 -> en/ja/ko
 * 全部由该字典人工维护，再由目标仓 scripts/i18n_build.py 烘焙生成 en/ja/ko 页面。
 * 根站分发必须遵守两条硬规则：
 *   1) 拟写入的中文页面中凡出现字典未登记的中文文本节点 → 整仓停推（不猜、不自动翻译绕过人工审校）；
 *   2) 译文页的友链区块用字典逐节点替换中文原文生成，不把中文块直接塞进 en/ja/ko。
 */

const HAN = /[\u4e00-\u9fff]/;
const ATTR_KEYS = new Set(['title', 'alt', 'aria-label', 'placeholder', 'content', 'value', 'label']);

export function parseTsvDict(tsv) {
  const out = new Map();
  for (const line of String(tsv || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const p = line.split('\t');
    if (p.length !== 4) continue;
    const key = p[0].trim();
    if (!key) continue;
    out.set(key, { en: p[1], ja: p[2], ko: p[3] });
  }
  return out;
}

function escText(v) {
  return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escAttr(v) {
  return v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* 返回拟写入中文页面的友链区块中缺少字典条目的中文文本节点（去重）。
 * 只核对友链区块：其余正文由目标仓自己的 i18n_verify.py 守护；语言菜单含「中文/日本語」
 * 等语种名，本就不在翻译字典里，须先剥掉。 */
export function tsvMissingTextNodes(htmlList, dict) {
  const missing = new Set();
  const secRe = /<section id="friend-links">[\s\S]*?<\/section>/i;
  for (const html of htmlList) {
    const sec = secRe.exec(String(html || ''))?.[0] || String(html || '');
    const plain = sec
      .replace(/<details class="lang-switch"[\s\S]*?<\/details>/i, '')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '');
    for (const m of plain.matchAll(/>([^<>]*)</g)) {
      const k = m[1].trim();
      if (k && HAN.test(k) && !dict.has(k)) missing.add(k);
    }
  }
  return [...missing];
}

/* 按目标仓 scripts/i18n-data.tsv 翻译单个友链区块（结构与 i18n_build.py 的 translate_plain 一致）。 */
export function tsvTranslateSection(section, dict, lang) {
  if (!['en', 'ja', 'ko'].includes(lang)) return section;
  const blocks = [];
  let out = String(section || '').replace(
    /(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->)/gi,
    (m) => {
      blocks.push(m);
      return `\x00BLK${blocks.length - 1}\x00`;
    }
  );
  out = out.replace(/>([^<>]*)</g, (m, t) => {
    const k = t.trim();
    if (!k || !HAN.test(k) || !dict.has(k)) return m;
    const lead = t.slice(0, t.length - t.trimStart().length);
    const trail = t.slice(t.trimEnd().length);
    return '>' + lead + escText(dict.get(k)[lang]) + trail + '<';
  });
  out = out.replace(/\b([a-zA-Z-]+)="([^"]*)"/g, (m, name, val) => {
    if (!ATTR_KEYS.has(name)) return m;
    const k = val.trim();
    if (!k || !HAN.test(k) || !dict.has(k)) return m;
    return `${name}="${escAttr(dict.get(k)[lang])}"`;
  });
  for (let i = 0; i < blocks.length; i += 1) {
    let rep = blocks[i];
    if (/^<script/i.test(rep)) {
      for (const [k, vals] of dict) {
        if (rep.includes(k)) {
          if (/["']/.test(vals[lang])) throw new Error(`脚本内译文含引号: ${k.slice(0, 40)}`);
          rep = rep.replaceAll(k, vals[lang]);
        }
      }
    }
    out = out.replace(`\x00BLK${i}\x00`, () => rep);
  }
  return out;
}

/* 把中文源页的友链区块逐节点译成 lang 语，替换该语生成页的友链区块；
 * 其余部分（语言菜单 / canonical / og / 相对路径）保持目标页原样。 */
export function tsvPatchedGeneratedPage(zhHtml, generatedHtml, dict, lang) {
  const secRe = /<section id="friend-links">[\s\S]*?<\/section>/;
  const zh = secRe.exec(String(zhHtml || ''));
  const tgt = secRe.exec(String(generatedHtml || ''));
  if (!zh || !tgt) return null;
  const translated = tsvTranslateSection(zh[0], dict, lang);
  return String(generatedHtml).replace(secRe, () => translated);
}
