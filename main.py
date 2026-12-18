import os
import subprocess
from pathlib import Path

import webview

os.environ["WEBKIT_DISABLE_DMABUF_RENDERER"] = "1"
os.environ["PYWEBVIEW_GUI"] = "gtk"


if __name__ == "__main__":
    project_dir = Path(__file__).resolve().parent
    app_dir = project_dir / "deploy"
    build_dir = app_dir / "build"
    index_file = build_dir / "index.html"

    subprocess.run(["npm", "run", "build"], cwd=app_dir, check=True)

    webview.create_window(
        title="Piano App",
        url=f"{index_file.as_uri()}?build={index_file.stat().st_mtime_ns}",
        maximized=True,
    )

    webview.start(
        private_mode=False,
        icon=str(app_dir / "public" / "icon.png"),
    )
