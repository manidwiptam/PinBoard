import json
import os
from config import Config
from db import db_cursor

_firebase_app = None


def _get_firebase_messaging():
    global _firebase_app
    cred_json = Config.FIREBASE_CREDENTIALS_JSON
    cred_path = Config.FIREBASE_CREDENTIALS_PATH

    if not cred_json and (not cred_path or not os.path.exists(cred_path)):
        return None
    try:
        import firebase_admin
        from firebase_admin import credentials, messaging

        if _firebase_app is None:
            if cred_json:
                cred = credentials.Certificate(json.loads(cred_json))
            else:
                cred = credentials.Certificate(cred_path)
            _firebase_app = firebase_admin.initialize_app(cred)
        return messaging
    except Exception:
        return None


def create_notifications_for_notice(notice_id, title, description, target_years):
    if not target_years:
        return 0

    preview = description.strip()
    if len(preview) > 140:
        preview = preview[:137].rstrip() + "..."

    placeholders = ",".join(["%s"] * len(target_years))
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            f"""
            INSERT IGNORE INTO notifications (user_id, notice_id, title, message)
            SELECT id, %s, %s, %s
            FROM users
            WHERE role = 'student' AND academic_year IN ({placeholders})
            """,
            [int(notice_id), title, preview, *[int(y) for y in target_years]],
        )
        inserted = cursor.rowcount

        cursor.execute(
            f"""
            SELECT fcm_token FROM users
            WHERE role = 'student' AND fcm_token IS NOT NULL AND fcm_token <> ''
              AND academic_year IN ({placeholders})
            """,
            [int(y) for y in target_years],
        )
        tokens = [r["fcm_token"] for r in cursor.fetchall()]

    if tokens:
        messaging = _get_firebase_messaging()
        if messaging:
            try:
                msg = messaging.MulticastMessage(
                    notification=messaging.Notification(title=title, body=preview),
                    data={"notice_id": str(notice_id)},
                    tokens=tokens,
                )
                messaging.send_each_for_multicast(msg)
            except Exception:
                pass

    return inserted


def list_user_notifications(user_id):
    with db_cursor() as cursor:
        cursor.execute(
            """
            SELECT id, notice_id, title, message, is_read, created_at
            FROM notifications
            WHERE user_id = %s
            ORDER BY created_at DESC
            LIMIT 100
            """,
            (int(user_id),),
        )
        rows = cursor.fetchall()

    items = []
    unread_count = 0
    for r in rows:
        is_read = bool(r["is_read"])
        if not is_read:
            unread_count += 1
        items.append(
            {
                "id": r["id"],
                "notice_id": r["notice_id"],
                "title": r["title"],
                "message": r["message"],
                "is_read": is_read,
                "created_at": r["created_at"].isoformat() if r["created_at"] else None,
            }
        )
    return {"notifications": items, "unread_count": unread_count}


def mark_notification_read(user_id, notification_id):
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "UPDATE notifications SET is_read = 1 WHERE id = %s AND user_id = %s",
            (int(notification_id), int(user_id)),
        )
        return cursor.rowcount > 0


def mark_all_notifications_read(user_id):
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "UPDATE notifications SET is_read = 1 WHERE user_id = %s AND is_read = 0",
            (int(user_id),),
        )
        return cursor.rowcount


def save_fcm_token(user_id, fcm_token):
    with db_cursor(commit=True) as cursor:
        cursor.execute(
            "UPDATE users SET fcm_token = %s WHERE id = %s",
            (fcm_token.strip(), int(user_id)),
        )
