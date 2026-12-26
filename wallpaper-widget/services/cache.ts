declare const Storage: {
  get<T = unknown>(key: string): T | null
  set<T = unknown>(key: string, value: T): boolean
}

declare const FileManager: {
  appGroupDocumentsDirectory: string
  existsSync(path: string): boolean
  createDirectorySync(path: string, recursive?: boolean): void
  writeAsDataSync(path: string, data: unknown): void
  removeSync(path: string): void
}

/**
 * 图片缓存放 App Group 共享目录（appGroupDocumentsDirectory）：
 *  - 主 App 进程（刷新按钮 / 设置页）能写；
 *  - 小组件扩展能读。
 * 不要用 documentsDirectory —— 文档明确写「Widget 不可访问」。
 */

const META_KEY = "wallpaper_widget_meta_v1"

export interface ImageMeta {
  url: string
  fetchedAt: number
}

function dir(): string {
  return `${FileManager.appGroupDocumentsDirectory}/wallpaper-widget`
}

function file(): string {
  return `${dir()}/current.img`
}

function ensureDir(): void {
  try {
    const d = dir()
    if (!FileManager.existsSync(d)) FileManager.createDirectorySync(d, true)
  } catch {
    /* ignore */
  }
}

export function saveImage(data: unknown): void {
  try {
    ensureDir()
    FileManager.writeAsDataSync(file(), data)
  } catch {
    /* ignore */
  }
}

export function hasImage(): boolean {
  try {
    return FileManager.existsSync(file())
  } catch {
    return false
  }
}

export function imagePath(): string {
  return file()
}

export function getMeta(): ImageMeta | null {
  try {
    const v = Storage.get<Partial<ImageMeta>>(META_KEY)
    if (v && typeof v.url === "string" && typeof v.fetchedAt === "number") {
      return { url: v.url, fetchedAt: v.fetchedAt }
    }
  } catch {
    /* ignore */
  }
  return null
}

export function setMeta(meta: ImageMeta): void {
  try {
    Storage.set(META_KEY, meta)
  } catch {
    /* ignore */
  }
}
