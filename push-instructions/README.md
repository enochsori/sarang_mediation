# 사랑교회 말씀묵상 — Web Push 알림 v1

현재 GitHub main (2026-12-25 확인)의 인증/개인 기록/당일 묵상 완료 기능 위에 적용합니다.
기존 DB 콘텐츠와 개인 기록은 수정하지 않습니다. 이 ZIP은 실제 저장소의 변경/추가 파일만 담고 있으며, GitHub에는 아직 커밋하지 않았습니다.

## 1. 프로젝트 루트에 적용 (Mac 터미널)

```bash
git status
git switch -c feature/push-notifications
unzip -o ~/Downloads/sarang-qt-push-v1.zip -d .
npm install --save-exact web-push@3.6.7
npm install -D --save-exact @types/web-push@3.6.4
```

기존 작업이 남아 있으면 덮어쓰기 전에 보호하세요. 기존 서비스 워커가 별도 경로로 추가된 경우 이 패치가 이를 자동 교체하지 않습니다.

## 2. DB 마이그레이션

터미널에서:
```bash
pbcopy < supabase/migrations/20261225_qt_push_notifications.sql
```
Supabase → SQL Editor → New query → 붙여넣기 → Run.
이 SQL은 두 테이블, 인덱스, 서버용 RPC와 권한만 생성합니다. 기존 데이터를 삭제하지 않습니다.
성공 후 Table Editor에 qt_notification_settings, qt_push_subscriptions가 생성됩니다.
Service role만 직접 읽고 쓰며, 앱은 검증된 로그인 세션과 계정 ID로 사용자별 API를 제공합니다.
마이그레이션은 최초 1회 실행합니다.

## 3. 환경 변수 생성

터미널:
```bash
npx web-push generate-vapid-keys
openssl rand -hex 32
```

첫 번째 명령에서 Public Key와 Private Key 한 세트, 두 번째 명령에서 cron 인증 비밀을 얻습니다.
기존 .env.local을 그대로 두고 다음 네 변수를 추가합니다(값은 예시이므로 실제 값으로 교체):

```dotenv
QT_VAPID_PUBLIC_KEY=생성한_public_key
QT_VAPID_PRIVATE_KEY=생성한_private_key
QT_VAPID_SUBJECT=mailto:실제관리자연락이메일
QT_PUSH_CRON_SECRET=openssl로_생성한_비밀
```

Vercel 프로젝트 Environment Variables의 Production에도 동일하게 등록합니다.
기존 NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY는 이미 설정되어 있어야 합니다.
VAPID public key는 브라우저가 사용하지만 private key와 cron secret은 서버 전용입니다.
비밀키를 채팅/스크린샷/Git에 노출하지 마세요. 같은 프로젝트에서 VAPID 키를 계속 사용합니다(변경 시 기기 재구독 필요).

## 4. 로컬 검증 및 배포

```bash
npm run lint
npm run build
npm run dev
```

로그인 → 우측 계정 아이콘 → 묵상 알림 설정.
계정별 공유 시간(5분 단위) 및 완료 시 건너뛰기, 현재 브라우저 등록/해제, 기기 목록과 테스트 알림.
Mac localhost는 지원 브라우저에서 테스트 가능하며 iPhone/iPad는 실제 HTTPS 사이트를 홈 화면에 설치한 상태에서 열어 테스트합니다.
DB 설정 완료 후 Vercel Production 환경변수를 확인하고 Git 커밋, main 병합, 배포합니다.
로그인 여부, 기기 등록, 알림 권한, 테스트 알림 수신을 실제 기기에서 검증하기 전에는 자동 발송 일정을 활성화하지 마세요.

## 5. 자동 발송 활성화 (테스트 알림 성공 후만)

Supabase Dashboard → Vault에서 새 secret 추가:
- Name: qt_push_cron_secret
- Secret: Vercel QT_PUSH_CRON_SECRET과 같은 값
- Description: Sarang QT Web Push scheduler

Dashboard Cron/Extensions에서 pg_cron 및 pg_net 활성화를 확인합니다.
터미널에서:
```bash
pbcopy < push-instructions/enable-schedule.sql
```
Supabase SQL Editor → 새 쿼리 → 붙여넣기 → Run.
이 스케줄은 5분마다 인덱스 검색을 수행하고, 실제로 발송 대상이 있는 경우에만
https://qt.sarangchurch.ca/api/internal/qt-push 를 호출합니다.
SQL에 비밀값이 직접 들어가지 않으며 Vault에서 읽어 Authorization으로 전달합니다.
Cron Jobs에서 sarang-qt-push와 sarang-qt-push-history-cleanup을 확인하세요.
Cron을 즉시 정지하려면 SQL Editor에서:
```sql
select cron.unschedule('sarang-qt-push');
```
이미 등록된 구독/설정은 유지됩니다.

## 동작 정책과 운영 제한

- 기본 오전 7시, 몬트리올/토론토 시간(EST/EDT 자동 적용), 5분 단위, 계정당 최대 8개.
- 로그인 사용자만 등록 가능. 알림 권한 및 구독은 각 기기에서 명시적으로 허용.
- 계정 메뉴에서 일반 로그아웃하면 현재 기기만 등록 해제 시도. 다른 기기는 유지.
- 쿠키를 강제로 삭제하거나 세션이 자연 만료돼도 푸시 구독 자체는 별도이므로, 기기 해제 또는 브라우저 알림 권한 취소 필요. 서버/브라우저 오류 때문에 로그아웃 시 해제가 실패할 수 있으며 만료 응답은 서버에서 정리.
- 현재 알림의 언어는 기기를 등록할 당시의 언어를 사용. 변경하려면 해당 기기의 알림을 끄고 원하는 언어로 다시 등록.
- 당일 완료 여부는 기존 qt_user_records의 completion:YYYY-MM-DD 및 유효 payload를 조회.
- 하루 한 번 발송 **시도**, 200기기씩 최대 25개 동시 발송; 대량 동시 예약은 여러 5분 주기에 나뉠 수 있음.
- 잘못된/만료된 구독(404/410) 삭제. 네트워크 일시 실패는 중복 방지를 우선해 동일일 재시도하지 않음. 30분 이상 지연된 예약은 다음 날로 넘김.
- OS 알림 차단, 네트워크 장애, 데스크톱 종료, 제조사 절전 정책 등으로 정시 도착을 보장하지 않음.
- 개인 메모 내용은 발송하지 않음. 서비스 워커는 Push와 알림 클릭만 처리하고 인증·묵상 페이지를 캐싱하지 않음.
- 테스트 알림은 계정당 1분에 한 번. 서버에서 push provider 허용 목록을 검증.
- Cron은 Supabase에서 운영, 실제 발송 코드는 Node.js의 web-push 지원이 안정적인 기존 Vercel API에 둠. Vercel 함수 호출/CPU/메모리와 DB/Cron 사용량 모니터링 필요. 별도 유료 push 서비스 없음.

## 검증 범위

로컬 PGlite에서 마이그레이션, 역할 권한, 시간대, 사용자 소유권, 완료자 제외, 중복 시도 차단, 기기 개수, 테스트 제한 검증.
Next.js 16.4.6의 Cache Components 활성화 테스트 프로젝트에서 변경 코드 타입/ESLint/빌드 성공.
모의 브라우저에서 구독/해제/재진입/알림 클릭 및 API 인증 테스트.
실제 Apple/Google 수신, 실제 Vercel 환경과 Supabase Cron 실행은 아직 직접 검증하지 않았습니다.
