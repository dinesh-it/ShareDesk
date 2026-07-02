from datetime import datetime, timezone

from flask import Blueprint, jsonify, request

from ..models import Setting


def _check_extension_auth() -> bool:
    """Allow if password protection is off, or if the correct password is supplied via X-ShareDesk-Password header."""
    if not Setting.get_bool("password_enabled", False):
        return True
    provided = request.headers.get("X-ShareDesk-Password", "")
    return bool(provided) and provided == Setting.get("password", "")

shared_clipboard_bp = Blueprint(
    "shared_clipboard_api", __name__, url_prefix="/api/shared-clipboard"
)

# Single in-memory slot: the latest item any device pushed.
_entry: dict | None = None


def _feature_enabled():
    return Setting.get_bool("enable_shared_clipboard", False)


@shared_clipboard_bp.route("", methods=["GET"])
def get_shared():
    if not _check_extension_auth():
        return jsonify({"error": "authentication required"}), 401
    if not _feature_enabled():
        return jsonify(None)  # feature off — return empty, not an error
    if _entry is None:
        return jsonify(None)
    return jsonify(_entry)


@shared_clipboard_bp.route("", methods=["POST"])
def set_shared():
    if not _check_extension_auth():
        return jsonify({"error": "authentication required"}), 401
    if not _feature_enabled():
        return jsonify(None)  # silently ignore pushes when feature is off

    global _entry
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    if not text:
        return jsonify({"error": "text is required"}), 400

    device_name = (
        data.get("device_name")
        or request.headers.get("X-Device-Name")
        or "Unknown"
    )
    _entry = {
        "text": text,
        "device_name": device_name,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    return jsonify(_entry), 200
