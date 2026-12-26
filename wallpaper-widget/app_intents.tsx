import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { getSettings } from "./services/settings"
import { fetchImageById, fetchRandomImageData } from "./services/source"
import { saveImage, setMeta } from "./services/cache"

/**
 * 点 ACG 角标（刷新按钮）→ 在 App 进程里抓新图写缓存 → reloadAll。
 * 网络请求不占用小组件扩展的时间预算，最稳。
 */
export const RefreshWallpaperIntent = AppIntentManager.register({
  name: "WallpaperWidgetRefreshIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (_: unknown) => {
    try {
      const settings = getSettings()
      const targetId = settings.mode === "id" && settings.imageId ? settings.imageId : "random"
      const result =
        settings.mode === "id" && settings.imageId
          ? await fetchImageById(parseInt(settings.imageId, 10))
          : await fetchRandomImageData()
      if (result) {
        saveImage(result.data)
        setMeta({ id: targetId, url: result.url, fetchedAt: Date.now() })
      }
    } catch {
      /* 忽略，保留旧缓存 */
    }
    Widget.reloadAll()
  },
})
