import os
import pymysql
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config
from db import db_cursor
from routes.auth import auth_bp
from routes.admin import admin_bp
from routes.notices import notices_bp
from routes.notifications import notifications_bp
from services.scheduler import start_archiver_scheduler

jwt = JWTManager()


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    allowed_origins = [o.strip().rstrip("/") for o in app.config["FRONTEND_URL"].split(",") if o.strip()]
    CORS(app, resources={r"/api/*": {"origins": allowed_origins}}, supports_credentials=True)
    jwt.init_app(app)

    @app.after_request
    def add_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(notices_bp)
    app.register_blueprint(notifications_bp)

    @app.errorhandler(413)
    def file_too_large(_err):
        return jsonify({"error": "Uploaded file exceeds maximum size limit."}), 413

    @app.errorhandler(pymysql.err.OperationalError)
    def db_unavailable(_err):
        return jsonify({"error": "Cannot connect to MySQL. Ensure local MySQL Server is running and backend/.env is configured."}), 503

    if not app.config.get("TESTING") and not os.getenv("VERCEL"):
        if not app.debug or os.environ.get("WERKZEUG_RUN_MAIN") == "true":
            start_archiver_scheduler()

    @app.get("/api/health")
    def health_check():
        db_status = "connected"
        try:
            with db_cursor() as cursor:
                cursor.execute("SELECT 1")
        except Exception:
            db_status = "unavailable"
        return jsonify({"status": "ok", "service": "PinBoard API", "db": db_status}), 200

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=os.getenv("FLASK_ENV") == "development")
