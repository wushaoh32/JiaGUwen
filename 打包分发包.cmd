@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "启动甲骨文.exe" (
  "%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /win32icon:public\JiaGUwen.ico /out:启动甲骨文.exe launcher.cs
  if errorlevel 1 exit /b 1
)
echo 正在生成可分发包 release\ ...
if exist release rmdir /s /q release
mkdir release
xcopy "dist\*" "release\" /E /I /Y /Q >nul
mkdir "release\ocr"
copy "ocr\启动OCR服务.cmd" "release\ocr\" >nul
copy "ocr\README.md" "release\ocr\" >nul
if exist "ocr\runtime" xcopy "ocr\runtime" "release\ocr\runtime\" /E /I /Y /Q >nul
copy "docs\使用说明.txt" "release\" >nul 2>nul
copy "启动甲骨文.exe" "release\" >nul
(
 echo 甲骨文 · 可分发包
 echo.
 echo 1. 双击 启动甲骨文.exe 打开软件（它会自动带上 OCR 服务）
 echo 2. 需要识别扫描件时：双击 ocr\启动OCR服务.cmd，保持窗口开着
 echo 3. 整个文件夹可拷到任何 Windows 10/11 机器使用，不需要安装 Python
) > "release\怎么用.txt"
echo.
echo 完成：release\  整个文件夹拷走即可
pause
