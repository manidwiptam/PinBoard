from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from services.notification_service import (
    list_user_notifications,
    mark_all_notifications_read,
    mark_notification_read,
    save_fcm_token,
)

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notifications_bp.get("")
@jwt_required()
def get_notifications():
    user_id = get_jwt_identity()
    data = list_user_notifications(user_id)
    return jsonify(data), 200


@notifications_bp.patch("/<int:notification_id>/read")
@jwt_required()
def read_notification(notification_id):
    user_id = get_jwt_identity()
    if not mark_notification_read(user_id, notification_id):
        return jsonify({"error": "Notification not found."}), 404
    return jsonify({"id": notification_id, "is_read": True}), 200


@notifications_bp.patch("/read-all")
@jwt_required()
def read_all_notifications():
    user_id = get_jwt_identity()
    updated = mark_all_notifications_read(user_id)
    return jsonify({"marked_read": updated}), 200


@notifications_bp.post("/fcm-token")
@jwt_required()
def register_fcm_token():
    data = request.get_json(silent=True) or {}
    token = (data.get("fcm_token") or "").strip()
    if not token:
        return jsonify({"error": "fcm_token is required."}), 400
    save_fcm_token(get_jwt_identity(), token)
    return jsonify({"status": "saved"}), 200
