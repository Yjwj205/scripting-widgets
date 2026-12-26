import { Intent, Script, Widget } from "scripting"
import { getSettings } from "./services/settings"
import { fetchFixedImageData, fetchRandomImageData } from "./services/source"
import { saveImage, setMeta } from "./services/cache"

/**
 * 快捷指令入口：在快捷指令里选「运行脚本」→「ACG 壁纸小组件」，
 * 会抓一张新图写缓存并刷新小组件。
 */
async function run() {
  let ok = false
  try {
    const settings = getSettings()
    const result =
      settings.mode === "fixed" && settings.fixedUrl
        ? await fetchFixedImageData(settings.fixedUrl)
        : await fetchRandomImageData()
    if (result) {
      saveImage(result.data)
      setMeta({ url: result.url, fetchedAt: Date.now() })
      ok = true
    }
  } catch {
    /* ignore */
  }
  try {
    Widget.reloadAll()
  } catch {
    /* ignore */
  }
  Script.exit(Intent.text(ok ? "已刷新 ACG 壁纸" : "刷新失败，请检查网络"))
}

void run()
