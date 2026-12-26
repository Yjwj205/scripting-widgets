import { fetch } from "scripting"

declare const UIImage: {
  fromData(data: unknown): unknown | null
}

/**
 * 图源说明：
 *  - 不再依赖 WidgetKit 的 AsyncImage（imageUrl），而是自己把图片字节抓下来，
 *    校验能解码后写进本地缓存文件，小组件用 filePath 渲染，稳定不卡。
 *  - DIRECT_APIS 直接返回图片字节（JPEG 优先，webp 兜底）。
 *  - JSON_APIS 返回 JSON，解析出 imgurl 后再取字节，作为高清原图补充。
 */

const DIRECT_APIS = [
  "https://api.btstu.cn/sjbz/api.php?lx=dongman&method=mobile&format=images", // jpeg
  "https://www.dmoe.cc/random.php", // jpeg
  "https://www.loliapi.com/acg/pc/", // webp
  "https://img.paulzzh.com/touhou/random", // webp
  "https://t.alcy.cc/moe", // webp
]

const JSON_APIS = [
  "https://api.btstu.cn/sjbz/api.php?lx=dongman&format=json",
  "https://www.dmoe.cc/random.php?return=json",
]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const t = a[i]
    a[i] = a[j]
    a[j] = t
  }
  return a
}

/** 加缓存穿透参数，避免 URLSession 缓存同一张图 */
function bust(url: string): string {
  const sep = url.includes("?") ? "&" : "?"
  return `${url}${sep}_t=${Date.now()}`
}

function pickUrl(data: unknown): string | null {
  if (!data || typeof data !== "object") return null
  const keys = ["imgurl", "url", "pic", "image", "img", "imgUrl"]
  const obj = data as Record<string, unknown>
  for (const k of keys) {
    const v = obj[k]
    if (typeof v === "string" && /^https?:\/\//i.test(v)) return v
  }
  const nested = obj.data
  if (Array.isArray(nested)) {
    for (const item of nested) {
      const u = pickUrl(item)
      if (u) return u
    }
  } else if (nested && typeof nested === "object") {
    const u = pickUrl(nested)
    if (u) return u
  }
  return null
}

/** 抓字节并确认能解码成图片（webp 走 iOS 原生解码，jpeg/png 直接过） */
async function fetchBytes(url: string, timeout: number): Promise<unknown | null> {
  try {
    const res = await fetch(bust(url), {
      method: "GET",
      allowInsecureRequest: true,
      timeout,
    } as never)
    if (!res.ok) return null
    const data = await res.data()
    if (!data) return null
    if (UIImage.fromData(data) == null) return null
    return data
  } catch {
    return null
  }
}

export interface ImageResult {
  data: unknown
  url: string
}

export async function fetchRandomImageData(): Promise<ImageResult | null> {
  // 先 JSON 接口（能拿到不同 CDN 的高清原图）
  for (const api of shuffle(JSON_APIS)) {
    try {
      const res = await fetch(bust(api), {
        method: "GET",
        allowInsecureRequest: true,
        timeout: 10,
      } as never)
      if (!res.ok) continue
      const text = await res.text()
      const url = pickUrl(JSON.parse(text))
      if (!url) continue
      const data = await fetchBytes(url, 12)
      if (data) return { data, url }
    } catch {
      /* 试下一个 */
    }
  }
  // 再直接图源兜底
  for (const api of shuffle(DIRECT_APIS)) {
    const data = await fetchBytes(api, 12)
    if (data) return { data, url: api }
  }
  return null
}

export async function fetchFixedImageData(url: string): Promise<ImageResult | null> {
  const data = await fetchBytes(url, 15)
  return data ? { data, url } : null
}
