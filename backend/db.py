import os
import ssl
from contextlib import contextmanager
import pymysql
from pymysql.cursors import DictCursor
from config import Config


def get_connection(include_db=True):
    kwargs = {
        "host": Config.MYSQL_HOST,
        "port": Config.MYSQL_PORT,
        "user": Config.MYSQL_USER,
        "password": Config.MYSQL_PASSWORD,
        "charset": "utf8mb4",
        "cursorclass": DictCursor,
        "autocommit": False,
    }
    if include_db:
        kwargs["database"] = Config.MYSQL_DATABASE
    if Config.MYSQL_SSL_CA:
        kwargs["ssl"] = {"ca": Config.MYSQL_SSL_CA}
    elif (
        Config.MYSQL_PORT == 4000
        or "tidbcloud.com" in Config.MYSQL_HOST
        or os.getenv("MYSQL_SSL", "").lower() == "true"
    ):
        try:
            import certifi

            kwargs["ssl"] = {"ca": certifi.where()}
        except ImportError:
            kwargs["ssl"] = ssl.create_default_context()
    return pymysql.connect(**kwargs)


@contextmanager
def db_cursor(commit=False):
    conn = get_connection(include_db=True)
    try:
        with conn.cursor() as cursor:
            yield cursor
        if commit:
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    schema_path = os.path.join(Config.BASE_DIR, "schema.sql")
    with open(schema_path, "r", encoding="utf-8") as f:
        statements = [s.strip() for s in f.read().split(";") if s.strip()]

    conn = get_connection(include_db=False)
    try:
        with conn.cursor() as cursor:
            cursor.execute(
                f"CREATE DATABASE IF NOT EXISTS `{Config.MYSQL_DATABASE}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
            cursor.execute(f"USE `{Config.MYSQL_DATABASE}`")
            for stmt in statements:
                cursor.execute(stmt)
        conn.commit()
    finally:
        conn.close()
