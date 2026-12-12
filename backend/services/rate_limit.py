import time
from collections import defaultdict
from functools import wraps
from flask import current_app, jsonify, request

_attempts = defaultdict(list)


def rate_limit(max_requests=10, window_seconds=300):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            if current_app.config.get("TESTING"):
                return fn(*args, **kwargs)

            ip = request.headers.get("X-Forwarded-For", request.remote_addr or "unknown").split(",")[0].strip()
            key = f"{request.endpoint}:{ip}"
            now = time.monotonic()
            cutoff = now - window_seconds

            recent = [t for t in _attempts[key] if t > cutoff]
            if len(recent) >= max_requests:
                _attempts[key] = recent
                return jsonify({"error": "Too many attempts. Please try again later."}), 429

            recent.append(now)
            _attempts[key] = recent
            return fn(*args, **kwargs)

        return wrapper

    return decorator
