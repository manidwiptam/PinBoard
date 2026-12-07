import os
import uuid
from datetime import datetime, timedelta, timezone
from werkzeug.utils import secure_filename
from config import Config
from db import db_cursor

ALLOWED_EXTENSIONS = {"pdf", "png", "jpg", "jpeg", "gif", "doc", "docx", "txt"}
ALLOWED_COLORS = {"yellow", "pink", "blue", "cream"}
ALLOWED_PRIORITIES = {"normal", "high", "urgent"}


def is_allowed_file(filename):
    if "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in ALLOWED_EXTENSIONS


def save_uploaded_file(file_storage):
    if not file_storage or not file_storage.filename:
        return None
    if not is_allowed_file(file_storage.filename):
        raise ValueError("Unsupported file type. Allowed: PDF, PNG, JPG, GIF, DOC, DOCX, TXT.")

    original_name = secure_filename(file_storage.filename) or "attachment"
    ext = original_name.rsplit(".", 1)[1].lower() if "." in original_name else ""
    stored_name = f"{uuid.uuid4().hex}.{ext}" if ext else uuid.uuid4().hex
    dest_path = os.path.join(Config.UPLOAD_FOLDER, stored_name)
    file_storage.save(dest_path)
    file_size = os.path.getsize(dest_path)

    return {
        "original_filename": original_name,
        "stored_filename": stored_name,
        "mime_type": file_storage.mimetype or "application/octet-stream",
        "file_size": file_size,
    }


def delete_stored_file(stored_filename):
    if not stored_filename:
        return
    path = os.path.join(Config.UPLOAD_FOLDER, stored_filename)
    if os.path.exists(path):
        os.remove(path)


def _format_years_label(years):
    if not years:
        return "All Years"
    sorted_years = sorted(set(int(y) for y in years))
    if sorted_years == [1, 2, 3, 4]:
        return "All Years"
    labels = {1: "1st", 2: "2nd", 3: "3rd", 4: "4th"}
    return ", ".join(f"{labels.get(y, y)} Year" for y in sorted_years)


def _hydrate_notices(cursor, rows):
    if not rows:
        return []
    notice_ids = [r["id"] for r in rows]
    placeholders = ",".join(["%s"] * len(notice_ids))

    cursor.execute(
        f"SELECT notice_id, academic_year FROM notice_years WHERE notice_id IN ({placeholders})",
        notice_ids,
    )
    years_map = {}
    for row in cursor.fetchall():
        years_map.setdefault(row["notice_id"], []).append(int(row["academic_year"]))

    cursor.execute(
        f"SELECT id, notice_id, original_filename, stored_filename, mime_type, file_size "
        f"FROM notice_attachments WHERE notice_id IN ({placeholders})",
        notice_ids,
    )
    att_map = {}
    for row in cursor.fetchall():
        att_map.setdefault(row["notice_id"], []).append(row)

    result = []
    for r in rows:
        years = sorted(years_map.get(r["id"], []))
        attachments = att_map.get(r["id"], [])
        created_at = r["created_at"]
        expires_at = r["expires_at"]
        result.append(
            {
                "id": r["id"],
                "title": r["title"],
                "description": r["description"],
                "category": r["category"],
                "color": r["color"],
                "priority": r["priority"],
                "is_pinned": bool(r["is_pinned"]),
                "pos_x": r["pos_x"],
                "pos_y": r["pos_y"],
                "is_archived": bool(r["is_archived"]),
                "created_by": r["created_by"],
                "author_name": r.get("author_name"),
                "target_years": years,
                "target_years_label": _format_years_label(years),
                "attachments": attachments,
                "has_attachment": len(attachments) > 0,
                "created_at": created_at.isoformat() if created_at else None,
                "expires_at": expires_at.isoformat() if expires_at else None,
                "created_date": created_at.strftime("%b %d") if created_at else "",
                "expires_date": expires_at.strftime("%b %d") if expires_at else "",
            }
        )
    return result


def list_notices(*, user, archived=False, pinned_only=False, year_filter=None):
    conditions = ["n.is_archived = %s"]
    params = [1 if archived else 0]

    if not archived:
        conditions.append("n.expires_at > %s")
        params.append(datetime.now(timezone.utc).replace(tzinfo=None))

    if pinned_only:
        conditions.append("n.is_pinned = 1")

    if user["role"] != "admin":
        conditions.append(
            "EXISTS (SELECT 1 FROM notice_years ny WHERE ny.notice_id = n.id AND ny.academic_year = %s)"
        )
        params.append(int(user["academic_year"]))
    elif year_filter in (1, 2, 3, 4):
        conditions.append(
            "EXISTS (SELECT 1 FROM notice_years ny WHERE ny.notice_id = n.id AND ny.academic_year = %s)"
        )
        params.append(int(year_filter))

    where_sql = " AND ".join(conditions)
    with db_cursor() as cursor:
        cursor.execute(
            f"""
            SELECT n.*, u.full_name AS author_name
            FROM notices n
            JOIN users u ON u.id = n.created_by
            WHERE {where_sql}
            ORDER BY n.is_pinned DESC, n.created_at DESC
            """,
            params,
        )
        rows = cursor.fetchall()
        return _hydrate_notices(cursor, rows)


def get_notice_by_id(notice_id, user):
    with db_cursor() as cursor:
        cursor.execute(
            """
            SELECT n.*, u.full_name AS author_name
            FROM notices n
            JOIN users u ON u.id = n.created_by
            WHERE n.id = %s
            """,
            (int(notice_id),),
        )
        row = cursor.fetchone()
        if not row:
            return None
        hydrated = _hydrate_notices(cursor, [row])[0]

    if user["role"] != "admin" and int(user["academic_year"]) not in hydrated["target_years"]:
        return "FORBIDDEN"
    return hydrated


def create_notice(*, title, description, category, color, priority, duration_days, target_years, created_by, pos_x=40, pos_y=40, file_meta=None):
    expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=int(duration_days))

    with db_cursor(commit=True) as cursor:
        cursor.execute(
            """
            INSERT INTO notices (title, description, category, color, priority, pos_x, pos_y, expires_at, created_by)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (title, description, category, color, priority, int(pos_x), int(pos_y), expires_at, int(created_by)),
        )
        notice_id = cursor.lastrowid

        for yr in sorted(set(int(y) for y in target_years)):
            cursor.execute(
                "INSERT INTO notice_years (notice_id, academic_year) VALUES (%s, %s)",
                (notice_id, yr),
            )

        if file_meta:
            cursor.execute(
                """
                INSERT INTO notice_attachments (notice_id, original_filename, stored_filename, mime_type, file_size)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    notice_id,
                    file_meta["original_filename"],
                    file_meta["stored_filename"],
                    file_meta["mime_type"],
                    file_meta["file_size"],
                ),
            )

    return notice_id


def update_notice(notice_id, *, title, description, category, color, priority, duration_days=None, target_years=None, file_meta=None):
    with db_cursor(commit=True) as cursor:
        if duration_days is not None:
            expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=int(duration_days))
            cursor.execute(
                """
                UPDATE notices
                SET title=%s, description=%s, category=%s, color=%s, priority=%s, expires_at=%s
                WHERE id=%s
                """,
                (title, description, category, color, priority, expires_at, int(notice_id)),
            )
        else:
            cursor.execute(
                """
                UPDATE notices
                SET title=%s, description=%s, category=%s, color=%s, priority=%s
                WHERE id=%s
                """,
                (title, description, category, color, priority, int(notice_id)),
            )

        if target_years is not None:
            cursor.execute("DELETE FROM notice_years WHERE notice_id=%s", (int(notice_id),))
            for yr in sorted(set(int(y) for y in target_years)):
                cursor.execute(
                    "INSERT INTO notice_years (notice_id, academic_year) VALUES (%s, %s)",
                    (int(notice_id), yr),
                )

        if file_meta:
            cursor.execute(
                """
                INSERT INTO notice_attachments (notice_id, original_filename, stored_filename, mime_type, file_size)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    int(notice_id),
                    file_meta["original_filename"],
                    file_meta["stored_filename"],
                    file_meta["mime_type"],
                    file_meta["file_size"],
                ),
            )


def delete_notice(notice_id):
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "SELECT stored_filename FROM notice_attachments WHERE notice_id = %s",
            (int(notice_id),),
        )
        files = [r["stored_filename"] for r in cursor.fetchall()]
        cursor.execute("DELETE FROM notices WHERE id = %s", (int(notice_id),))
        deleted = cursor.rowcount > 0

    if deleted:
        for f in files:
            delete_stored_file(f)
    return deleted


def get_attachment(notice_id, attachment_id):
    with db_cursor() as cursor:
        cursor.execute(
            "SELECT * FROM notice_attachments WHERE id = %s AND notice_id = %s",
            (int(attachment_id), int(notice_id)),
        )
        return cursor.fetchone()


def update_notice_position(notice_id, pos_x, pos_y):
    clamped_x = max(16, int(pos_x))
    clamped_y = max(16, int(pos_y))
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "UPDATE notices SET pos_x = %s, pos_y = %s WHERE id = %s",
            (clamped_x, clamped_y, int(notice_id)),
        )
        return cursor.rowcount > 0


def set_notice_pin(notice_id, is_pinned):
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "UPDATE notices SET is_pinned = %s WHERE id = %s",
            (1 if is_pinned else 0, int(notice_id)),
        )
        return cursor.rowcount > 0


def archive_expired_notices():
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "UPDATE notices SET is_archived = 1, archived_at = %s "
            "WHERE is_archived = 0 AND expires_at <= %s",
            (now, now),
        )
        return cursor.rowcount


def set_notice_archive(notice_id, is_archived, duration_days=7):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    with db_cursor(commit=True) as cursor:
        if is_archived:
            cursor.execute(
                "UPDATE notices SET is_archived = 1, archived_at = %s WHERE id = %s",
                (now, int(notice_id)),
            )
        else:
            new_expiry = now + timedelta(days=int(duration_days))
            cursor.execute(
                "UPDATE notices SET is_archived = 0, archived_at = NULL, expires_at = %s WHERE id = %s",
                (new_expiry, int(notice_id)),
            )
        return cursor.rowcount > 0
