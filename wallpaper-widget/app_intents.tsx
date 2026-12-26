import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { getSettings } from "./services/settings"
import { fetchFixedImageData, fetchRandomImageData } from "./services/source"
import { saveImage, setMeta } from "./services/cache"

/**
 * 点小组件刷新按钮 → 在 App 进程里抓新图写缓存 → reloadAll。
 * 网络请求不占用小组件扩展的时间预算，最稳。
 */
export const RefreshWallpaperIntent = AppIntentManager.register({
  name: "WallpaperWidgetRefreshIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (_: unknown) => {
    try {
      const settings = getSettings()
      const result =
        settings.mode === "fixed" && settings.fixedUrl
          ? await fetchFixedImageData(settings.fixedUrl)
          : await fetchRandomImageData()
      if (result) {
        saveImage(result.data)
        setMeta({ url: result.url, fetchedAt: Date.now() })
      }
    } catch {
      /* 忽略，保留旧缓存 */
    }
    Widget.reloadAll()
  },
})
