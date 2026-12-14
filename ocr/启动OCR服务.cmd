@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   典籍检索 · 本地 OCR 服务
echo   这个窗口开着的时候，软件里才能识别扫描件
echo ============================================
python -c "import rapidocr_onnxruntime, pymupdf" 2>nul
if errorlevel 1 (
  echo 首次运行，正在安装依赖（约 200MB，请稍候）...
  python -m pip install -r requirements.txt
)
python ocr_server.py
pause
