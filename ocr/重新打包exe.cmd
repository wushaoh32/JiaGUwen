@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 重新打包独立版（本机需 Python + pip install -r requirements.txt + pyinstaller）
echo 只带 Windows 自带识别引擎，故体积约 180MB；要带 rapidocr 会涨到 880MB。
python -m PyInstaller --noconfirm --clean --onedir --name ocr_server ^
  --collect-submodules winrt --collect-all winrt-runtime --collect-all winocr ^
  --collect-all winrt_windows_media_ocr --collect-all winrt_windows_graphics_imaging ^
  --collect-all winrt_windows_globalization --collect-all winrt_windows_storage_streams ^
  --exclude-module torch --exclude-module torchvision --exclude-module cv2 ^
  --exclude-module scipy --exclude-module matplotlib --exclude-module tkinter ^
  --exclude-module PyQt5 --exclude-module rapidocr_onnxruntime --exclude-module onnxruntime ^
  ocr_server.py
if errorlevel 1 ( echo 打包失败 & pause & exit /b 1 )
if exist runtime rmdir /s /q runtime
move dist\ocr_server runtime
rmdir /s /q build
del /q ocr_server.spec
echo 完成：runtime\ocr_server.exe
pause
