# PinBoard — Technical Documentation

**Project Name:** PinBoard  
**Tagline:** Every Notice. One Board.  
**Version:** 1.0.0  

---

## 1. System Overview & Architecture

PinBoard is a client–server web application built with a **React + Tailwind CSS** single-page frontend communicating over HTTPS/HTTP JSON REST APIs with a **Flask** backend backed by **MySQL**.

```text
┌──────────────────────────────┐        REST / JWT        ┌──────────────────────────────┐
│   React Frontend (Vite)      │ ───────────────────────► │   Flask REST API             │
│   - Corkboard (dnd-kit)      │ ◄─────────────────────── │   - Auth & Admin Invites     │
│   - Student / Admin Pages    │                          │   - Notices & File Uploads   │
└──────────────────────────────┘                          │   - APScheduler (60s sweep)  │
                                                          └──────────────┬───────────────┘
                                                                         │ PyMySQL
                                                                         ▼
                                                          ┌──────────────────────────────┐
                                                          │   MySQL (pinboard_db)        │
                                                          │   6 Relational Tables        │
                                                          └──────────────────────────────┘
```

### Core Design Principles
- **Backend-Enforced Authorization:** UI controls are hidden for students, and every privileged endpoint validates JWT identity and `role == "admin"` against the `users` table.
- **Year-Based Isolation:** Student queries ignore any client-supplied year parameter and filter strictly by the authenticated user's `academic_year`.
- **Environment-Driven Secrets:** All database credentials, JWT secrets, initial admin bootstrap values, and optional Firebase credentials live in `.env` (never committed).

---

## 2. Project Structure

```text
PinBoard/
├── .gitignore
├── README.md
├── docs/
│   ├── DOCUMENTATION.md
│   └── screenshots/
├── backend/
│   ├── app.py                        # Flask factory, CORS, JWT, error handlers, scheduler
│   ├── config.py                     # Loads .env settings
│   ├── db.py                         # PyMySQL connection & schema runner
│   ├── schema.sql                    # DDL for all 6 MySQL tables
│   ├── requirements.txt
│   ├── .env.example
│   ├── routes/
│   │   ├── auth.py                   # Student register/login, Admin login, /me
│   │   ├── admin.py                  # Admin list & single-use invitation endpoints
│   │   ├── notices.py                # Notice CRUD, uploads, position, pin, archive
│   │   └── notifications.py          # Notification history, read state, FCM token
│   ├── services/
│   │   ├── auth_store.py             # MySQL user & invitation persistence
│   │   ├── decorators.py             # @admin_required RBAC decorator
│   │   ├── notice_service.py         # MySQL notice, year, attachment & archive queries
│   │   ├── notification_service.py   # Targeted student notifications & optional FCM
│   │   └── scheduler.py              # APScheduler background auto-archiver
│   ├── scripts/
│   │   ├── init_db.py                # Initializes database and tables
│   │   └── bootstrap_admin.py        # Provisions initial administrator from .env
│   ├── tests/
│   │   └── test_security_rbac.py     # Automated RBAC & security unit tests
│   └── uploads/                      # Stored notice attachments
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── .env.example
    └── src/
        ├── App.jsx                   # Router & corkboard controller
        ├── index.css                 # Corkboard texture & frame styles
        ├── api/client.js             # Fetch wrapper with Bearer JWT
        ├── context/AuthContext.jsx   # Global auth state & session restore
        ├── services/fcm.js           # Browser notification permission helper
        ├── components/
        │   ├── Navbar.jsx
        │   ├── Corkboard.jsx
        │   ├── NoticeCard.jsx
        │   ├── NoticeModal.jsx
        │   └── NoticeForm.jsx
        └── pages/
            ├── StudentRegister.jsx
            ├── StudentLogin.jsx
            ├── AdminLogin.jsx
            ├── AdminInviteRegister.jsx
            ├── AdminManage.jsx
            ├── CreateNotice.jsx
            ├── EditNotice.jsx
            ├── Dashboard.jsx
            ├── PinnedNotices.jsx
            ├── ArchivedNotices.jsx
            ├── Notifications.jsx
            └── Profile.jsx
```

---

## 3. Database Schema (`pinboard_db`)

Defined in `backend/schema.sql` using InnoDB and `utf8mb4_unicode_ci`:

| Table | Purpose | Key Constraints |
| --- | --- | --- |
| `users` | Stores students and admins/teachers | `email` UNIQUE, `student_id` UNIQUE, `employee_id` UNIQUE, `role` ENUM(`student`, `admin`) |
| `notices` | Stores notice content, styling, board `(pos_x, pos_y)`, pin & archive state | `created_by` FK → `users(id)` |
| `notice_years` | Maps each notice to target academic years (`1`–`4`) | `UNIQUE (notice_id, academic_year)`, FK → `notices(id)` ON DELETE CASCADE |
| `notice_attachments` | Stores file metadata and UUID-prefixed disk filename | `stored_filename` UNIQUE, FK → `notices(id)` ON DELETE CASCADE |
| `notifications` | Per-student notification records for new notices | `UNIQUE (user_id, notice_id)`, FKs → `users(id)`, `notices(id)` |
| `admin_invitations` | Single-use, expiring tokens for onboarding new admins | `token` UNIQUE, FKs → `users(id)` |

---

## 4. Authentication & Admin Invitation Workflow

1. **Initial Administrator:** Provisioned exclusively by the system owner via `backend/scripts/bootstrap_admin.py` using `INITIAL_ADMIN_*` variables in `backend/.env`. Public registration cannot assign `role="admin"`.
2. **Student Registration:** `POST /api/auth/register` validates Full Name, Email, Password (min 8 chars), Student ID, and Academic Year (`1`–`4`), hashes the password with Werkzeug, and forces `role="student"`.
3. **Admin Invitation Flow:**
   - An authenticated admin calls `POST /api/admin/invitations` to generate a `secrets.token_urlsafe(32)` token valid for 48 hours.
   - The invitee opens `/admin/invite/:token`, which verifies token validity via `GET /api/admin/invitations/<token>`.
   - Submitting the form calls `POST /api/admin/invitations/<token>/accept`, creating the `role="admin"` account and setting `used_at` so the token cannot be reused.

---

## 5. REST API Reference

### Health
- `GET /api/health` — Returns service and MySQL connectivity status (`connected` / `unavailable`).

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Public student registration.
- `POST /api/auth/login` — Student/general login; returns JWT `access_token` and `user`.
- `POST /api/auth/admin/login` — Admin/Teacher login; rejects non-admin accounts with `403`.
- `GET /api/auth/me` *(JWT)* — Returns the authenticated user's profile.

### Admin Management (`/api/admin`)
- `GET /api/admin/users` *(Admin)* — Lists authorized admins/teachers.
- `GET /api/admin/invitations` *(Admin)* — Lists invitation links and statuses (`pending`, `used`, `expired`).
- `POST /api/admin/invitations` *(Admin)* — Generates a new single-use invitation link.
- `GET /api/admin/invitations/<token>` — Validates whether an invitation token is active.
- `POST /api/admin/invitations/<token>/accept` — Registers an invited Admin/Teacher and consumes the token.

### Notices (`/api/notices`)
- `GET /api/notices` *(JWT)* — Lists notices. Query params: `archived=true|false`, `pinned=true|false`, `year=1..4` (admins only; students are always filtered by their DB `academic_year`).
- `GET /api/notices/<id>` *(JWT)* — Returns notice details and attachments (returns `403` if student's year is not targeted).
- `POST /api/notices` *(Admin)* — Creates a notice (`multipart/form-data` or JSON), stores optional attachment, and creates targeted student notifications.
- `PUT /api/notices/<id>` *(Admin)* — Updates notice content, visibility, expiration, or attachment.
- `DELETE /api/notices/<id>` *(Admin)* — Deletes a notice and removes attached files from disk.
- `PATCH /api/notices/<id>/position` *(Admin)* — Updates `{ pos_x, pos_y }` coordinates (clamped `>= 16`).
- `PATCH /api/notices/<id>/pin` *(Admin)* — Sets `{ is_pinned: true|false }`.
- `PATCH /api/notices/<id>/archive` *(Admin)* — Archives or restores a notice (`{ is_archived, duration_days }`).
- `GET /api/notices/<id>/attachments/<attachment_id>` *(JWT)* — Downloads attachment after verifying notice visibility.

### Notifications (`/api/notifications`)
- `GET /api/notifications` *(JWT)* — Returns user's notification history and `unread_count`.
- `PATCH /api/notifications/<id>/read` *(JWT)* — Marks a single notification as read.
- `PATCH /api/notifications/read-all` *(JWT)* — Marks all user notifications as read.
- `POST /api/notifications/fcm-token` *(JWT)* — Saves browser FCM token for push notifications.

---

## 6. Background Archiving & Notifications

- **Automatic Archiving:** `backend/services/scheduler.py` runs `archive_expired_notices()` every 60 seconds via `APScheduler`, setting `is_archived = 1` and `archived_at = UTC_TIMESTAMP()` for any active notice whose `expires_at <= UTC_TIMESTAMP()`. Active board queries also exclude expired notices immediately.
- **Notifications:** On notice creation, `notification_service.py` inserts notification rows for all students matching `target_years`. If `FIREBASE_CREDENTIALS_PATH` is configured in `backend/.env` and students have registered browser FCM tokens, multicast push notifications are dispatched via `firebase-admin`.

---

## 7. Security Controls & Testing

- **Password Hashing:** `werkzeug.security.generate_password_hash` / `check_password_hash`.
- **SQL Injection Prevention:** All MySQL queries use parameterized `%s` bindings via `PyMySQL`.
- **File Upload Hardening:** Extension allowlist (`pdf`, `png`, `jpg`, `jpeg`, `gif`, `doc`, `docx`, `txt`), `secure_filename`, UUID-prefixed storage filenames, and `MAX_CONTENT_LENGTH` enforcement (`413` on overflow).
- **Automated Test Suite:** `backend/tests/test_security_rbac.py` verifies unauthenticated `401` rejections, student `403` enforcement across all admin endpoints, year-isolation on notices/attachments, invalid file rejection, and single-use/expired invitation rejection.
