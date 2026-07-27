from flask import Blueprint, render_template, send_from_directory, current_app, redirect, request, url_for

from ..models import Setting
from .files import _save_uploaded_files

pages_bp = Blueprint("pages", __name__)


def _common_context():
    return {
        "app_title": Setting.get("app_title", "ShareDesk"),
        "enable_qr_code": Setting.get_bool("enable_qr_code", True),
        "enable_device_presence": Setting.get_bool("enable_device_presence", False),
        "enable_auto_clipboard": Setting.get_bool("enable_auto_clipboard", False),
        "theme": Setting.get("theme", "auto"),
        "password_enabled": Setting.get_bool("password_enabled", False),
    }


@pages_bp.route("/")
def clipboard_page():
    return render_template("clipboard.html", active="clipboard", **_common_context())


@pages_bp.route("/files")
def files_page():
    return render_template("files.html", active="files", **_common_context())


@pages_bp.route("/settings")
def settings_page():
    return render_template(
        "settings.html", active="settings", settings=Setting.get_all(), **_common_context()
    )


@pages_bp.route("/about")
def about_page():
    return render_template("about.html", active="about", **_common_context())


@pages_bp.route("/share-target", methods=["POST"])
def share_target():
    uploaded = request.files.getlist("files")
    if uploaded:
        _save_uploaded_files(uploaded, "Shared")
    return redirect(url_for("pages.files_page"))


@pages_bp.route("/sw.js")
def service_worker():
    response = send_from_directory(
        f"{current_app.static_folder}", "sw.js", mimetype="application/javascript"
    )
    # Root scope ("/") requires the SW response to disallow caching so
    # updates are picked up promptly, and needs the header below since it's
    # served outside /static/.
    response.headers["Service-Worker-Allowed"] = "/"
    response.headers["Cache-Control"] = "no-cache"
    return response
