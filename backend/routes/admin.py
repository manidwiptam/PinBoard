import re
from datetime import datetime, timezone
from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import create_access_token, get_jwt_identity
from services.auth_store import (
    DuplicateUserError,
    create_invitation,
    create_user,
    get_invitation_by_token,
    list_admins,
    list_invitations,
    mark_invitation_used,
)
from services.decorators import admin_required
from services.rate_limit import rate_limit

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _validate_invitation(inv):
    if not inv:
        return "Invitation link is invalid.", 404
    if inv["used_at"] is not None:
        return "This invitation has already been used.", 410
    if inv["expires_at"] <= datetime.now(timezone.utc):
        return "This invitation has expired.", 410
    return None, 200


@admin_bp.get("/users")
@admin_required
def get_admins():
    return jsonify({"admins": list_admins()}), 200


def _public_base_url():
    configured = (current_app.config.get("FRONTEND_URL") or "").split(",")[0].strip().rstrip("/")
    if not configured or ("localhost" in configured and request.host and "localhost" not in request.host):
        return request.host_url.rstrip("/")
    return configured


@admin_bp.get("/invitations")
@admin_required
def get_invitations():
    base_url = _public_base_url()
    items = []
    for inv in list_invitations():
        items.append({**inv, "invite_url": f"{base_url}/#/admin/invite/{inv['token']}"})
    return jsonify({"invitations": items}), 200


@admin_bp.post("/invitations")
@admin_required
def generate_invitation():
    admin_id = get_jwt_identity()
    inv = create_invitation(created_by_id=admin_id)
    base_url = _public_base_url()
    return (
        jsonify(
            {
                "invitation": {
                    **inv,
                    "invite_url": f"{base_url}/#/admin/invite/{inv['token']}",
                }
            }
        ),
        201,
    )


@admin_bp.get("/invitations/<token>")
def verify_invitation(token):
    inv = get_invitation_by_token(token)
    error, status = _validate_invitation(inv)
    if error:
        return jsonify({"valid": False, "error": error}), status
    return jsonify({"valid": True, "expires_at": inv["expires_at"].isoformat()}), 200


@admin_bp.post("/invitations/<token>/accept")
@rate_limit(max_requests=10, window_seconds=300)
def accept_invitation(token):
    inv = get_invitation_by_token(token)
    error, status = _validate_invitation(inv)
    if error:
        return jsonify({"error": error}), status

    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    employee_id = (data.get("employee_id") or "").strip()
    password = data.get("password") or ""
    confirm_password = data.get("confirm_password") or ""

    if not full_name:
        return jsonify({"error": "Full name is required."}), 400
    if not EMAIL_REGEX.match(email):
        return jsonify({"error": "Valid email address is required."}), 400
    if not employee_id:
        return jsonify({"error": "Teacher ID / Employee ID is required."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters."}), 400
    if password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    try:
        user = create_user(
            full_name=full_name,
            email=email,
            password=password,
            role="admin",
            employee_id=employee_id,
        )
    except DuplicateUserError as err:
        return jsonify({"error": str(err)}), 409

    if not user:
        return jsonify({"error": "An account with this email already exists."}), 409

    if not mark_invitation_used(token, user["id"]):
        return jsonify({"error": "This invitation is no longer valid."}), 410
    access_token = create_access_token(identity=str(user["id"]))
    return jsonify({"access_token": access_token, "user": user}), 201
