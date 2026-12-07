from apscheduler.schedulers.background import BackgroundScheduler
from services.notice_service import archive_expired_notices

_scheduler = None


def _run_archive_sweep():
    try:
        archive_expired_notices()
    except Exception:
        # Keep scheduler alive if DB is temporarily unavailable
        pass


def start_archiver_scheduler():
    global _scheduler
    if _scheduler is not None and _scheduler.running:
        return _scheduler

    _scheduler = BackgroundScheduler(daemon=True)
    _scheduler.add_job(_run_archive_sweep, "interval", seconds=60, id="archive_expired_notices")
    _scheduler.start()
    return _scheduler
