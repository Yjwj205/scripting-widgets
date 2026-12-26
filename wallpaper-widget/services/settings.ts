declare const Storage: {
  get<T = unknown>(key: string): T | null
  set<T = unknown>(key: string, value: T): boolean
}

export interface WidgetSettings {
  reloadMinutes: number
  mode: "random" | "fixed"
  fixedUrl: string
  showLabel: boolean
}

const SETTINGS_KEY = "wallpaper_widget_settings_v1"

export const DEFAULT_SETTINGS: WidgetSettings = {
  reloadMinutes: 30,
  mode: "random",
  fixedUrl: "",
  showLabel: true,
}

function read<T>(key: string): T | null {
  try {
    return Storage.get<T>(key)
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    Storage.set(key, value)
  } catch {
    /* ignore */
  }
}

function clampMinutes(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? Math.max(5, Math.min(1440, Math.round(n))) : DEFAULT_SETTINGS.reloadMinutes
}

export function getSettings(): WidgetSettings {
  const saved = read<Partial<WidgetSettings>>(SETTINGS_KEY) ?? {}
  return {
    reloadMinutes: clampMinutes(saved.reloadMinutes),
    mode: saved.mode === "fixed" ? "fixed" : "random",
    fixedUrl: typeof saved.fixedUrl === "string" ? saved.fixedUrl.trim() : "",
    showLabel: typeof saved.showLabel === "boolean" ? saved.showLabel : DEFAULT_SETTINGS.showLabel,
  }
}

export function setSettings(value: WidgetSettings): WidgetSettings {
  const next: WidgetSettings = {
    reloadMinutes: clampMinutes(value.reloadMinutes),
    mode: value.mode === "fixed" ? "fixed" : "random",
    fixedUrl: typeof value.fixedUrl === "string" ? value.fixedUrl.trim() : "",
    showLabel: value.showLabel === true,
  }
  write(SETTINGS_KEY, next)
  return next
}
