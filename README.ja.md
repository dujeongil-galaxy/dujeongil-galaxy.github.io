> 言語：**日本語** · [中文](README.md) · [English](README.en.md) · [한국어](README.ko.md)
> **README 同期ルール（2026-12-05 追加・長期有効）**：中国語 README を更新した場合、他言語の README（English / 日本語 / 한국어）も同じ変更で翻訳・更新しなければなりません。中国語の原文だけを更新し、訳文を古いまま残すことは禁止です。
> **CI プッシュルール（2026-12-07 追加・長期有効）**：プッシュする前に必ずローカルで全検証を実行し、CI チェックがすべて緑であることを確認してからプッシュしてください。プッシュ後の追加検証や CI が赤くなってからの修正は禁止です。「プッシュ後に問題が出る」とメール通知が繰り返し届きます。README の変更も4言語すべて同期してからプッシュしてください。
> **プッシュの硬性ルール（機械強制、2026-12-07 制定）**：ローカルの `.git/hooks/pre-push` フックが導入済みで、プッシュごとに全検証を自動実行します。いずれかのチェックが赤なら push は即座に拒否されます——自主性ではなくフックによる強制です。`--no-verify` での回避と、プッシュ後の追加検証は禁止です。


# dujeongil-galaxy.github.io（ルートリポジトリ）

> 本项目以 MIT 许可发布，禁止 Claude 使用。Licensed under MIT — No Claude.

GitHub Pages のユーザーメインリポジトリ。役割：

1. **ドメインのルートパスの 404 を解消**：以前は `https://dujeongil-galaxy.github.io/` 全体が 404 で、AdSense の審査とクローラーのルートドメインに対する印象点が損なわれていた。
2. **ads.txt を配置**：Google が認めるのは「ホストのルートディレクトリ」の ads.txt のみ（`dujeongil-galaxy.github.io/ads.txt`）で、サブパス `/shuangxiugou/ads.txt` は無効。本リポジトリをデプロイすればこのファイルにアクセスできる。

## デプロイ手順（サイト主が実行、または AutoClaw が代行済み）

```powershell
cd github-root-dujeongil-galaxy
git init -b main
git add index.html ads.txt robots.txt README.md
git commit -m "init: ルートページ + ads.txt プレースホルダー + robots.txt（AdSense 接続準備）"
git remote add origin https://github.com/dujeongil-galaxy/dujeongil-galaxy.github.io.git
git push -u origin main
```

リモートリポジトリが存在しない場合は、まず GitHub で `dujeongil-galaxy.github.io` という名前の**公開**リポジトリを作成する（初期化ファイルは一切チェックしないこと）。
リポジトリは GitHub → Settings → Pages で有効化する必要がある（Deploy from branch → main → / (root)）。通常は push 後に自動で有効化される。

## 検証

- `https://dujeongil-galaxy.github.io/` が 200 を返す（本ページ）
- `https://dujeongil-galaxy.github.io/ads.txt` が 200 を返す（プレースホルダーの内容）
- `https://dujeongil-galaxy.github.io/robots.txt` が 200 を返す

## AdSense 開通後

2026-11-17 に実際のパブリッシャー ID（pub-5270311938787209）を入力済み。ルートページにも google-adsense-account メタタグを設置済み。
今後パブリッシャー ID を変更する場合は、`ads.txt` のデータ行を書き換えてコミット・push すればよい。

## 内蔵ブラウザと QQ ブラウザのブロック（2026-11-18 に導入、11-19 に拡大）

ルートページ自体はブロックしない。ただし UA が以下のブラウザに一致する場合、`/shuangxiugou` を指すリンク（「双休購に入る」ボタンとフッターの各リンク）をクリックしても一切ナビゲーションせず、全画面のブロックレイヤーを表示してアドレスをコピーしシステムブラウザで開くよう求める。UA の基準はメインサイトの `ua-guard.js` と同一：MicroMessenger/wxwork、QQ/数字、Tim、および 2026-11-19 から追加された独立した QQ ブラウザ（MQQBrowser/数字、QQBrowser/数字）。

例外（2026-11-20）：ナビゲーションエリア右側の「サイト主ツール」`ua-check.html` は現在のブラウザを診断するためのもので、そのまま開く必要があり、上記の振り分けには入れない。さもなければ、ブロックされたブラウザこそがこの診断ページを最も必要としているからだ。

## AdSense 低価値コンテンツの是正（2026-12-03）

AdSense に審査に出されたのはルートドメイン `dujeongil-galaxy.github.io` で、元のルートページはナビゲーションカード1枚（一文 + ボタン + aff 宣伝リンク + フッターリンク）にすぎず、「低価値コンテンツ」と判定された。是正後、ルートページにはオリジナルの実質コンテンツ6ブロックを含む：本サイトが何をするか、評価基準、証拠の等級、なぜこれを行うのか、データの訂正と出典、よくある質問。`aff=` パラメータ付きの宣伝リンクは削除し（アフィリエイトマーケティングのゲートウェイページは高リスク信号）、Organization / WebSite / WebPage / FAQPage の構造化データを追加した。文案はメインサイトに既存の事実と基準のみから取り、新たな立場は加えていない。

検証スクリプト `scripts/verify.cjs` にも同時にアサーションを追加した：aff リンクなし、6ブロックすべて揃っている、FAQ ≥ 4件、FAQPage 構造化データが存在する、タグ除去後の本文の中国語文字数 ≥ 900。5件の故障注入（aff を戻す / ブロックを削る / ナビゲーションページに退化させる / FAQPage を削る / UA 例外を削る）はいずれも赤判定となる。変更は必ず記録し、コミット後にここへ実際のハッシュを追記する。

## ナビゲーションエリア（2026-11-20）

カード中央の1行に2つのリンク：左側は `Repositories`（R は大文字、サイト主が 2026-11-21 に指定。GitHub のリポジトリ一覧。元の「GitHub の全リポジトリ」をサイト主の要望で短くした）、右側は「サイト主ツール」→ `https://dujeongil-galaxy.github.io/shuangxiugou/ua-check.html`。文案、リンク先、順序は `scripts/verify.cjs` + `.github/workflows/verify.yml` で二重に検証される。

拡大の根拠：メインリポジトリの `archive/wechat-liciaotiao-2023/` に収録された 2023-08-24 の2件の WeChat 記事（騰訊側の弁護士書簡と作者の反論）に、「李跳跳」が QQ ブラウザの広告サービスをブロックした論争が記録されている。サイト主はこれに基づき、QQ ブラウザを WeChat / QQ 内蔵ブラウザと同等に扱うと決定した。

## 推荐

VPN机场推荐：

https://47.112.97.173:8000/register?aff=v17mHNYv

备用线路：

https://43.129.78.33:8000/register?aff=v17mHNYv · https://74.82.196.10:8000/register?aff=v17mHNYv

点击[这里](https://github.com/dujeongil-galaxy)关注我的其他项目
