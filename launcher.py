"""
典籍检索 · 启动器

双击它：后台静默启动 OCR 服务 → 等它就绪 → 打开软件。
用户看到的是软件窗口，不是黑框；服务在后台跑，识别扫描件时自动调用。

没有它也能用：直接双击 dist\\index.html 打开即可，只是扫描件不会自动识别。
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
import urllib.request
import webbrowser

BASE = os.path.dirname(os.path.abspath(sys.executable if getattr(sys, "frozen", False) else __file__))

# PyInstaller 打包后本文件在 runtime 同级，这里向上兼容两种布局
for cand in (BASE, os.path.dirname(BASE), os.path.dirname(os.path.dirname(BASE))):
    if os.path.isfile(os.path.join(cand, "dist", "index.html")):
        BASE = cand
        break

PAGE = os.path.join(BASE, "dist", "index.html")
SERVER = os.path.join(BASE, "ocr", "runtime", "ocr_server.exe")
PORT = 8765


def healthy(timeout: float = 1.0) -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/health", timeout=timeout) as r:
            return bool(json.load(r).get("ok"))
    except Exception:
        return False


def start_server() -> None:
    if not os.path.isfile(SERVER):
        return
    if healthy():
        return  # 已经在跑，不重复起

    flags = 0
    if os.name == "nt":
        # 关键：不弹控制台窗口
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) | getattr(subprocess, "DETACHED_PROCESS", 0)
    try:
        subprocess.Popen(
            [SERVER],
            cwd=os.path.dirname(SERVER),
            creationflags=flags,
            close_fds=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    except Exception:
        return

    # 最多等 15 秒；等不到也照样打开软件（软件会自己提示服务没起来）
    for _ in range(30):
        if healthy(0.6):
            return
        time.sleep(0.5)


def main() -> None:
    start_server()
    if os.path.isfile(PAGE):
        webbrowser.open("file:///" + PAGE.replace("\\", "/"))


if __name__ == "__main__":
    main()
