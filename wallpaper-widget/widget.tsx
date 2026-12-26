import { Button, HStack, Image, Spacer, Text, VStack, Widget, ZStack } from "scripting"
import { RefreshWallpaperIntent } from "./app_intents"
import { getSettings } from "./services/settings"
import { fetchFixedImageData, fetchRandomImageData } from "./services/source"
import { getMeta, hasImage, imagePath, saveImage, setMeta } from "./services/cache"

/**
 * 小组件渲染策略：
 *  - 优先同步读本地缓存文件，直接 filePath 渲染（绝不卡在 AsyncImage）。
 *  - 只有缓存缺失 / 超过刷新间隔时才去抓新图；抓失败就退回旧缓存或占位图，
 *    保证 Widget.present 永远能给出东西。
 *  - 点右下角刷新按钮走 AppIntent：在 App 进程里抓图写缓存后 reload，
 *    网络不占小组件扩展的时间预算。
 */
async function run() {
  const settings = getSettings()
  const family = String(Widget.family || "systemMedium").toLowerCase()
  const now = Date.now()
  const minutes = Math.max(5, settings.reloadMinutes || 30)
  const intervalMs = minutes * 60_000

  const meta = getMeta()

  let needFetch = false
  if (settings.mode === "fixed" && settings.fixedUrl) {
    needFetch = !hasImage() || !meta || meta.url !== settings.fixedUrl
  } else {
    needFetch = !hasImage() || !meta || now - meta.fetchedAt > intervalMs
  }

  if (needFetch) {
    try {
      const result =
        settings.mode === "fixed" && settings.fixedUrl
          ? await fetchFixedImageData(settings.fixedUrl)
          : await fetchRandomImageData()
      if (result) {
        saveImage(result.data)
        setMeta({ url: result.url, fetchedAt: now })
      }
    } catch {
      /* 抓图失败，沿用旧缓存 */
    }
  }

  const compact = family.includes("small")
  const imgPath = hasImage() ? imagePath() : null

  Widget.present(
    <WallpaperView
      imgPath={imgPath}
      showLabel={settings.showLabel}
      compact={compact}
      fixedMode={settings.mode === "fixed"}
    />,
    { policy: "after", date: new Date(now + intervalMs) },
  )
}

function WallpaperView(props: {
  imgPath: string | null
  showLabel: boolean
  compact: boolean
  fixedMode: boolean
}) {
  const { imgPath, showLabel, compact } = props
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
          <Image systemName="photo.on.rectangle.angled" foregroundStyle="white" frame={{ width: 30, height: 30 }} />
          <Text font={12} foregroundStyle="white">点右下角刷新</Text>
          <Text font={10} foregroundStyle="rgba(255,255,255,0.6)">正在抓取 ACG 壁纸…</Text>
        </VStack>
      )}

      <VStack
        frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "bottomLeading" }}
        padding={{ horizontal: compact ? 9 : 12, bottom: compact ? 8 : 10 }}
      >
        <HStack alignment="center" spacing={8} frame={{ maxWidth: "infinity" }}>
          {showLabel ? (
            <HStack
              spacing={4}
              alignment="center"
              padding={{ horizontal: 8, vertical: 4 }}
              widgetBackground="rgba(0,0,0,0.42)"
              clipShape="capsule"
            >
              <Text font={10}>🎨</Text>
              <Text font={10} fontWeight="semibold" foregroundStyle="white">ACG</Text>
            </HStack>
          ) : null}
          <Spacer minLength={2} />
          <Button intent={RefreshWallpaperIntent(undefined)} buttonStyle="plain">
            <HStack
              spacing={4}
              alignment="center"
              padding={{ horizontal: 8, vertical: 4 }}
              widgetBackground="rgba(0,0,0,0.42)"
              clipShape="capsule"
            >
              <Image systemName="arrow.clockwise" foregroundStyle="white" frame={{ width: 12, height: 12 }} />
            </HStack>
          </Button>
        </HStack>
      </VStack>
    </ZStack>
  )
}

void run()
