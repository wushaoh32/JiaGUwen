"""
典籍检索 · 外挂 OCR 服务（可选组件）

为什么是"外挂"而不是真内置：
    双击打开的本地 HTML 页面（file://）既不能 fetch 本机文件，也不能 new Worker(本地脚本)，
    浏览器把 OCR 引擎需要的 wasm / 线程脚本 / 中文模型全挡在门外。
    所以把识别放在这个小服务里，页面通过 http://127.0.0.1 调用 —— 对用户仍是"在软件里点一下"。

用法：
    1. pip install -r requirements.txt
    2. 双击 启动OCR服务.cmd（或 python ocr_server.py）
    3. 打开典籍检索，扫描件那一栏会出现「用本地 OCR 识别」

接口：
    GET  /health          → {"ok":true,...}
    POST /ocr             body=PDF 字节流 → {"id":"...","pages":196}
    GET  /job/<id>        → {"status":"running|done|error","done":12,"total":196}
    GET  /job/<id>/text   → {"pages":[{"p":1,"t":"..."},...]}
"""

from __future__ import annotations

import io
import json
import os
import re
import sys
import tempfile
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PORT = int(os.environ.get("OCR_PORT", "8765"))
WORKERS = int(os.environ.get("OCR_WORKERS", "0")) or max(2, (os.cpu_count() or 4) // 2)
MAX_SIDE = int(os.environ.get("OCR_MAX_SIDE", "1500"))
MAX_UPLOAD = 400 * 1024 * 1024  # 400MB，够放一整本扫描件

# ── 每个工作进程的状态（Windows 下 spawn，必须用 initializer 传路径）──
_PDF = None
_ENGINE = None
_TMPDIR = None


def _init_worker(pdf_path: str, max_side: int) -> None:
    global _PDF, _ENGINE
    import pymupdf
    from rapidocr_onnxruntime import RapidOCR

    _PDF = pymupdf.open(pdf_path)
    _ENGINE = RapidOCR()
    _TMPDIR = max_side


def _ocr_page(i: int):
    """识别第 i 页（0 基），返回 (i, 文本)"""
    import numpy as np
    from PIL import Image

    max_side = _TMPDIR or 1500
    pix = _PDF[i].get_pixmap(dpi=120)
    img = Image.frombytes("RGB" if pix.n == 3 else "RGBA", (pix.width, pix.height), pix.samples)
    if img.mode != "RGB":
        img = img.convert("RGB")
    if img.width > max_side:
        img = img.resize((max_side, int(img.height * max_side / img.width)), Image.LANCZOS)

    res, _ = _ENGINE(np.array(img))
    if not res:
        return i, ""
    # 按 y 坐标分行：OCR 的块是零散的，直接拼会把两行糊成一句
    rows: list[tuple[float, float, str]] = []
    for box, text, _score in res:
        ys = [p[1] for p in box]
        xs = [p[0] for p in box]
        rows.append((sum(ys) / len(ys), min(xs), text))
    rows.sort()
    out: list[str] = []
    line_y = None
    line: list[str] = []
    for y, _x, t in rows:
        if line_y is None or abs(y - line_y) <= 14:
            line.append(t)
            line_y = y if line_y is None else line_y
        else:
            out.append("".join(line))
            line = [t]
            line_y = y
    if line:
        out.append("".join(line))
    return i, "\n".join(out)


# ── 任务表 ──
JOBS: dict[str, dict] = {}


def _run_job(job_id: str, pdf_path: str, total: int) -> None:
    job = JOBS[job_id]
    try:
        from concurrent.futures import ProcessPoolExecutor

        pages: list[dict] = [{"p": i + 1, "t": ""} for i in range(total)]
        with ProcessPoolExecutor(
            max_workers=min(WORKERS, total),
            initializer=_init_worker,
            initargs=(pdf_path, MAX_SIDE),
        ) as pool:
            for i, text in pool.map(_ocr_page, range(total)):
                pages[i]["t"] = text
                job["done"] += 1
        job["pages"] = pages
        job["status"] = "done"
    except Exception as e:  # noqa: BLE001
        job["status"] = "error"
        job["error"] = f"{type(e).__name__}: {e}"
    finally:
        job["seconds"] = round(time.time() - job["t0"], 1)


class Handler(BaseHTTPRequestHandler):
    server_version = "TomeOCR/1.0"

    def log_message(self, fmt, *args):  # 静音默认日志，避免刷屏
        pass

    def _cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "content-type, x-filename")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def _json(self, code: int, obj: dict) -> None:
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):  # noqa: N802
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):  # noqa: N802
        path = urlparse(self.path).path
        if path == "/health":
            self._json(200, {"ok": True, "engine": "rapidocr", "workers": WORKERS, "port": PORT})
            return
        m = re.fullmatch(r"/job/([0-9a-f]+)(/text)?", path)
        if not m:
            self._json(404, {"ok": False, "error": "not found"})
            return
        job = JOBS.get(m.group(1))
        if not job:
            self._json(404, {"ok": False, "error": "no such job"})
            return
        if m.group(2):
            if job["status"] != "done":
                self._json(409, {"ok": False, "error": "还没跑完"})
                return
            self._json(200, {"pages": job["pages"], "seconds": job.get("seconds")})
            return
        self._json(200, {
            "status": job["status"],
            "done": job["done"],
            "total": job["total"],
            "seconds": job.get("seconds"),
            "error": job.get("error"),
        })

    def do_POST(self):  # noqa: N802
        if urlparse(self.path).path != "/ocr":
            self._json(404, {"ok": False, "error": "not found"})
            return
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_UPLOAD:
            self._json(400, {"ok": False, "error": "文件为空或超过 400MB"})
            return

        data = self.rfile.read(length)
        fd, path = tempfile.mkstemp(suffix=".pdf")
        with os.fdopen(fd, "wb") as f:
            f.write(data)

        try:
            import pymupdf

            doc = pymupdf.open(path)
            total = doc.page_count
            doc.close()
        except Exception as e:  # noqa: BLE001
            os.remove(path)
            self._json(400, {"ok": False, "error": f"打不开这个 PDF: {e}"})
            return

        job_id = uuid.uuid4().hex[:12]
        JOBS[job_id] = {"status": "running", "done": 0, "total": total, "t0": time.time(), "path": path}
        threading.Thread(target=_run_job, args=(job_id, path, total), daemon=True).start()
        self._json(200, {"ok": True, "id": job_id, "pages": total})


def main() -> None:
    print(f"典籍检索 · 本地 OCR 服务")
    print(f"  端口 {PORT} · 并行进程 {WORKERS} · 长边上限 {MAX_SIDE}px")
    print(f"  打开软件后，扫描件那一栏会出现「用本地 OCR 识别」")
    print(f"  关闭这个窗口即停止服务。")
    try:
        srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError as e:
        print(f"端口 {PORT} 起不来（可能已经被占用）：{e}")
        sys.exit(1)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("已停止")


if __name__ == "__main__":
    main()
