import io
import os
import sys
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from flask_jwt_extended import create_access_token
from app import create_app
from services.auth_store import DuplicateUserError


class SecurityRBACTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()

        self.student_y1 = {
            "id": 10,
            "full_name": "Student One",
            "email": "s1@college.edu",
            "role": "student",
            "academic_year": 1,
            "student_id": "S-101",
            "employee_id": None,
            "password_hash": "hash",
        }
        self.admin_user = {
            "id": 1,
            "full_name": "Admin User",
            "email": "admin@college.edu",
            "role": "admin",
            "academic_year": None,
            "student_id": None,
            "employee_id": "EMP-001",
            "password_hash": "hash",
        }

        with self.app.app_context():
            self.student_token = create_access_token(identity="10")
            self.admin_token = create_access_token(identity="1")

    def test_unauthenticated_requests_rejected(self):
        self.assertEqual(self.client.get("/api/notices").status_code, 401)
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)
        self.assertEqual(self.client.get("/api/notifications").status_code, 401)
        self.assertEqual(self.client.post("/api/admin/invitations").status_code, 401)

    @patch("routes.auth.create_user")
    def test_public_registration_forces_student_role(self, mock_create):
        mock_create.return_value = {**self.student_y1, "password_hash": None}
        res = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Attacker",
                "email": "attacker@college.edu",
                "password": "password123",
                "academic_year": 2,
                "student_id": "S-999",
                "role": "admin",
            },
        )
        self.assertEqual(res.status_code, 201)
        mock_create.assert_called_once()
        self.assertEqual(mock_create.call_args.kwargs["role"], "student")

    @patch("routes.auth.verify_password", return_value=True)
    @patch("routes.auth.find_user_by_email")
    def test_student_rejected_on_admin_login(self, mock_find, _mock_pw):
        mock_find.return_value = self.student_y1
        res = self.client.post(
            "/api/auth/admin/login",
            json={"email": "s1@college.edu", "password": "password123"},
        )
        self.assertEqual(res.status_code, 403)

    @patch("services.decorators.find_user_by_id")
    def test_student_forbidden_on_admin_endpoints(self, mock_find_user):
        mock_find_user.return_value = self.student_y1
        headers = {"Authorization": f"Bearer {self.student_token}"}

        self.assertEqual(self.client.post("/api/notices", headers=headers, json={}).status_code, 403)
        self.assertEqual(self.client.put("/api/notices/1", headers=headers, json={}).status_code, 403)
        self.assertEqual(self.client.delete("/api/notices/1", headers=headers).status_code, 403)
        self.assertEqual(self.client.patch("/api/notices/1/position", headers=headers, json={"pos_x": 50, "pos_y": 50}).status_code, 403)
        self.assertEqual(self.client.patch("/api/notices/1/pin", headers=headers, json={"is_pinned": True}).status_code, 403)
        self.assertEqual(self.client.patch("/api/notices/1/archive", headers=headers, json={"is_archived": True}).status_code, 403)
        self.assertEqual(self.client.post("/api/admin/invitations", headers=headers).status_code, 403)
        self.assertEqual(self.client.get("/api/admin/invitations", headers=headers).status_code, 403)

    @patch("routes.notices.get_notice_by_id", return_value="FORBIDDEN")
    @patch("routes.notices.find_user_by_id")
    def test_student_cannot_access_other_year_notice_or_attachment(self, mock_find, _mock_notice):
        mock_find.return_value = self.student_y1
        headers = {"Authorization": f"Bearer {self.student_token}"}

        self.assertEqual(self.client.get("/api/notices/99", headers=headers).status_code, 403)
        self.assertEqual(self.client.get("/api/notices/99/attachments/1", headers=headers).status_code, 403)

    @patch("services.decorators.find_user_by_id")
    def test_invalid_file_extension_rejected(self, mock_find):
        mock_find.return_value = self.admin_user
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        res = self.client.post(
            "/api/notices",
            headers=headers,
            data={
                "title": "Test",
                "description": "Test desc",
                "category": "General",
                "color": "yellow",
                "priority": "normal",
                "duration_days": "7",
                "target_years": "1",
                "attachment": (io.BytesIO(b"bad"), "payload.exe"),
            },
            content_type="multipart/form-data",
        )
        self.assertEqual(res.status_code, 400)

    @patch("routes.admin.get_invitation_by_token")
    def test_used_and_expired_invitations_rejected(self, mock_get_inv):
        now = datetime.now(timezone.utc)
        mock_get_inv.return_value = {
            "id": 1,
            "token": "used-tok",
            "expires_at": now + timedelta(hours=10),
            "used_at": now - timedelta(minutes=5),
        }
        self.assertEqual(self.client.get("/api/admin/invitations/used-tok").status_code, 410)

        mock_get_inv.return_value = {
            "id": 2,
            "token": "exp-tok",
            "expires_at": now - timedelta(minutes=1),
            "used_at": None,
        }
        self.assertEqual(self.client.get("/api/admin/invitations/exp-tok").status_code, 410)

    @patch("routes.auth.update_user_password", return_value=True)
    @patch("routes.auth.verify_password")
    @patch("routes.auth.find_user_by_id")
    def test_change_password_validation_and_success(self, mock_find, mock_verify, mock_update):
        mock_find.return_value = self.student_y1
        headers = {"Authorization": f"Bearer {self.student_token}"}

        self.assertEqual(self.client.patch("/api/auth/password", json={}).status_code, 401)

        mock_verify.return_value = False
        res_bad = self.client.patch(
            "/api/auth/password",
            headers=headers,
            json={"current_password": "wrong", "new_password": "newpassword1", "confirm_password": "newpassword1"},
        )
        self.assertEqual(res_bad.status_code, 401)

        mock_verify.return_value = True
        res_ok = self.client.patch(
            "/api/auth/password",
            headers=headers,
            json={"current_password": "oldpassword", "new_password": "newpassword1", "confirm_password": "newpassword1"},
        )
        self.assertEqual(res_ok.status_code, 200)
        mock_update.assert_called_once_with("10", "newpassword1")

    def test_security_headers_present(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(res.headers.get("X-Frame-Options"), "DENY")
        self.assertEqual(res.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin")

    @patch("routes.auth.create_user")
    def test_duplicate_roll_number_returns_specific_error(self, mock_create):
        mock_create.side_effect = DuplicateUserError("This Student ID / Roll Number is already registered.")
        res = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Another Student",
                "email": "new@college.edu",
                "password": "password123",
                "academic_year": 1,
                "student_id": "S-101",
            },
        )
        self.assertEqual(res.status_code, 409)
        self.assertEqual(res.get_json()["error"], "This Student ID / Roll Number is already registered.")


if __name__ == "__main__":
    unittest.main()
