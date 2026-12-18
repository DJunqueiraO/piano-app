import os
import subprocess
import sys
from pathlib import Path

import webview


if __name__ == "__main__":
    frozen = getattr(sys, "frozen", False)
    project_dir = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    app_dir = project_dir / "deploy"
    build_dir = app_dir / "build"
    index_file = build_dir / "index.html"

    if not frozen:
        subprocess.run(["npm", "run", "build"], cwd=app_dir, check=True)

    is_windows = sys.platform == "win32"
    if sys.platform.startswith("linux"):
        os.environ["WEBKIT_DISABLE_DMABUF_RENDERER"] = "1"
    icon_file = project_dir / "assets" / ("icon.ico" if is_windows else "icon.png")

    webview.create_window(
        title="Piano App",
        url=f"{index_file.as_uri()}?build={index_file.stat().st_mtime_ns}",
        maximized=True,
    )

    webview.start(
        private_mode=False,
        gui="edgechromium" if is_windows else "gtk",
        icon=str(icon_file),
    )
