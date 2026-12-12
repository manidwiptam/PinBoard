import re
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from services.auth_store import (
    DuplicateUserError,
    create_user,
    find_user_by_email,
    find_user_by_id,
    sanitize_user,
    update_user_password,
    verify_password,
)
from services.rate_limit import rate_limit

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.post("/register")
def register_student():
    data = request.get_json(silent=True) or {}

    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    student_id = (data.get("student_id") or "").strip()
    academic_year = data.get("academic_year")

    if not full_name:
        return jsonify({"error": "Full name is required."}), 400
    if not EMAIL_REGEX.match(email):
        return jsonify({"error": "Valid email address is required."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters."}), 400
    if not student_id:
        return jsonify({"error": "Student ID / Roll Number is required."}), 400

    try:
        academic_year = int(academic_year)
    except (TypeError, ValueError):
        return jsonify({"error": "Academic year must be 1, 2, 3, or 4."}), 400

    if academic_year not in (1, 2, 3, 4):
        return jsonify({"error": "Academic year must be 1, 2, 3, or 4."}), 400

    # Public registration always creates a student account.
    try:
        user = create_user(
            full_name=full_name,
            email=email,
            password=password,
            role="student",
            academic_year=academic_year,
            student_id=student_id,
        )
    except DuplicateUserError as err:
        return jsonify({"error": str(err)}), 409

    if not user:
        return jsonify({"error": "An account with this email already exists."}), 409

    token = create_access_token(identity=str(user["id"]))
    return jsonify({"access_token": token, "user": user}), 201


@auth_bp.post("/login")
@rate_limit(max_requests=10, window_seconds=300)
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = find_user_by_email(email)
    if not user or not verify_password(user, password):
        return jsonify({"error": "Invalid email or password."}), 401

    token = create_access_token(identity=str(user["id"]))
    return jsonify({"access_token": token, "user": sanitize_user(user)}), 200


@auth_bp.post("/admin/login")
@rate_limit(max_requests=10, window_seconds=300)
def admin_login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = find_user_by_email(email)
    if not user or not verify_password(user, password):
        return jsonify({"error": "Invalid email or password."}), 401

    if user["role"] != "admin":
        return jsonify({"error": "Access denied. Administrator account required."}), 403

    token = create_access_token(identity=str(user["id"]))
    return jsonify({"access_token": token, "user": sanitize_user(user)}), 200


@auth_bp.get("/me")
@jwt_required()
def me():
    user_id = get_jwt_identity()
    user = find_user_by_id(user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404
    return jsonify({"user": sanitize_user(user)}), 200


@auth_bp.patch("/password")
@jwt_required()
def change_password():
    user_id = get_jwt_identity()
    user = find_user_by_id(user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}
    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""
    confirm_password = data.get("confirm_password") or ""

    if not current_password or not verify_password(user, current_password):
        return jsonify({"error": "Current password is incorrect."}), 401
    if len(new_password) < 8:
        return jsonify({"error": "New password must be at least 8 characters."}), 400
    if new_password != confirm_password:
        return jsonify({"error": "New passwords do not match."}), 400

    update_user_password(user_id, new_password)
    return jsonify({"message": "Password updated successfully."}), 200
