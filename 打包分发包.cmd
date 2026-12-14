@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在生成可分发包 release\ ...
if exist release rmdir /s /q release
mkdir release
xcopy "dist\*" "release\" /E /I /Y /Q >nul
mkdir "release\ocr"
copy "ocr\启动OCR服务.cmd" "release\ocr\" >nul
copy "ocr\README.md" "release\ocr\" >nul
if exist "ocr\runtime" xcopy "ocr\runtime" "release\ocr\runtime\" /E /I /Y /Q >nul
copy "docs\使用说明.txt" "release\" >nul 2>nul
(
 echo 典籍检索 · 可分发包
 echo.
 echo 1. 双击 index.html 打开软件（或把这个文件夹里的 index.html 建快捷方式到桌面）
 echo 2. 需要识别扫描件时：双击 ocr\启动OCR服务.cmd，保持窗口开着
 echo 3. 整个文件夹可拷到任何 Windows 10/11 机器使用，不需要安装 Python
) > "release\怎么用.txt"
echo.
echo 完成：release\  整个文件夹拷走即可
pause
