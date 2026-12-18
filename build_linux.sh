#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="$PROJECT_DIR/build"
PYTHON="${PYTHON:-python3}"
APP_NAME="PianoApp"
OUTPUT="$BUILD_DIR/$APP_NAME"

if [[ "$(uname -s)" != "Linux" ]]; then
  echo "This script must run on Linux." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js and npm are required to build the React interface." >&2
  exit 1
fi

if ! command -v "$PYTHON" >/dev/null 2>&1; then
  echo "Python executable not found: $PYTHON" >&2
  exit 1
fi

mkdir -p "$BUILD_DIR"
BUILD_TMP="$(mktemp -d "${TMPDIR:-/tmp}/piano-app-linux-build.XXXXXX")"
trap 'rm -rf "$BUILD_TMP"' EXIT

npm run build --prefix "$PROJECT_DIR/deploy"

VENV_DIR="$BUILD_TMP/venv"
WORK_DIR="$BUILD_TMP/work"
"$PYTHON" -m venv --system-site-packages "$VENV_DIR"
VENV_PYTHON="$VENV_DIR/bin/python"
"$VENV_PYTHON" -m pip install --upgrade pip
"$VENV_PYTHON" -m pip install pywebview pyinstaller

if ! "$VENV_PYTHON" -c 'import gi; gi.require_version("Gtk", "3.0"); gi.require_version("WebKit2", "4.1"); from gi.repository import Gtk, WebKit2' 2>/dev/null; then
  echo "GTK3 and WebKit2GTK 4.1 Python bindings are required." >&2
  echo "On Ubuntu/Debian, install python3-gi, python3-gi-cairo, gir1.2-gtk-3.0, and gir1.2-webkit2-4.1." >&2
  exit 1
fi

rm -f "$OUTPUT"
"$VENV_PYTHON" -m PyInstaller \
  --noconfirm \
  --clean \
  --onefile \
  --name "$APP_NAME" \
  --distpath "$BUILD_DIR" \
  --workpath "$WORK_DIR" \
  --specpath "$BUILD_TMP" \
  --add-data "$PROJECT_DIR/deploy/build:deploy/build" \
  --add-data "$PROJECT_DIR/assets/icon.png:assets" \
  --add-data "$PROJECT_DIR/assets/icon.ico:assets" \
  --collect-all webview \
  --exclude-module PyQt5 \
  --exclude-module PyQt6 \
  --exclude-module PySide2 \
  --exclude-module PySide6 \
  --exclude-module qtpy \
  --exclude-module numpy \
  --exclude-module sounddevice \
  --exclude-module keyboard \
  --exclude-module bs4 \
  --hidden-import gi.repository.Gtk \
  --hidden-import gi.repository.WebKit2 \
  "$PROJECT_DIR/main.py"

chmod +x "$OUTPUT"
printf 'Linux executable created: %s\n' "$OUTPUT"
