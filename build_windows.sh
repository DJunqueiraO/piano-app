#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="$PROJECT_DIR/build"
PYTHON="${PYTHON:-python}"
APP_NAME="PianoApp"
OUTPUT="$BUILD_DIR/$APP_NAME.exe"

case "$(uname -s)" in
  MINGW*|MSYS*|CYGWIN*) ;;
  *)
    echo "This script must run on Windows using Git Bash, MSYS2, or Cygwin." >&2
    echo "PyInstaller cannot cross-compile a Windows executable from Linux." >&2
    exit 1
    ;;
esac

if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js and npm are required to build the React interface." >&2
  exit 1
fi

if ! command -v "$PYTHON" >/dev/null 2>&1; then
  echo "Python executable not found: $PYTHON" >&2
  exit 1
fi

mkdir -p "$BUILD_DIR"
BUILD_TMP="$(mktemp -d "$BUILD_DIR/.windows-build.XXXXXX")"
trap 'rm -rf "$BUILD_TMP"' EXIT
VENV_DIR="$BUILD_TMP/venv"
"$PYTHON" -m venv "$VENV_DIR"
VENV_PYTHON="$VENV_DIR/Scripts/python.exe"
"$VENV_PYTHON" -m pip install --upgrade pip
"$VENV_PYTHON" -m pip install pywebview pyinstaller

npm run build --prefix "$PROJECT_DIR/deploy"

"$VENV_PYTHON" -m PyInstaller \
  --noconfirm \
  --clean \
  --onefile \
  --windowed \
  --name "$APP_NAME" \
  --icon "$PROJECT_DIR/assets/icon.ico" \
  --distpath "$BUILD_DIR" \
  --workpath "$BUILD_TMP/work" \
  --specpath "$BUILD_TMP" \
  --add-data "$PROJECT_DIR/deploy/build;deploy/build" \
  --add-data "$PROJECT_DIR/assets/icon.png;assets" \
  --add-data "$PROJECT_DIR/assets/icon.ico;assets" \
  --collect-all webview \
  --hidden-import webview.platforms.edgechromium \
  "$PROJECT_DIR/main.py"

if [[ ! -f "$OUTPUT" ]]; then
  echo "PyInstaller completed without creating the expected executable: $OUTPUT" >&2
  exit 1
fi

printf 'Windows executable created: %s\n' "$OUTPUT"
