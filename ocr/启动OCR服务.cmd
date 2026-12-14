@echo off
chcp 65001 >nul
cd /d "%~dp0"

if exist "runtime\ocr_server.exe" (
  echo 典籍检索 · 本地 OCR 服务（独立版，无需安装 Python）
  "runtime\ocr_server.exe"
  echo.
  echo 服务已停止。
  pause
  exit /b
)

echo 没找到独立版 runtime\ocr_server.exe，改用本机 Python（可移植性较差）。
python -c "import winocr, pymupdf" 2>nul
if errorlevel 1 (
  echo 首次运行，正在安装依赖...
  python -m pip install -r requirements.txt
)
python ocr_server.py
pause
