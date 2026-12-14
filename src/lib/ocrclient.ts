/** 与本地 OCR 服务通信（服务在软件目录 ocr/ 下，默认 127.0.0.1:8765） */

const PORT = 8765
const BASE = `http://127.0.0.1:${PORT}`

export interface Health {
  ok: boolean
  workers: number
  /** win = 系统自带识别（快） · rapid = rapidocr（慢但独立） */
  engine?: string
}

export interface JobState {
  status: 'running' | 'done' | 'error'
  done: number
  total: number
  seconds?: number | null
  error?: string | null
}

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return await Promise.race([
    p,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error('超时')), ms)),
  ])
}

/** 服务在不在。1.5 秒没回应就算没开——不能让界面卡住 */
export async function probe(): Promise<Health | null> {
  try {
    const r = await withTimeout(fetch(`${BASE}/health`), 1500)
    if (!r.ok) return null
    const j = (await r.json()) as Health
    return j.ok ? j : null
  } catch {
    return null
  }
}

export async function startOcr(file: File): Promise<{ id: string; pages: number }> {
  const r = await fetch(`${BASE}/ocr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/pdf', 'X-Filename': encodeURIComponent(file.name) },
    body: file,
  })
  const j = (await r.json()) as { ok: boolean; id?: string; pages?: number; error?: string }
  if (!j.ok || !j.id) throw new Error(j.error || '服务拒绝了这个文件')
  return { id: j.id, pages: j.pages ?? 0 }
}

export async function pollJob(id: string): Promise<JobState> {
  const r = await fetch(`${BASE}/job/${id}`)
  return (await r.json()) as JobState
}

export async function fetchText(id: string): Promise<Array<{ p: number; t: string }>> {
  const r = await fetch(`${BASE}/job/${id}/text`)
  const j = (await r.json()) as { pages?: Array<{ p: number; t: string }>; error?: string }
  if (!j.pages) throw new Error(j.error || '取不到识别结果')
  return j.pages
}

/** 等一个任务跑完，边等边回调进度 */
export async function waitJob(
  id: string,
  onProgress: (s: JobState) => void,
): Promise<void> {
  for (;;) {
    const s = await pollJob(id)
    onProgress(s)
    if (s.status === 'done') return
    if (s.status === 'error') throw new Error(s.error || '识别失败')
    await new Promise((r) => setTimeout(r, 2000))
  }
}
