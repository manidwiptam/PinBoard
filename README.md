# PinBoard — Every Notice. One Board.

**Interactive Digital Notice Board & Campus Announcement Management System**

PinBoard is a full-stack web application modeled after a traditional college green corkboard. Administrators and teachers can publish, pin, edit, and drag-and-drop pastel sticky-note notices anywhere on the board, target specific academic years, attach files, and invite additional administrators. Students view notices tailored to their academic year, download attachments, browse pinned and archived notices, and receive targeted notifications.

---

## Features

- **Digital Green Corkboard UI:** Natural green corkboard texture, wooden frame, pastel sticky-note cards (`yellow`, `pink`, `blue`, `cream`), subtle rotations, and pushpin decorations.
- **Role-Based Access Control (RBAC):** Separate Student and Admin/Teacher roles enforced on the Flask backend via JWT and `@admin_required`.
- **Secure Admin Provisioning & Invitations:** Initial administrator provisioned via backend CLI bootstrap (`.env`), plus single-use, expiring invitation links for additional Admins/Teachers.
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

## Live Screenshots

### Welcome & Green Corkboard
![PinBoard Welcome Corkboard](docs/screenshots/welcome-board.png)

### Student Registration & Login
| Student Registration | Student Login |
| --- | --- |
| ![Student Registration](docs/screenshots/student-register.png) | ![Student Login](docs/screenshots/student-login.png) |

### Admin / Teacher Login
![Admin Login](docs/screenshots/admin-login.png)

---

## Step-by-Step Execution Guide

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**
- **MySQL Server** running locally (default `127.0.0.1:3306`)

### 1. Clone the Repository
```bash
git clone https://github.com/manidwiptam/PinBoard.git
cd PinBoard
```

### 2. Backend Setup
Create and activate a Python virtual environment, then install dependencies:

**Windows (PowerShell):**
```powershell
python -m venv backend/venv
.\backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

**macOS / Linux:**
```bash
python3 -m venv backend/venv
source backend/venv/bin/activate
pip install -r backend/requirements.txt
```

### 3. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env`:
```powershell
Copy-Item backend\.env.example backend\.env
```
Edit `backend/.env` and set:
- `SECRET_KEY` and `JWT_SECRET_KEY` (32+ character random strings)
- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`
- `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_EMPLOYEE_ID`, `INITIAL_ADMIN_PASSWORD` (min 8 chars)

### 4. Initialize MySQL & Bootstrap Initial Admin
Run from inside `backend/`:
```powershell
cd backend
.\venv\Scripts\python.exe scripts\init_db.py
.\venv\Scripts\python.exe scripts\bootstrap_admin.py
```

### 5. Frontend Setup
From the project root:
```powershell
npm --prefix frontend install
```
*(Optional)* Copy `frontend/.env.example` to `frontend/.env` if customizing `VITE_API_BASE_URL` or adding Firebase Web SDK credentials later.

### 6. Run the Application
Start the Flask API (from `backend/`):
```powershell
.\venv\Scripts\python.exe app.py
```
In a second terminal, start the Vite frontend (from project root):
```powershell
npm --prefix frontend run dev
```

Open **http://localhost:5173/** in your browser:
- **Student Login / Register:** `/login` and `/register`
- **Admin / Teacher Login:** `/admin/login`

### 7. Run Security & Build Verification
```powershell
cd backend
.\venv\Scripts\python.exe -m unittest discover -s tests -v
cd ..
npm --prefix frontend run build
```

---

## Documentation
See [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) for the complete architecture, database schema, REST API reference, and security design.
