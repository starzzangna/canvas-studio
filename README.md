# Canvas Studio

**[편집기 열기](https://starzzangna.github.io/canvas-studio/)** · [자동 검증과 배포 기록](https://github.com/starzzangna/canvas-studio/actions/workflows/pages.yml)

여행 기획전 포스터와 숙소 배너를 편집하는 React · TypeScript 디자인 도구입니다. 브라우저에서 시안의 문구와 사진을 바꾸고, 채널별 크기로 조정한 뒤 PNG·SVG 또는 다시 편집할 수 있는 작업 파일로 저장합니다.

[설계와 대안](docs/architecture.md) · [검증 결과와 재현 절차](docs/verification.md) · [모바일](docs/screenshots/mobile.png) · [사진 배너](docs/screenshots/second.png) · [내보낸 PNG](docs/screenshots/output.png)

![제주 여행 포스터에서 메인 타이틀을 선택한 데스크톱 편집기](docs/screenshots/desktop.png)

## 직접 확인할 세 가지 흐름

1. **한 번의 동작을 한 단계로 되돌립니다.** 메인 타이틀을 드래그하고 Ctrl+Z를 누릅니다. 이동 중 Esc를 누르면 원래 위치로 돌아갑니다. 격자 맞춤은 10px 단위이며 Alt를 누른 동안 해제됩니다. Shift를 누르고 모서리를 조절하면 비율을 유지합니다.
2. **같은 배너를 다른 규격으로 만듭니다.** 템플릿에서 제주 스테이 배너를 고르고 혜택 문구를 수정합니다. 아트보드에서 상품 카드나 피드로 바꾸고 미리보기로 배치를 점검합니다. 작은 화면에서는 하단 레이어·속성 버튼으로 편집합니다.
3. **두 탭의 작업을 각각 보존합니다.** 같은 주소를 두 탭에서 열고 첫 탭을 수정한 뒤 저장됨 표시를 기다립니다. 나머지 탭을 수정하면 저장 충돌을 안내합니다. 내 시안 내보내기에서 작업 파일을 내려받고 최신본을 확인합니다. 새 시안의 작업 파일 열기로 백업을 다시 편집할 수 있습니다.

## 실행과 검증

Node.js 24와 pnpm 11을 사용합니다. 필수 환경 변수나 별도의 서버 계정은 없습니다.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

개발 주소는 http://127.0.0.1:4340/ 입니다. 제품 빌드는 `pnpm build` 후 `pnpm preview`로 http://127.0.0.1:4341/ 에서 확인합니다. 브라우저는 포트별로 저장소를 구분합니다.

```sh
pnpm verify
```

Biome 검사, TypeScript 검사, Node 단위 테스트, Vite 빌드, Playwright 검사를 순서대로 실행합니다. 테스트는 4342번 포트와 설치된 Chrome을 사용합니다. Chrome이 없는 환경에서는 `pnpm exec playwright install chromium`을 실행한 뒤 환경 변수 `BROWSER_CHANNEL`을 `chromium`으로 설정합니다.

## 배포와 공개 데모 검사

GitHub Actions는 main 브랜치와 풀 리퀘스트에서 Chromium으로 전체 검사를 실행합니다. main의 검증을 통과한 빌드만 GitHub Pages로 배포합니다. 저장소의 Pages 소스는 GitHub Actions입니다.

배포 후 PowerShell에서 다음과 같이 공개 주소를 검사합니다. Playwright가 각 검사마다 독립된 브라우저 환경을 만들며 개인 브라우저의 저장된 작업은 변경하지 않습니다.

```powershell
$env:TEST_PAGES = '1'
try { pnpm test } finally { Remove-Item Env:TEST_PAGES }
```

## 구현과 범위

- [Forma UI](https://github.com/starzzangna/forma-ui)의 Canvas 브랜드와 Button, TextField, Select, Switch, Dialog, RadioGroup, Checkbox, Alert, Skeleton을 사용합니다. [패키지 원본](https://github.com/starzzangna/forma-ui/tree/096943092f0bf5d32b7142fe4c115d84f589ec67)의 React·토큰 0.1.0을 pnpm pack으로 묶어 [vendor](vendor)에 포함했습니다. 별도 저장소를 설치할 필요가 없습니다.
- SVG 레이어 최대 100개를 지원합니다. 정렬·회전·잠금·숨김·순서 변경과 최근 80단계 실행 취소가 가능합니다. 키보드에서는 레이어 목록에서 Enter로 선택하고 방향키로 1px, Shift와 함께 10px씩 이동합니다. 이동 도구에서는 편집 영역에 초점을 두고 스크롤합니다.
- 첨부 사진은 PNG·JPEG·WebP 각각 최대 8MB입니다. 긴 변을 최대 2,000px로 줄여 WebP로 보관합니다. PNG는 1배 또는 2배, SVG는 사진과 사용한 Pretendard를 포함합니다. Georgia는 시스템 설치 여부에 따라 달라집니다.
- **현재 브라우저의 시안 한 건**을 IndexedDB에 자동 저장합니다. 새 시안은 기존 시안을 교체합니다. 실행 취소 기록은 새로고침 시 사라집니다. 장기 보관에는 최대 32MB인 `.canvas.json` 작업 파일을 사용하세요. 숨긴 레이어와 첨부 사진도 포함되므로 공유 전에 확인하세요.
- 예제의 상품과 혜택은 가상입니다. 편집·저장·파일 생성은 기기에서 실행하며 계정, 원격 동기화 및 공동 편집은 지원하지 않습니다.

## 리소스

제주 해안 그림은 [SVG 코드](src/Art.tsx)로 구성했습니다. 예제 사진은 Unsplash의 [제주 강과 바다](https://unsplash.com/photos/a-scenic-view-of-a-river-flowing-towards-the-ocean-LCBbzt5hZ94)와 [Beomjun Gil의 제주 바다](https://unsplash.com/photos/a-boat-in-the-water-6zAiNMJ0LVA)를 WebP로 변환했습니다. [사진 이용 조건](https://unsplash.com/license)과 [글꼴·라이브러리 라이선스](public/licenses)를 함께 제공합니다.
