import json
from flask import Blueprint, current_app, jsonify, request, send_from_directory
from flask_jwt_extended import get_jwt_identity, jwt_required
from services.auth_store import find_user_by_id
from services.decorators import admin_required
from services.notification_service import create_notifications_for_notice
from services.notice_service import (
    ALLOWED_COLORS,
    ALLOWED_PRIORITIES,
    create_notice,
    delete_notice,
    get_attachment,
    get_notice_by_id,
    list_notices,
    save_uploaded_file,
    set_notice_archive,
    set_notice_pin,
    update_notice,
    update_notice_position,
)

notices_bp = Blueprint("notices", __name__, url_prefix="/api/notices")


def _parse_years(raw_value):
    if raw_value is None:
        return []
    if isinstance(raw_value, list):
        items = raw_value
    elif isinstance(raw_value, str):
        raw_value = raw_value.strip()
        if raw_value.startswith("["):
            items = json.loads(raw_value)
        else:
            items = [x.strip() for x in raw_value.split(",") if x.strip()]
    else:
        items = [raw_value]

    years = []
    for item in items:
        yr = int(item)
        if yr not in (1, 2, 3, 4):
            raise ValueError("Academic years must be 1, 2, 3, or 4.")
        years.append(yr)
    return sorted(set(years))


def _extract_notice_payload():
    if request.content_type and "multipart/form-data" in request.content_type:
        data = request.form
        raw_years = request.form.getlist("target_years")
        if len(raw_years) == 1:
            raw_years = raw_years[0]
        file_obj = request.files.get("attachment")
    else:
        data = request.get_json(silent=True) or {}
        raw_years = data.get("target_years")
        file_obj = None

    title = (data.get("title") or "").strip()
    description = (data.get("description") or "").strip()
    category = (data.get("category") or "General").strip() or "General"
    color = (data.get("color") or "yellow").strip().lower()
    priority = (data.get("priority") or "normal").strip().lower()
    duration_raw = data.get("duration_days")

    if not title:
        raise ValueError("Notice title is required.")
    if not description:
        raise ValueError("Notice description is required.")
    if color not in ALLOWED_COLORS:
        raise ValueError("Invalid notice color.")
    if priority not in ALLOWED_PRIORITIES:
        raise ValueError("Invalid notice priority.")

    years = _parse_years(raw_years)
    if not years:
        raise ValueError("Select at least one target academic year.")

    duration_days = None
    if duration_raw is not None and str(duration_raw).strip() != "":
        duration_days = int(duration_raw)
        if duration_days < 1 or duration_days > 365:
            raise ValueError("Expiration duration must be between 1 and 365 days.")

    return {
        "title": title,
        "description": description,
        "category": category,
        "color": color,
        "priority": priority,
        "duration_days": duration_days,
        "target_years": years,
        "file_obj": file_obj,
        "pos_x": int(data.get("pos_x", 48)),
        "pos_y": int(data.get("pos_y", 44)),
    }


@notices_bp.get("")
@jwt_required()
def get_notices():
    user = find_user_by_id(get_jwt_identity())
    if not user:
        return jsonify({"error": "User not found."}), 404

    archived = request.args.get("archived", "false").lower() == "true"
    pinned_only = request.args.get("pinned", "false").lower() == "true"
    year_param = request.args.get("year")
    year_filter = int(year_param) if year_param and year_param.isdigit() else None
    notices = list_notices(
        user=user,
        archived=archived,
        pinned_only=pinned_only,
        year_filter=year_filter,
    )
    return jsonify({"notices": notices}), 200


@notices_bp.get("/<int:notice_id>")
@jwt_required()
def get_single_notice(notice_id):
    user = find_user_by_id(get_jwt_identity())
    if not user:
        return jsonify({"error": "User not found."}), 404

    notice = get_notice_by_id(notice_id, user)
    if notice == "FORBIDDEN":
        return jsonify({"error": "You do not have permission to view this notice."}), 403
    if not notice:
        return jsonify({"error": "Notice not found."}), 404
    return jsonify({"notice": notice}), 200


@notices_bp.post("")
@admin_required
def create_new_notice():
    try:
        payload = _extract_notice_payload()
        if payload["duration_days"] is None:
            return jsonify({"error": "Expiration duration is required."}), 400
        file_meta = save_uploaded_file(payload["file_obj"])
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    admin_id = get_jwt_identity()
    notice_id = create_notice(
        title=payload["title"],
        description=payload["description"],
        category=payload["category"],
        color=payload["color"],
        priority=payload["priority"],
        duration_days=payload["duration_days"],
        target_years=payload["target_years"],
        created_by=admin_id,
        pos_x=payload["pos_x"],
        pos_y=payload["pos_y"],
        file_meta=file_meta,
    )
    create_notifications_for_notice(
        notice_id=notice_id,
        title=payload["title"],
        description=payload["description"],
        target_years=payload["target_years"],
    )
    user = find_user_by_id(admin_id)
    notice = get_notice_by_id(notice_id, user)
    return jsonify({"notice": notice}), 201


@notices_bp.put("/<int:notice_id>")
@admin_required
def edit_existing_notice(notice_id):
    user = find_user_by_id(get_jwt_identity())
    existing = get_notice_by_id(notice_id, user)
    if not existing:
        return jsonify({"error": "Notice not found."}), 404

    try:
        payload = _extract_notice_payload()
        file_meta = save_uploaded_file(payload["file_obj"])
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    update_notice(
        notice_id,
        title=payload["title"],
        description=payload["description"],
        category=payload["category"],
        color=payload["color"],
        priority=payload["priority"],
        duration_days=payload["duration_days"],
        target_years=payload["target_years"],
        file_meta=file_meta,
    )
    updated = get_notice_by_id(notice_id, user)
    return jsonify({"notice": updated}), 200


@notices_bp.delete("/<int:notice_id>")
@admin_required
def remove_notice(notice_id):
    if not delete_notice(notice_id):
        return jsonify({"error": "Notice not found."}), 404
    return jsonify({"message": "Notice deleted."}), 200


@notices_bp.get("/<int:notice_id>/attachments/<int:attachment_id>")
@jwt_required()
def download_attachment(notice_id, attachment_id):
    user = find_user_by_id(get_jwt_identity())
    if not user:
        return jsonify({"error": "User not found."}), 404

    notice = get_notice_by_id(notice_id, user)
    if notice == "FORBIDDEN":
        return jsonify({"error": "You do not have permission to access this attachment."}), 403
    if not notice:
        return jsonify({"error": "Notice not found."}), 404

    attachment = get_attachment(notice_id, attachment_id)
    if not attachment:
        return jsonify({"error": "Attachment not found."}), 404

    return send_from_directory(
        current_app.config["UPLOAD_FOLDER"],
        attachment["stored_filename"],
        as_attachment=True,
        download_name=attachment["original_filename"],
    )


@notices_bp.patch("/<int:notice_id>/position")
@admin_required
def move_notice(notice_id):
    data = request.get_json(silent=True) or {}
    try:
        pos_x = int(data.get("pos_x"))
        pos_y = int(data.get("pos_y"))
    except (TypeError, ValueError):
        return jsonify({"error": "Valid pos_x and pos_y integers are required."}), 400

    if not update_notice_position(notice_id, pos_x, pos_y):
        return jsonify({"error": "Notice not found."}), 404
    return jsonify({"id": notice_id, "pos_x": max(16, pos_x), "pos_y": max(16, pos_y)}), 200


@notices_bp.patch("/<int:notice_id>/pin")
@admin_required
def pin_notice(notice_id):
    data = request.get_json(silent=True) or {}
    if "is_pinned" not in data:
        return jsonify({"error": "is_pinned boolean is required."}), 400
    is_pinned = bool(data.get("is_pinned"))

    if not set_notice_pin(notice_id, is_pinned):
        return jsonify({"error": "Notice not found."}), 404
    return jsonify({"id": notice_id, "is_pinned": is_pinned}), 200


@notices_bp.patch("/<int:notice_id>/archive")
@admin_required
def archive_or_restore_notice(notice_id):
    data = request.get_json(silent=True) or {}
    if "is_archived" not in data:
        return jsonify({"error": "is_archived boolean is required."}), 400
    is_archived = bool(data.get("is_archived"))
    duration_days = int(data.get("duration_days", 7))
    if not is_archived and (duration_days < 1 or duration_days > 365):
        return jsonify({"error": "Duration must be between 1 and 365 days."}), 400

    if not set_notice_archive(notice_id, is_archived, duration_days=duration_days):
        return jsonify({"error": "Notice not found."}), 404
    return jsonify({"id": notice_id, "is_archived": is_archived}), 200
