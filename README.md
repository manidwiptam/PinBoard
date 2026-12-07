# PinBoard — Every Notice. One Board.

**Interactive Digital Notice Board & Campus Announcement Management System**

PinBoard is a full-stack web application modeled after a traditional college green corkboard. Administrators and teachers can publish, pin, edit, and drag-and-drop pastel sticky-note notices anywhere on the board, target specific academic years, attach files, and invite additional administrators. Students view notices tailored to their academic year, download attachments, browse pinned and archived notices, and receive targeted notifications.

---

## Features

- **Digital Green Corkboard UI:** Natural green corkboard texture, wooden frame, pastel sticky-note cards (`yellow`, `pink`, `blue`, `cream`), subtle rotations, and pushpin decorations.
- **Role-Based Access Control (RBAC):** Separate Student and Admin/Teacher roles enforced on the Flask backend via JWT and `@admin_required`.
- **Secure Admin Provisioning & Invitations:** Initial administrator provisioned via backend CLI bootstrap, plus single-use, expiring invitation links for additional Admins/Teachers.
- **Drag-and-Drop Positioning:** Admins can freely position notices anywhere on the board using `@dnd-kit/core` with `(pos_x, pos_y)` persisted in MySQL.
- **Academic-Year Visibility:** Notices target `1st`–`4th Year` or `All Years`; students only see notices intended for their enrolled year.
- **Automatic Archiving:** `APScheduler` background job sweeps expired notices to the Archive section every 60 seconds without requiring user traffic.
- **Attachments & Notifications:** Authenticated file downloads (`PDF`, `PNG`, `JPG`, `DOC`, `DOCX`, `TXT`), in-app notification history with unread badge, and optional Firebase Cloud Messaging (FCM) configuration.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React.js, Vite, Tailwind CSS, React Router, `@dnd-kit/core`, Lucide Icons |
| **Backend** | Python, Flask, Flask-CORS, Flask-JWT-Extended, APScheduler, Werkzeug |
| **Database** | MySQL (`PyMySQL`) |

---

## Screenshots

### Welcome & Green Corkboard
![PinBoard Welcome Corkboard](docs/screenshots/welcome-board.png)

### Student Registration & Login
| Student Registration | Student Login |
| --- | --- |
| ![Student Registration](docs/screenshots/student-register.png) | ![Student Login](docs/screenshots/student-login.png) |

### Admin / Teacher Login
![Admin Login](docs/screenshots/admin-login.png)

---

## Deployment & Setup Guide

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**
- **MySQL** database instance

### 1. Clone the Repository
```bash
git clone https://github.com/manidwiptam/PinBoard.git
cd PinBoard
```

### 2. Backend Setup
Create a Python virtual environment and install dependencies:
```bash
python -m venv backend/venv
# Windows: .\backend\venv\Scripts\python.exe -m pip install -r backend/requirements.txt
# macOS/Linux: ./backend/venv/bin/pip install -r backend/requirements.txt
```

### 3. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and configure your database connection, application secrets, frontend origin, and initial administrator settings according to your environment.

Copy `frontend/.env.example` to `frontend/.env` and set your API base URL (and optional Firebase config if using push notifications).

### 4. Initialize Database & Bootstrap Initial Admin
Run from inside `backend/`:
```bash
python scripts/init_db.py
python scripts/bootstrap_admin.py
```

### 5. Build Frontend & Start Services
Install frontend packages and build for production:
```bash
npm --prefix frontend install
npm --prefix frontend run build
```

Start the backend API service (use a production WSGI server such as Gunicorn or Waitress in live deployments) and serve the built `frontend/dist/` assets via your web server or reverse proxy.

### 6. Run Security & Build Verification
```bash
cd backend
python -m unittest discover -s tests -v
cd ..
npm --prefix frontend run build
```

---

## Documentation
See [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) for the complete architecture, database schema, REST API reference, and security design.
