# 本地 OCR 服务（可选外挂组件）

## 为什么是"外挂"

双击打开的本地页面（`file://`）被浏览器限制死了：既不能 `fetch` 本机文件，也不能
`new Worker('本地脚本')`。OCR 引擎需要的 wasm、线程脚本、模型**三样都要从本地读**，
纯网页里做不出来。于是把识别放在这个小服务里，页面通过 `http://127.0.0.1:8765` 调用。

## 怎么用

1. 双击 `启动OCR服务.cmd`（无需安装 Python，走 `runtime\ocr_server.exe`）
2. 打开 `典籍检索` →「未进入索引的文件」
3. 扫描件行尾点「用本地 OCR 识别」，等进度条跑完，自动并入书库

## 可移植性

- `runtime\` 是 PyInstaller 打出来的独立运行时（约 **177 MB**），目标机器**不需要 Python、不需要联网**。
- 整个 `E://典籍检索` 目录拷到另一台 Windows 机器即可用：启动器指向 `dist/index.html`，
  OCR 指向 `ocr\runtime\ocr_server.exe`，没有任何绝对路径依赖本机。
- 唯一外部依赖：**系统的中文 OCR 语言包**（中文版 Windows 默认自带）。
  英文版 Windows 需在「设置 → 时间和语言」里添加中文语言支持，否则服务会提示没有引擎。

## 两种引擎

| 引擎 | 速度 | 体积 | 依赖 |
|---|---|---|---|
| `win`（默认） | 约 0.5 秒/页 | 打包后 177 MB | 系统中文 OCR 语言包 |
| `rapid`（可选） | 约 20 秒/页 | 打包后 880 MB | 自带模型，不依赖系统 |

服务启动时先试 `win`，不可用才退回 `rapid`；也可以用环境变量 `OCR_ENGINE=win|rapid` 强制。

## 参数

| 环境变量 | 默认 | 说明 |
|---|---|---|
| `OCR_PORT` | 8765 | 端口，改了要同步改 `src/lib/ocrclient.ts` 的 PORT |
| `OCR_WORKERS` | win: 4 / rapid: 核数÷2 | 并行进程 |
| `OCR_DPI` | 150 | 渲染 PDF 的 dpi |
| `OCR_MAX_SIDE` | 2000 | 送进引擎的长边上限 |
| `OCR_DEBUG` | 空 | 设 1 时打印引擎探测失败的堆栈 |

## 接口

```
GET  /health              → {"ok":true,"engine":"win","workers":4}
POST /ocr                 body = PDF 字节流 → {"id":"...","pages":196}
GET  /job/<id>            → {"status":"running|done|error","done":12,"total":196}
GET  /job/<id>/text       → {"pages":[{"p":1,"t":"..."}]}
```

## 重新打包

改完 `ocr_server.py` 后双击 `重新打包exe.cmd`（需要本机 Python + pyinstaller）。
包里只带 `win` 引擎，所以是 177 MB；要带 `rapid` 会涨到 880 MB（torch 就占 378 MB）。

## 注意

- 只监听 `127.0.0.1`，不对外网开放，也不上传任何文件。
- 表格、竖排、双栏页面会拆成碎行，属识别引擎的固有限制。
- 识别结果进书库缓存，下次打开同一文件夹不必重跑。
