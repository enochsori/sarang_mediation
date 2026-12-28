# 사랑교회 말씀묵상 — 관리자 권한 및 참여 대시보드

기준 GitHub main: d2d1d9ecfb514c6333ef97d26cafe4ca9cacea92

## 주요 변경
- 기존 이메일/비밀번호 로그인 계정 하나로 사용합니다. 별도 관리자 비밀번호/검수 쿠키는 이제 권한을 부여하지 않습니다.
- 관리자는 `qt_private.qt_admins`에 등록된 Supabase Auth UUID로만 판별합니다. 회원이 자신의 metadata를 편집해도 관리자 권한이 생기지 않습니다.
- 관리자 계정으로 로그인하면 계정 메뉴 및 기존 검수 배너에서 `/admin` 대시보드에 접근할 수 있습니다. 기존 미래 묵상 검수 권한은 유지됩니다.
- 가입 계정 수, 이메일 인증 수, 오늘 완료 수 및 비율, 선택 월 참여 회원 수, 일별 완료 인원, 회원별 오늘/월/전체 완료 및 최근 완료 날짜.
- Day/Night 및 KO/EN/FR 연동. 개인 묵상 노트와 밑줄은 제공하지 않습니다. 기존 `qt_user_records` RLS 그대로 유지합니다.
- 통계는 서버에 저장된 완료 표시를 집계하며 실제로 묵상이 등록된 날짜만 포함합니다. 미래 날짜와 tombstone(삭제 처리)을 제외합니다. 비로그인 기록과 동기화되지 않은 기록은 포함하지 않습니다. 완료 표시는 사용자의 자가 기록이지 실제 말씀 읽기 시간을 측정한 값이 아닙니다.

## 1. 작업 브랜치 만들기 (Mac 터미널)
작업 중인 변경사항이 있으면 먼저 정리한 뒤 진행합니다.

```bash
cd "$HOME/Documents/Web Dev./sarang_mediation"
git status
git switch main
git pull --ff-only
git switch -c feature/admin-dashboard
unzip -o ~/Downloads/sarang-qt-admin-dashboard-v1.zip -d .
git status --short
```

## 2. Supabase에 새 권한 기능 추가
반드시 앱 코드보다 먼저 SQL을 실행합니다. 기존 테이블과 데이터를 삭제하지 않는 신규 migration입니다.
터미널:
```bash
pbcopy < supabase/migrations/20261227_qt_admin_roles.sql
```
Supabase Dashboard → SQL Editor → New query → Cmd+V → Run.
이 SQL은 한 번만 실행합니다. 이미 성공했다면 다시 실행할 필요가 없습니다.
`qt_private` 스키마를 Data API의 exposed schemas로 추가하지 마세요.

## 3. 관리자 계정 지정
SQL Editor의 새 쿼리에서 인증된 사용자 목록을 확인합니다. 이메일은 본인 계정 확인에만 사용합니다.

```sql
select id, email, raw_user_meta_data->>'full_name' as name
from auth.users
where email_confirmed_at is not null
order by created_at desc;
```

본인의 UUID를 복사하여 아래에 입력합니다. 예시 텍스트를 실제 UUID로 교체합니다.

```sql
insert into qt_private.qt_admins (user_id)
select id from auth.users
where id = '여기에-본인-UUID'::uuid
  and email_confirmed_at is not null
on conflict (user_id) do nothing;
```

관리자 등록 확인:
```sql
select u.id, u.email, a.granted_at
from qt_private.qt_admins a
join auth.users u on u.id = a.user_id;
```

권한 회수가 필요할 때만 실행:
```sql
delete from qt_private.qt_admins
where user_id = '회수할-실제-UUID'::uuid;
```

일반 회원에게 권한 부여는 하지 않습니다. 사용하는 계정은 이메일을 확인하고 강력하고 고유한 비밀번호를 사용하세요.

## 4. 로컬 테스트
추가 npm dependency 또는 Vercel 환경변수는 없습니다.

```bash
npm run lint && npm run build
npm run dev
```

- 관리자: 기존 계정으로 로그인 → 계정 메뉴 → 관리자 대시보드. 이름과 이메일, 완료 일수 등 확인.
- 이번 달/지난 달 변경, 검색, 새로고침, Day/Night, KO/EN/FR 확인.
- 일반 회원: 관리자 메뉴 및 검수 배너가 없어야 합니다. 직접 /admin 입력해도 관리자 권한 안내만 표시되어야 합니다.
- 로그아웃: /admin 접근 시 일반 로그인 페이지. 기존 qt_admin_preview 쿠키로 권한이 생기면 안 됩니다.
- 관리자 권한 회수 후 새로고침: 관리자 메뉴와 데이터 접근 차단.
- 관리자 계정이라도 다른 회원의 qt_user_records 테이블은 기존 RLS상 직접 읽을 수 없어야 합니다.
- 기록 동기화, 묵상 완료, 비밀번호 재설정, 알림 설정은 기존 동작이 유지되어야 합니다.

## 5. 배포 (로컬 테스트 확인 후)
```bash
git add src/app/admin/page.tsx src/components/AccountMenu.tsx src/components/AdminDashboard.tsx src/components/ThemeQTClient.tsx src/lib/admin-auth.ts src/proxy.ts supabase/migrations/20261227_qt_admin_roles.sql admin-instructions/README.md
git commit -m "feat: account-based admin roles and QT participation dashboard"
git switch main
git merge --no-edit feature/admin-dashboard
git push origin main
```

Vercel 자동배포가 완료된 뒤 운영 도메인에서 관리자와 일반 회원으로 각각 검증합니다.
기존 QT_ADMIN_PASSWORD 환경변수는 이 배포 이후 관리자 로그인 용도로 더 이상 사용하지 않습니다.
**QT_ADMIN_SECRET은 기존 비밀번호 재설정 링크 서명에 여전히 사용되므로 삭제하거나 변경하지 마세요.**
SUPABASE_SERVICE_ROLE_KEY 등 기존 환경변수도 유지합니다.

## 검증 범위
- 실제 GitHub main 소스에 적용하여 npm lint와 Next.js production build 확인.
- 로컬 PostgreSQL 호환 엔진에서 migration 실행, 관리자 부여/회수, 일반회원·비로그인 접근 차단, 사용자 metadata 변조 차단, 기존 RLS 격리, 완료 일수/통계와 미동기화/미완료·미래·비정상 날짜 제외를 확인.
- 실제 운영 Supabase 및 Vercel에는 접근하거나 변경하지 않았습니다. 실제 사용자 계정 관리자 지정과 로그인 테스트는 위 절차로 필요합니다.
