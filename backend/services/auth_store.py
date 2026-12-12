import secrets
from datetime import datetime, timedelta, timezone
import pymysql
from werkzeug.security import generate_password_hash, check_password_hash
from db import db_cursor


class DuplicateUserError(Exception):
    pass


def _utc_now_naive():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _as_utc_iso(dt):
    if not dt:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


def create_user(*, full_name, email, password, role="student", academic_year=None, student_id=None, employee_id=None):
    normalized_email = email.strip().lower()
    password_hash = generate_password_hash(password)
    clean_student_id = student_id.strip() if student_id else None
    clean_employee_id = employee_id.strip() if employee_id else None

    try:
        with db_cursor(commit=True) as cursor:
            cursor.execute(
                """
                INSERT INTO users (full_name, email, password_hash, role, academic_year, student_id, employee_id)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    full_name.strip(),
                    normalized_email,
                    password_hash,
                    role,
                    academic_year,
                    clean_student_id,
                    clean_employee_id,
                ),
            )
            user_id = cursor.lastrowid
    except pymysql.err.IntegrityError as err:
        msg = str(err).lower()
        if "student_id" in msg:
            raise DuplicateUserError("This Student ID / Roll Number is already registered.")
        if "employee_id" in msg:
            raise DuplicateUserError("This Teacher ID / Employee ID is already registered.")
        if "email" in msg:
            raise DuplicateUserError("An account with this email already exists.")
        raise DuplicateUserError("An account with these details already exists.")

    return sanitize_user(find_user_by_id(user_id))


def find_user_by_email(email):
    with db_cursor() as cursor:
        cursor.execute("SELECT * FROM users WHERE email = %s", (email.strip().lower(),))
        return cursor.fetchone()


def find_user_by_id(user_id):
    with db_cursor() as cursor:
        cursor.execute("SELECT * FROM users WHERE id = %s", (int(user_id),))
        return cursor.fetchone()


def list_admins():
    with db_cursor() as cursor:
        cursor.execute(
            "SELECT id, full_name, email, role, academic_year, student_id, employee_id "
            "FROM users WHERE role = 'admin' ORDER BY id ASC"
        )
        return cursor.fetchall()


def verify_password(user, password):
    return check_password_hash(user["password_hash"], password)


def update_user_password(user_id, new_password):
    password_hash = generate_password_hash(new_password)
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "UPDATE users SET password_hash = %s WHERE id = %s",
            (password_hash, int(user_id)),
        )
        return cursor.rowcount > 0


def sanitize_user(user):
    if not user:
        return None
    return {
        "id": user["id"],
        "full_name": user["full_name"],
        "email": user["email"],
        "role": user["role"],
        "academic_year": user["academic_year"],
        "student_id": user["student_id"],
        "employee_id": user["employee_id"],
    }


def create_invitation(created_by_id, expires_hours=48):
    token = secrets.token_urlsafe(32)
    expires_at = _utc_now_naive() + timedelta(hours=expires_hours)

    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "INSERT INTO admin_invitations (token, created_by, expires_at) VALUES (%s, %s, %s)",
            (token, int(created_by_id), expires_at),
        )
        inv_id = cursor.lastrowid

    with db_cursor() as cursor:
        cursor.execute("SELECT * FROM admin_invitations WHERE id = %s", (inv_id,))
        inv = cursor.fetchone()
    return serialize_invitation(inv)


def get_invitation_by_token(token):
    with db_cursor() as cursor:
        cursor.execute("SELECT * FROM admin_invitations WHERE token = %s", (token,))
        inv = cursor.fetchone()
    if inv and inv["expires_at"] and inv["expires_at"].tzinfo is None:
        inv["expires_at"] = inv["expires_at"].replace(tzinfo=timezone.utc)
    if inv and inv["used_at"] and inv["used_at"].tzinfo is None:
        inv["used_at"] = inv["used_at"].replace(tzinfo=timezone.utc)
    return inv


def mark_invitation_used(token, user_id):
    now = _utc_now_naive()
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "UPDATE admin_invitations SET used_at = %s, used_by = %s "
            "WHERE token = %s AND used_at IS NULL AND expires_at > %s",
            (now, int(user_id), token, now),
        )
        return cursor.rowcount == 1


def list_invitations():
    with db_cursor() as cursor:
        cursor.execute("SELECT * FROM admin_invitations ORDER BY id DESC")
        rows = cursor.fetchall()
    return [serialize_invitation(inv) for inv in rows]


def serialize_invitation(inv):
    now = datetime.now(timezone.utc)
    expires_at = inv["expires_at"]
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if inv["used_at"] is not None:
        status = "used"
    elif expires_at <= now:
        status = "expired"
    else:
        status = "pending"

    return {
        "id": inv["id"],
        "token": inv["token"],
        "status": status,
        "expires_at": _as_utc_iso(inv["expires_at"]),
        "used_at": _as_utc_iso(inv["used_at"]),
        "created_at": _as_utc_iso(inv["created_at"]),
    }
