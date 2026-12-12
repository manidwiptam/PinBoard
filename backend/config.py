import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()


class Config:
    FLASK_ENV = os.getenv("FLASK_ENV", "development")
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret-key")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=int(os.getenv("JWT_EXPIRES_HOURS", "12")))

    if FLASK_ENV == "production" and (
        SECRET_KEY == "dev-secret-key"
        or JWT_SECRET_KEY == "dev-jwt-secret-key"
        or len(JWT_SECRET_KEY) < 32
    ):
        raise RuntimeError(
            "Production requires strong SECRET_KEY and JWT_SECRET_KEY (min 32 chars) in environment."
        )

    MYSQL_HOST = os.getenv("MYSQL_HOST", "127.0.0.1")
    MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
    MYSQL_USER = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
    MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "pinboard_db")
    MYSQL_SSL_CA = os.getenv("MYSQL_SSL_CA", "")

    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    _upload_dir = os.getenv("UPLOAD_FOLDER", "uploads")
    if os.getenv("VERCEL") and not os.path.isabs(_upload_dir):
        UPLOAD_FOLDER = os.path.join("/tmp", _upload_dir)
    else:
        UPLOAD_FOLDER = os.path.join(BASE_DIR, _upload_dir)
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH_MB", "10")) * 1024 * 1024

    FIREBASE_CREDENTIALS_PATH = os.getenv("FIREBASE_CREDENTIALS_PATH", "")
    FIREBASE_CREDENTIALS_JSON = os.getenv("FIREBASE_CREDENTIALS_JSON", "")
