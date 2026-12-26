import { Button, Image, Text, VStack, Widget, ZStack } from "scripting"
import { RefreshWallpaperIntent } from "./app_intents"
import { getSettings } from "./services/settings"
import { fetchImageById, fetchRandomImageData } from "./services/source"
import { getMeta, hasImage, imagePath, saveImage, setMeta } from "./services/cache"

/**
 * 小组件渲染策略：
 *  - 优先同步读本地缓存文件，直接 filePath 渲染（绝不卡在 AsyncImage）。
 *  - 只有缓存缺失 / 来源变化 / 超过刷新间隔时才抓新图；抓失败退回旧缓存或占位图。
 *  - 右下角 ACG 角标 = 刷新按钮，用标准的「title + systemImage + intent」按钮，
 *    走 AppIntent 在 App 进程抓图写缓存后 reload。
 */
async function run() {
  const settings = getSettings()
  const family = String(Widget.family || "systemMedium").toLowerCase()
  const now = Date.now()
  const minutes = Math.max(5, settings.reloadMinutes || 30)
  const intervalMs = minutes * 60_000

  const meta = getMeta()
  const targetId = settings.mode === "id" && settings.imageId ? settings.imageId : "random"

  let needFetch = false
  if (settings.mode === "id" && settings.imageId) {
    needFetch = !hasImage() || !meta || meta.id !== settings.imageId
  } else {
    needFetch = !hasImage() || !meta || meta.id !== "random" || now - meta.fetchedAt > intervalMs
  }

  if (needFetch) {
    try {
      const result =
        settings.mode === "id" && settings.imageId
          ? await fetchImageById(parseInt(settings.imageId, 10))
          : await fetchRandomImageData()
      if (result) {
        saveImage(result.data)
        setMeta({ id: targetId, url: result.url, fetchedAt: now })
      }
    } catch {
      /* 抓图失败，沿用旧缓存 */
    }
  }

  const compact = family.includes("small")
  const imgPath = hasImage() ? imagePath() : null

  Widget.present(
    <WallpaperView imgPath={imgPath} compact={compact} />,
    { policy: "after", date: new Date(now + intervalMs) },
  )
}

function WallpaperView(props: { imgPath: string | null; compact: boolean }) {
  const { imgPath, compact } = props
  return (
    <ZStack
      frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
      alignment="bottomTrailing"
      widgetBackground="#141416"
    >
      {imgPath ? (
        <Image
          filePath={imgPath}
          resizable
          scaleToFill
          frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
        />
      ) : (
        <VStack
          alignment="center"
          spacing={6}
          frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
        >
          <Image systemName="photo.on.rectangle.angled" foregroundStyle="rgba(255,255,255,0.7)" frame={{ width: 30, height: 30 }} />
          <Text font={12} foregroundStyle="white">点右下角 ACG 刷新</Text>
          <Text font={10} foregroundStyle="rgba(255,255,255,0.6)">正在抓取二次元壁纸…</Text>
        </VStack>
      )}

      <Button
        title="ACG"
        systemImage="arrow.clockwise"
        intent={RefreshWallpaperIntent(undefined)}
        buttonStyle="borderedProminent"
        buttonBorderShape="capsule"
        tint="#FF6B9D"
        controlSize={compact ? "small" : "regular"}
        padding={{ trailing: compact ? 10 : 13, bottom: compact ? 9 : 11 }}
      />
    </ZStack>
  )
}

void run()
