import { fetch } from "scripting"

declare const UIImage: {
  fromData(data: unknown): unknown | null
}

/**
 * 单一图源：loliapi ACG 图库。
 *  - 随机：直接打 https://www.loliapi.com/acg/pc/（302 到一张随机 webp）；
 *  - 指定 ID：?id=N&type=json 返回 {url,width,height}，再抓 url 的字节。
 * 自己 fetch 图片字节、校验可解码后写进本地缓存文件，小组件用 filePath 渲染，
 * 不再依赖 WidgetKit 的 AsyncImage。
 */

const API_BASE = "https://www.loliapi.com/acg/pc/"
const RANDOM_URL = API_BASE

function bust(url: string): string {
  const sep = url.includes("?") ? "&" : "?"
  return `${url}${sep}t=${Date.now()}`
}

async function fetchBytes(url: string, timeoutSec: number): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      method: "GET",
      allowInsecureRequest: true,
      timeout: timeoutSec,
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

/** 指定 ID 取图 */
export async function fetchImageById(id: number): Promise<ImageResult | null> {
  try {
    const res = await fetch(bust(`${API_BASE}?id=${id}&type=json`), {
      method: "GET",
      allowInsecureRequest: true,
      timeout: 10,
    } as never)
    if (!res.ok) return null
    const json = await res.json()
    const url = json && typeof json.url === "string" ? json.url : null
    if (!url) return null
    const data = await fetchBytes(url, 12)
    if (data) return { data, url }
  } catch {
    /* ignore */
  }
  return null
}

/** 随机取图：直接随机接口，失败退回随机 ID */
export async function fetchRandomImageData(): Promise<ImageResult | null> {
  const direct = await fetchBytes(bust(RANDOM_URL), 12)
  if (direct) return { data: direct, url: RANDOM_URL }
  const id = 1 + Math.floor(Math.random() * 600)
  return fetchImageById(id)
}
