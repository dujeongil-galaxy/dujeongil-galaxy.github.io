> 언어: **한국어** · [中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)
> **README 동기화 규칙(2026-12-05 추가, 장기 유효)**: 중국어 README를 업데이트하면 다른 언어 README(English / 日本語 / 한국어)도 같은 변경에서 번역 및 업데이트해야 합니다. 중국어 원문만 수정하고 번역을 이전 버전으로 남기는 것은 허용되지 않습니다.
> **CI 푸시 규칙(2026-12-07 추가, 장기 유효)**: 푸시하기 전에 반드시 로컬에서 전체 검증을 실행하고 CI 검사가 모두 통과(초록)한 것을 확인한 뒤 푸시하세요. 푸시 후에 검증하거나 CI가 빨간 뒤에 수정하는 것은 금지입니다. "푸시 후 문제"가 계속 이메일 알림을 유발합니다. README 변경도 4개 언어를 모두 동기화한 뒤 푸시하세요.
> **푸시 하드 룰(기계 강제, 2026-12-07 제정)**: 로컬 `.git/hooks/pre-push` 훅이 설치되어 있어 푸시할 때마다 전체 검증을 자동 실행합니다. 어떤 검사든 빨간이면 push는 즉시 거부됩니다 — 자율이 아니라 훅에 의한 강제입니다. `--no-verify`로 우회하거나 푸시 후에 검증하는 것은 금지입니다.


# dujeongil-galaxy.github.io(루트 저장소)

> 本项目以 MIT 许可发布，禁止 Claude 使用。Licensed under MIT — No Claude.

GitHub Pages 사용자 메인 저장소. 역할:

1. **도메인 루트 경로의 404 제거**: 이전에는 `https://dujeongil-galaxy.github.io/` 전체가 404였고, AdSense 심사와 크롤러의 루트 도메인 평가가 손상되었습니다.
2. **ads.txt 수용**: Google은 '호스트 루트 디렉터리'의 ads.txt(`dujeongil-galaxy.github.io/ads.txt`)만 인정하며 하위 경로 `/shuangxiugou/ads.txt`는 무효입니다. 이 저장소를 배포하면 해당 파일에 접근할 수 있습니다.

## 배포 단계(사이트 운영자가 실행하거나 AutoClaw가 대신 처리한 경우)

```powershell
cd github-root-dujeongil-galaxy
git init -b main
git add index.html ads.txt robots.txt README.md
git commit -m "init: 루트 페이지 + ads.txt 자리표시자 + robots.txt(AdSense 연동 준비)"
git remote add origin https://github.com/dujeongil-galaxy/dujeongil-galaxy.github.io.git
git push -u origin main
```

원격 저장소가 없다면 먼저 GitHub에 `dujeongil-galaxy.github.io`라는 **공개** 저장소를 만드세요(초기화 파일은 아무것도 체크하지 마세요).
저장소는 GitHub → Settings → Pages에서 활성화해야 합니다(Deploy from branch → main → / (root)). 보통 푸시 후 자동으로 활성화됩니다.

## 검증

- `https://dujeongil-galaxy.github.io/`가 200을 반환(이 페이지)
- `https://dujeongil-galaxy.github.io/ads.txt`가 200을 반환(자리표시자 내용)
- `https://dujeongil-galaxy.github.io/robots.txt`가 200을 반환

## AdSense 개통 후

2026-11-17에 실제 게시자 ID(pub-5270311938787209)를 입력했고, 루트 페이지에도 google-adsense-account 메타 태그를 달았습니다.
향후 게시자 ID를 바꾸면 `ads.txt`의 데이터 줄을 수정해 커밋하고 푸시하면 됩니다.

## 내장 브라우저 및 QQ 브라우저 차단(2026-11-18 설치, 11-19 범위 확대)

루트 페이지 자체는 차단하지 않습니다. 다만 UA가 다음 브라우저에 해당하면 `/shuangxiugou`를 가리키는 링크('双休购 들어가기' 버튼과 푸터의 각 링크)를 클릭해도 이동하지 않고, 전체 화면 차단 레이어를 띄워 주소를 복사해 시스템 브라우저에서 열도록 요구합니다. UA 기준은 메인 사이트 `ua-guard.js`와 같습니다: MicroMessenger/wxwork, QQ/숫자, Tim, 그리고 2026-11-19부터 추가된 독립 QQ 브라우저(MQQBrowser/숫자, QQBrowser/숫자).

예외(2026-11-20): 탐색 영역 오른쪽의 '사이트 운영자 도구' `ua-check.html`은 현재 브라우저를 진단하는 데 쓰이므로 그대로 열어야 하며 위 분기 대상에 넣지 않습니다. 차단된 브라우저야말로 이 진단 페이지를 가장 필요로 하기 때문입니다.

## AdSense 저가치 콘텐츠 개선(2026-12-03)

AdSense 심사에 제출된 것은 루트 도메인 `dujeongil-galaxy.github.io`였습니다. 기존 루트 페이지는 탐색 카드 한 장(한 문장 + 버튼 + aff 홍보 링크 + 푸터 링크)에 불과해 '저가치 콘텐츠'로 판정되었습니다. 개선 후 루트 페이지는 6개의 자체 실질 콘텐츠 섹션을 갖췄습니다: 이 사이트가 하는 일, 평가 기준, 증거 등급, 이 일을 하는 이유, 데이터 오류 수정과 출처, 자주 묻는 질문. `aff=` 매개변수가 붙은 홍보 링크를 삭제했고(제휴 마케팅 랜딩 페이지의 고위험 신호), Organization / WebSite / WebPage / FAQPage 구조화 데이터를 추가했습니다. 문구는 메인 사이트에 이미 있는 사실과 기준만 가져왔으며 입장을 새로 추가하지 않았습니다.

검증 스크립트 `scripts/verify.cjs`에도 같은 단언을 추가했습니다: aff 링크 없음, 6개 섹션 모두 존재, FAQ ≥ 4개, FAQPage 구조화 데이터 존재, 태그를 제거한 본문의 중국어 문자 ≥ 900. 5개 결함 주입(aff 다시 넣기 / 섹션 삭제 / 탐색 페이지로 퇴화 / FAQPage 삭제 / UA 예외 삭제)이 모두 실패로 판정됩니다. 변경은 반드시 기록하며, 커밋 후 여기에 실제 해시를 보완하세요.

## 탐색 영역(2026-11-20)

카드 중간 한 줄에 링크 두 개가 있습니다. 왼쪽은 `Repositories`(R 대문자, 사이트 운영자가 2026-11-21에 지정; GitHub 저장소 목록이며 기존 'GitHub 全部仓库'를 사이트 운영자 요청으로 짧게 바꿈), 오른쪽은 '사이트 운영자 도구' → `https://dujeongil-galaxy.github.io/shuangxiugou/ua-check.html`입니다. `scripts/verify.cjs` + `.github/workflows/verify.yml`이 문구, 목표, 순서를 이중으로 검증합니다.

범위 확대 근거: 메인 저장소 `archive/wechat-liciaotiao-2023/`에 수록된 2023-08-24자 WeChat 글 두 편(텐센트 측 변호사 서한과 작성자 응답)은 '李跳跳'이 QQ 브라우저 광고 서비스를 차단한 논란을 기록하고 있습니다. 사이트 운영자는 이를 근거로 QQ 브라우저를 WeChat/QQ 내장 브라우저와 동일하게 취급하기로 했습니다.

## 推荐

VPN机场推荐：

https://47.112.97.173:8000/register?aff=v17mHNYv

备用线路：

https://43.129.78.33:8000/register?aff=v17mHNYv · https://74.82.196.10:8000/register?aff=v17mHNYv

点击[这里](https://github.com/dujeongil-galaxy)关注我的其他项目
