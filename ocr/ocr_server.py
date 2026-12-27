"""
甲骨文 · 外挂 OCR 服务（可选组件）

为什么是"外挂"：双击打开的本地页面（file://）既不能读本机文件，也不能起本地 Worker，
OCR 引擎的模型与线程脚本根本加载不了。所以把识别放在这个本机小服务里，
页面通过 http://127.0.0.1:8765 调用——对使用者仍是"在软件里点一下"。

引擎选择（可移植性优先）：
    win    Windows 自带 OCR（Windows.Media.Ocr），约 0.3 秒/页，不打包任何模型。
           要求系统装有中文语言包（中文 Windows 默认就有）。
    rapid  rapidocr-onnxruntime，约 20 秒/页，不依赖系统语言包，但要带模型。
    默认先试 win，不可用再退回 rapid。

用法：
    1. 双击 启动OCR服务.cmd（优先用 runtime\\ocr_server.exe，无需装 Python）
    2. 打开甲骨文 →「未进入索引的文件」→ 扫描件行尾「用本地 OCR 识别」

接口：
    GET  /health          → {"ok":true,"engine":"win","workers":4}
    POST /ocr             body=PDF 字节流 → {"id":"...","pages":196}
    GET  /job/<id>        → {"status":"running|done|error","done":12,"total":196}
    GET  /job/<id>/text   → {"pages":[{"p":1,"t":"..."},...]}
"""

from __future__ import annotations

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
FORCE = os.environ.get("OCR_ENGINE", "").strip().lower()  # 强制 win / rapid
MAX_UPLOAD = 400 * 1024 * 1024
DPI = int(os.environ.get("OCR_DPI", "120"))
MAX_SIDE = int(os.environ.get("OCR_MAX_SIDE", "2000"))

OCR = ""  # 引擎名，启动时确定


# ────────────────────────── 引擎探测 ──────────────────────────
def pick_engine() -> str:
    if FORCE in ("win", "rapid"):
        return FORCE
    try:
        from winrt.windows.globalization import Language
        from winrt.windows.media.ocr import OcrEngine

        # 正确探测方式：系统是否装了中文 OCR 语言包
        if OcrEngine.is_language_supported(Language("zh-Hans")):
            return "win"
    except Exception as e:  # noqa: BLE001
        if os.environ.get("OCR_DEBUG"):
            import traceback

            print("[debug] win 引擎不可用:", e)
            traceback.print_exc()
    try:
        import rapidocr_onnxruntime  # noqa: F401

        return "rapid"
    except Exception:
        pass
    return ""


def default_workers(engine: str) -> int:
    env = int(os.environ.get("OCR_WORKERS", "0") or 0)
    if env:
        return env
    cores = os.cpu_count() or 4
    # 系统 OCR 很快，进程多了反而抢 PDF 解码；rapid 慢，值得多开
    # 系统识别单页约 0.4–0.6 秒、渲染 0.15 秒，多开进程几乎线性加速
    return max(3, min(8, cores - 2)) if engine == "win" else max(2, cores // 2)


# ────────────────────────── 每进程状态 ──────────────────────────
_PDF = None
_ENGINE = ""
_RAPID = None


def _init_worker(pdf_path: str, engine: str) -> None:
    global _PDF, _ENGINE, _RAPID
    import pymupdf

    _PDF = pymupdf.open(pdf_path)
    _ENGINE = engine
    if engine == "rapid":
        from rapidocr_onnxruntime import RapidOCR

        _RAPID = RapidOCR()


# ────────────────────────── 系统引擎：拼版 ──────────────────────────
_ENG = None


def _engine():
    """每个工作进程复用同一个识别引擎，避免逐页新建"""
    global _ENG
    if _ENG is None:
        from winrt.windows.globalization import Language
        from winrt.windows.media.ocr import OcrEngine

        _ENG = OcrEngine.try_create_from_language(Language("zh-Hans"))
    return _ENG


def _junk(s: str) -> bool:
    """丢掉识别出来的噪声行：没有汉字也没有数字、或同一个字重复太多"""
    han = sum(1 for c in s if "\u4e00" <= c <= "\u9fff")
    alnum = sum(1 for c in s if c.isalnum())
    if han == 0 and alnum < 2:
        return True
    if len(s) >= 4 and len(set(s)) == 1:
        return True
    return False


def _win_ocr(img) -> str:
    """
    按词的坐标重新拼行。
    系统 OCR 给的 lines 会把表格、短行切碎（「丙」「寅」各成一行），
    直接用会把一本书读成散字；按 y 聚类、x 排序重拼，正文与表格都能成行。
    """
    import asyncio

    from winrt.windows.graphics.imaging import BitmapPixelFormat, SoftwareBitmap
    from winrt.windows.storage.streams import DataWriter

    if img.mode != "RGBA":
        img = img.convert("RGBA")
    writer = DataWriter()
    writer.write_bytes(img.tobytes())
    bitmap = SoftwareBitmap.create_copy_from_buffer(
        writer.detach_buffer(), BitmapPixelFormat.RGBA8, img.width, img.height
    )

    res = asyncio.run(_recognize(bitmap))

    words = []
    for line in res.lines:
        for wd in line.words:
            r = wd.bounding_rect
            words.append((r.x, r.y, r.width, r.height, wd.text))
    if not words:
        return ""

    heights = sorted(w[3] for w in words)
    h = heights[len(heights) // 2] or 1
    words.sort(key=lambda w: (w[1], w[0]))

    rows: list[list[tuple]] = []
    cur: list[tuple] = []
    cy = None
    for x, y, w, hh, t in words:
        yc = y + hh / 2
        if cy is None or abs(yc - cy) <= h * 0.5:
            cur.append((x, y, w, hh, t))
            cy = yc if cy is None else (cy * len(cur) + yc) / (len(cur) + 1)
        else:
            rows.append(cur)
            cur = [(x, y, w, hh, t)]
            cy = yc
    if cur:
        rows.append(cur)

    out = []
    for row in rows:
        row.sort(key=lambda w: w[0])
        text = "".join(_tighten(w[4]) for w in row)
        if text and not _junk(text):
            out.append(text)
    return "\n".join(out)


async def _recognize(bitmap):
    return await _engine().recognize_async(bitmap)


def _tighten(s: str) -> str:
    """系统 OCR 会在汉字之间塞空格，去掉；英文词之间的空格保留"""
    s = re.sub(r"(?<=[\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])", "", s)
    s = re.sub(r"(?<=[\u4e00-\u9fff])\s+(?=[，。、；：！？）」』》】])", "", s)
    s = re.sub(r"(?<=[（【《「『])\s+", "", s)
    return s.strip()


def _page_image(i: int):
    from PIL import Image

    pix = _PDF[i].get_pixmap(dpi=DPI)
    img = Image.frombytes("RGB" if pix.n == 3 else "RGBA", (pix.width, pix.height), pix.samples)
    if img.mode != "RGB":
        img = img.convert("RGB")
    if img.width > MAX_SIDE:
        img = img.resize((MAX_SIDE, int(img.height * MAX_SIDE / img.width)), Image.LANCZOS)
    return img


def _ocr_page(i: int):
    """识别第 i 页（0 基）"""
    img = _page_image(i)

    if _ENGINE == "win":
        return i, _win_ocr(img)

    import numpy as np

    res, _ = _RAPID(np.array(img))
    if not res:
        return i, ""
    rows = []
    for box, text, _score in res:
        ys = [p[1] for p in box]
        xs = [p[0] for p in box]
        rows.append((sum(ys) / len(ys), min(xs), text))
    rows.sort()
    out, line, line_y = [], [], None
    for y, _x, t in rows:
        if line_y is None or abs(y - line_y) <= 14:
            line.append(t)
            line_y = y if line_y is None else line_y
        else:
            out.append(_tighten("".join(line)))
            line, line_y = [t], y
    if line:
        out.append(_tighten("".join(line)))
    return i, "\n".join(out)


# ────────────────────────── 任务表 ──────────────────────────
JOBS: dict[str, dict] = {}


def _run_job(job_id: str, pdf_path: str, total: int) -> None:
    job = JOBS[job_id]
    try:
        from concurrent.futures import ProcessPoolExecutor

        pages = [{"p": i + 1, "t": ""} for i in range(total)]
        workers = min(job["workers"], total)
        with ProcessPoolExecutor(
            max_workers=workers, initializer=_init_worker, initargs=(pdf_path, job["engine"])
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
    server_version = "JiaGUwenOCR/2.0"

    def log_message(self, fmt, *args):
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
            self._json(200, {
                "ok": bool(OCR),
                "engine": OCR or "none",
                "workers": default_workers(OCR or "win"),
                "port": PORT,
                "hint": "" if OCR else "系统缺少中文 OCR 语言包，也没有装 rapidocr",
            })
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
            self._json(200, {"pages": job["pages"], "seconds": job.get("seconds"), "engine": job["engine"]})
            return
        self._json(200, {
            "status": job["status"],
            "done": job["done"],
            "total": job["total"],
            "engine": job["engine"],
            "seconds": job.get("seconds"),
            "error": job.get("error"),
        })

    def do_POST(self):  # noqa: N802
        if urlparse(self.path).path != "/ocr":
            self._json(404, {"ok": False, "error": "not found"})
            return
        if not OCR:
            self._json(503, {"ok": False, "error": "没有可用的 OCR 引擎"})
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
        JOBS[job_id] = {
            "status": "running",
            "done": 0,
            "total": total,
            "t0": time.time(),
            "engine": OCR,
            "workers": default_workers(OCR),
            "path": path,
        }
        threading.Thread(target=_run_job, args=(job_id, path, total), daemon=True).start()
        self._json(200, {"ok": True, "id": job_id, "pages": total, "engine": OCR})


def main() -> None:
    global OCR
    OCR = pick_engine()
    print("甲骨文 · 本地 OCR 服务")
    if not OCR:
        print("  没有可用引擎：系统缺中文 OCR 语言包，且未安装 rapidocr。")
        print("  处理办法：Windows 设置 → 时间和语言 → 添加「中文(简体)」语言包后重试。")
        sys.exit(2)
    print(f"  引擎 {OCR} · 端口 {PORT} · 并行 {default_workers(OCR)} · dpi {DPI}")
    print("  打开软件后，扫描件那一栏会出现「用本地 OCR 识别」")
    print("  关闭这个窗口即停止服务。")
    try:
        srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError as e:
        print(f"端口 {PORT} 起不来（可能被占用）：{e}")
        sys.exit(1)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("已停止")


if __name__ == "__main__":
    # 打包成 exe 后，子进程会重新执行本文件；不调 freeze_support 就会无限重启自己
    import multiprocessing

    multiprocessing.freeze_support()
    main()
