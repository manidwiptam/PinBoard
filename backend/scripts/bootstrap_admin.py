import os
import sys
from dotenv import load_dotenv

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.auth_store import create_user, find_user_by_email


def bootstrap_initial_admin():
    load_dotenv()
    name = (os.getenv("INITIAL_ADMIN_NAME") or "System Administrator").strip()
    email = (os.getenv("INITIAL_ADMIN_EMAIL") or "").strip().lower()
    employee_id = (os.getenv("INITIAL_ADMIN_EMPLOYEE_ID") or "ADMIN-001").strip()
    password = os.getenv("INITIAL_ADMIN_PASSWORD") or ""

    if not email or len(password) < 8:
        raise ValueError(
            "INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD (min 8 chars) must be set in .env."
        )

    existing = find_user_by_email(email)
    if existing:
        print(f"Initial administrator already exists: {email}")
        return existing

    admin = create_user(
        full_name=name,
        email=email,
        password=password,
        role="admin",
        employee_id=employee_id,
    )
    print(f"Initial administrator provisioned: {admin['email']} (id={admin['id']})")
    return admin


if __name__ == "__main__":
    bootstrap_initial_admin()
