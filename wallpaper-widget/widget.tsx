import { Button, HStack, Image, Text, VStack, Widget, ZStack } from "scripting"
import { RefreshWallpaperIntent } from "./app_intents"
import { getSettings } from "./services/settings"
import { fetchImageById, fetchRandomImageData } from "./services/source"
import { getMeta, hasImage, imagePath, saveImage, setMeta } from "./services/cache"

/**
 * 小组件渲染策略：
 *  - 优先同步读本地缓存文件，直接 filePath 渲染（绝不卡在 AsyncImage）。
 *  - 只有缓存缺失 / 来源变化 / 超过刷新间隔时才抓新图；抓失败退回旧缓存或占位图。
 *  - 右下角 ACG 渐变角标 = 刷新按钮，走 AppIntent 在 App 进程抓图写缓存后 reload。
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

/** ACG 渐变角标（兼作刷新按钮）：粉→紫渐变胶囊，白字 ACG + 刷新箭头 */
function AcgBadge(props: { compact: boolean }) {
  const pad = props.compact ? 7 : 9
  return (
    <Button intent={RefreshWallpaperIntent(undefined)} buttonStyle="plain">
      <HStack
        spacing={3}
        alignment="center"
        padding={{ horizontal: pad, vertical: 4 }}
        background={{
          gradient: [
            { color: "#FF6B9D", location: 0 },
            { color: "#C9A0FF", location: 1 },
          ],
          startPoint: { x: 0, y: 0 },
          endPoint: { x: 1, y: 1 },
        }}
        clipShape="capsule"
        shadow={{ color: "rgba(0,0,0,0.35)", radius: 3, x: 0, y: 1 }}
      >
        <Text font={10} fontWeight="bold" foregroundStyle="white">ACG</Text>
        <Image systemName="arrow.clockwise" foregroundStyle="white" frame={{ width: 9, height: 9 }} />
      </HStack>
    </Button>
  )
}

function WallpaperView(props: { imgPath: string | null; compact: boolean }) {
  const { imgPath, compact } = props
  return (
    <ZStack frame={{ maxWidth: "infinity", maxHeight: "infinity" }} widgetBackground="#141416">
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

      <VStack
        frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "bottomTrailing" }}
        padding={{ horizontal: compact ? 9 : 12, bottom: compact ? 8 : 10 }}
      >
        <AcgBadge compact={compact} />
      </VStack>
    </ZStack>
  )
}

void run()
