> Language: **English** · [中文](README.md) · [日本語](README.ja.md) · [한국어](README.ko.md)
> **README sync rule (added 2026-12-05, long-term)**: whenever the Chinese README is updated, all other language READMEs (English / 日本語 / 한국어) must be translated and updated in the same change. Updating only the Chinese source and leaving translations at an older version is not allowed.
> **CI push rule (added 2026-12-07, long-term)**: before every push, run the full local verification suite and confirm all CI checks pass — push only when everything is green. Never verify after pushing or fix a red CI afterwards; "broken after push" keeps triggering email alerts. README changes must also be synced across all four languages before pushing.
> **Hard push rule (machine-enforced, set 2026-12-07)**: a local `.git/hooks/pre-push` hook is installed and runs the full verification suite on every push. If any check fails, the push is rejected outright — this is enforced by the hook, not by goodwill. Do not bypass with `--no-verify`, and never verify after pushing.


# dujeongil-galaxy.github.io (Root Repository)

> 本项目以 MIT 许可发布，禁止 Claude 使用。Licensed under MIT — No Claude.

GitHub Pages user root repository. Purpose:

1. **Eliminate the 404 at the domain root path**: previously `https://dujeongil-galaxy.github.io/` was entirely 404, damaging the impression score of the root domain for AdSense review and crawlers.
2. **Host ads.txt**: Google only recognizes ads.txt at the "host root directory" (`dujeongil-galaxy.github.io/ads.txt`); the subpath `/shuangxiugou/ads.txt` is invalid. Once this repository is deployed, the file becomes accessible.

## Deployment Steps (Executed by the Site Owner, or Already Handled by AutoClaw)

```powershell
cd github-root-dujeongil-galaxy
git init -b main
git add index.html ads.txt robots.txt README.md
git commit -m "init: root page + ads.txt placeholder + robots.txt (AdSense integration prep)"
git remote add origin https://github.com/dujeongil-galaxy/dujeongil-galaxy.github.io.git
git push -u origin main
```

If the remote repository does not exist, first create a **public** repository named `dujeongil-galaxy.github.io` on GitHub (do not check any initialization files).
The repository needs to be enabled under GitHub → Settings → Pages (Deploy from branch → main → / (root)). It is usually enabled automatically after a push.

## Verification

- `https://dujeongil-galaxy.github.io/` returns 200 (this page)
- `https://dujeongil-galaxy.github.io/ads.txt` returns 200 (placeholder content)
- `https://dujeongil-galaxy.github.io/robots.txt` returns 200

## After AdSense Is Enabled

On 2026-11-17 the real publisher ID was filled in (pub-5270311938787209), and the root page also carries the google-adsense-account meta tag;
If the publisher ID is changed later, just edit the data line in `ads.txt` and commit and push.

## In-App Browser and QQ Browser Blocking (Established 2026-11-18, Expanded 11-19)

The root page itself does not block anything; but when the UA matches the following browsers, clicking links pointing to `/shuangxiugou` (the "Enter Shuangxiugou" button and the footer links) never navigates — instead a full-screen blocking layer appears asking the user to copy the address and open it in a system browser. The UA criteria match the main site's `ua-guard.js`: MicroMessenger/wxwork, QQ/numbers, Tim, plus the standalone QQ browsers added on 2026-11-19 (MQQBrowser/numbers, QQBrowser/numbers).

Exception (2026-11-20): "Site Owner Tools" `ua-check.html` on the right side of the navigation area is for diagnosing the current browser and must open as-is, without the above routing; otherwise the blocked browsers are precisely the ones that most need this diagnostic page.

## AdSense Low-Value Content Remediation (2026-12-03)

What AdSense submitted for review was the root domain `dujeongil-galaxy.github.io`, and the original root page was just a navigation card (one sentence + buttons + aff promotional links + footer links), judged as "low-value content." After remediation the root page has 6 original substantive sections: what this site does, rating criteria, evidence grading, why we do this, data corrections and sources, and FAQ; promotional links with `aff=` parameters were removed (a high-risk signal for affiliate-marketing doorways), and Organization / WebSite / WebPage / FAQPage structured data was added. The copy is drawn only from facts and criteria already on the main site, with no new positions added.

The verification script `scripts/verify.cjs` was updated with assertions: no aff links, all 6 sections present, FAQ ≥ 4 items, FAQPage structured data present, and ≥ 900 Chinese characters in the body after stripping tags. All 5 fault injections (adding aff back / removing a section / degrading to a navigation page / deleting FAQPage / deleting the UA exception) turn red. All changes must be accounted for, and the real hash will be added here after committing.

## Navigation Area (2026-11-20)

Two links in one row in the middle of the card: `Repositories` on the left (capital R, specified by the site owner on 2026-11-21; GitHub repository list, originally "GitHub 全部仓库" shortened at the site owner's request), and "Site Owner Tools" on the right → `https://dujeongil-galaxy.github.io/shuangxiugou/ua-check.html`. Both the copy and the targets and order are double-checked by `scripts/verify.cjs` + `.github/workflows/verify.yml`.

Basis for the expansion: two WeChat articles from 2023-08-24 collected in the main repository's `archive/wechat-liciaotiao-2023/` (a letter from Tencent's lawyers and the author's response), documenting the controversy over "李跳跳" blocking QQ Browser ad services; based on this, the site owner decided to treat QQ Browser the same as the WeChat/QQ in-app browsers.

## 推荐

VPN机场推荐：

https://47.112.97.173:8000/register?aff=v17mHNYv

备用线路：

https://43.129.78.33:8000/register?aff=v17mHNYv · https://74.82.196.10:8000/register?aff=v17mHNYv

点击[这里](https://github.com/dujeongil-galaxy)关注我的其他项目
