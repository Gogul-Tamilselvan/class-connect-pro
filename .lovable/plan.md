# Recorded Class Management — Build Plan

Stack: TanStack Start (React + SSR) + Lovable Cloud (Postgres, Auth, RLS). Inter font everywhere. Design tokens from RA Business School reference (deep green `#083324`, orange accent `#f97316`, premium dashboard look).

## 1. Design System
- Define tokens in `src/styles.css`: `--brand #083324`, `--brand-light #0f5c3e`, `--accent #f97316`, surfaces, borders, success/warning/danger, radius, shadows — all in oklch.
- Inter (400/500/600/700) loaded globally; replaces both Syne and DM Sans from reference.
- Reuse shadcn components themed via tokens. Premium card style, soft shadows, rounded-xl.

## 2. Auth & Roles (Lovable Cloud)
- Email/password auth (username acts as email or stored in profile; login accepts username OR student ID).
- Tables:
  - `profiles` — id (uuid, FK auth.users), full_name, mobile, email, student_id (unique), username (unique), status (`pending`/`approved`/`rejected`), created_at.
  - `user_roles` — (user_id, role enum `admin`/`student`) + `has_role()` security-definer fn.
- Trigger creates `profiles` row on signup with status=`pending` and role=`student`.
- Admin account seeded manually (one admin user with role inserted via migration).
- Student login gate: must be `approved` to access student dashboard, otherwise show "Pending approval" screen.

## 3. Routes
```
/auth/student-login
/auth/student-register
/auth/admin-login
/auth/forgot-password
/_authenticated/student/...      (gated, role=student + approved)
  dashboard
  classes              (recorded class list w/ filters + calendar)
  classes/$videoId     (player + view-count enforcement)
  notifications
  contact
/_authenticated/admin/...        (gated, role=admin)
  dashboard
  students             (list, search, approve/reject, details, assign)
  courses              (CRUD courses + batches)
  videos               (CRUD videos, assign to course/batch/date)
  watch-counts         (per-student per-video views)
  notifications
```

## 4. Data Model
- `courses` (id, name, created_at)
- `batches` (id, course_id, name)
- `class_sessions` (id, course_id, batch_id, class_date)
- `student_assignments` (student_id, course_id, batch_id) — many-to-many
- `videos` (id, title, video_url, course_id, batch_id, class_date, uploaded_at)
- `video_views` (id, student_id, video_id, viewed_at) — one row per view; count via SQL.
- `notifications` (id, user_id NULL=broadcast-by-role, role, title, body, created_at, read_at)
- All tables: RLS enabled, GRANTs to authenticated/service_role, policies via `has_role()`.

## 5. View Limit Enforcement (3/student/video)
- Server function `recordVideoView({videoId})`:
  - Verifies student is assigned to video's course/batch.
  - Counts existing rows in `video_views` for (student, video).
  - If ≥3 → throws "Maximum viewing limit reached".
  - Else inserts row, returns `{used, remaining, videoUrl}`.
- Player page calls this on play; shows badge (e.g. "2/3 used"). At 3/3, player disabled with the exact message.
- RLS prevents direct insert bypass; only server function path used.

## 6. Admin Features
- Dashboard: 4 summary cards (Total Students, Pending Approvals, Total Courses, Total Videos).
- Students: searchable table, Approve/Reject buttons (updates `profiles.status` + creates notification), drawer with full details + course/batch assignment.
- Videos: form (title, URL, course, batch, class_date) → insert; edit/delete actions; auto-creates "new recording" notifications for assigned students.
- Watch Counts: table grouped by video → expandable per student showing used/remaining.

## 7. Student Features
- Dashboard: welcome card with name/ID/batch/course; lists of assigned courses, recent 5 recordings, latest notifications, quick links.
- Recorded Classes: grid of assigned videos only (RLS scoped), filters by date + course, search by title. Each card shows title, class date, course, view status badge.
- Calendar: simple date picker → loads videos for that date; empty state "No recording available".
- Notifications page: list with read/unread.
- Contact: card with info + WhatsApp button (wa.me link).

## 8. Notifications
- Generated server-side on: registration (admin), approval (student), new video upload (assigned students), course assigned (student).
- Simple bell indicator with unread count in topbar.

## 9. Responsive
- Sidebar collapses to icon mode on tablet, drawer on mobile (shadcn sidebar).
- Cards stack; tables become card lists on mobile.

## Technical Notes
- All DB writes through `createServerFn` + `requireSupabaseAuth`; admin-only fns also check `has_role(uid,'admin')`.
- Zod validation on every input.
- `_authenticated/route.tsx` integration-managed gate; additional role check inside child layouts.
- Forgot password: `resetPasswordForEmail` + `/auth/reset-password` page.
- Username/StudentID login: server fn resolves to email, then `signInWithPassword`.

## Out of Scope (per request)
Landing page, blog, payments, certificates, live classes, chat, forum, assignments, exams.
