import {
  Button, HStack, List, Navigation, NavigationStack, Script, Section, Spacer, Text, TextField, Toggle, VStack, Widget, useState,
} from "scripting"
import { DEFAULT_SETTINGS, getSettings, setSettings } from "./services/settings"
import type { WidgetSettings } from "./services/settings"
import { fetchImageById, fetchRandomImageData } from "./services/source"
import { getMeta, hasImage, saveImage, setMeta } from "./services/cache"

const ACCENT = "#FF6B9D"

function reloadWidgets() {
  try { Widget.reloadAll() } catch { /* ignore */ }
}

async function grabNewImage(settings: WidgetSettings): Promise<string> {
  try {
    const targetId = settings.mode === "id" && settings.imageId ? settings.imageId : "random"
    const result =
      settings.mode === "id" && settings.imageId
        ? await fetchImageById(parseInt(settings.imageId, 10))
        : await fetchRandomImageData()
    if (result) {
      saveImage(result.data)
      setMeta({ id: targetId, url: result.url, fetchedAt: Date.now() })
      return "已换新图"
    }
  } catch {
    /* ignore */
  }
  return "抓图失败，请检查网络"
}

function App() {
  const initial = getSettings()
  const [reloadMinutes, setReloadMinutes] = useState(String(initial.reloadMinutes))
  const [idMode, setIdMode] = useState(initial.mode === "id")
  const [imageId, setImageId] = useState(initial.imageId)
  const [status, setStatus] = useState("")

  function currentSettings(): WidgetSettings {
    const minutes = Number(reloadMinutes)
    return {
      reloadMinutes: Number.isFinite(minutes)
        ? Math.max(5, Math.min(1440, Math.round(minutes)))
        : DEFAULT_SETTINGS.reloadMinutes,
      mode: idMode ? "id" : "random",
      imageId: imageId.trim(),
    }
  }

  async function onSave() {
    setSettings(currentSettings())
    reloadWidgets()
    await Dialog.alert({ title: "已保存", message: "配置已保存，小组件会按设定间隔自动刷新换图。" })
  }

  async function onGrab() {
    setStatus("抓图中…")
    const msg = await grabNewImage(currentSettings())
    setStatus(msg)
    reloadWidgets()
  }

  const meta = getMeta()
  const cached = hasImage()

  return (
    <NavigationStack>
      <List
        navigationTitle="ACG 壁纸小组件"
        navigationBarTitleDisplayMode="inline"
        toolbar={{ topBarTrailing: <Button title="保存" action={onSave} tint={ACCENT} /> }}
      >
        <Section header={<Text>🎨 图片来源</Text>} footer={
          <Text>随机模式从 loliapi 二次元图库随机取图；指定 ID 则固定显示该编号的图。</Text>
        }>
          <Toggle title="指定图片 ID" value={idMode} onChanged={setIdMode} />
          {idMode ? (
            <TextField title="图片 ID" value={imageId} onChanged={setImageId} prompt="例如 123" />
          ) : null}
        </Section>

        <Section header={<Text>🔄 刷新</Text>} footer={
          <Text>iOS 小组件刷新非精确到分钟，系统会在间隔附近自行调度；点小组件右下角 ACG 角标可立即换图。</Text>
        }>
          <TextField title="刷新间隔（分钟）" value={reloadMinutes} onChanged={setReloadMinutes} prompt="30" />
          <Button title="立即换一张" action={onGrab} tint={ACCENT} />
          {status ? <Text font={12} foregroundStyle="secondaryLabel">{status}</Text> : null}
        </Section>

        <Section header={<Text>🖼 预览</Text>} footer={
          <Text>应用内预览只是近似效果，最终以主屏幕实际渲染为准。</Text>
        }>
          <HStack spacing={8}>
            <Button title="小号" action={() => { void Widget.preview({ family: "systemSmall" }) }} />
            <Button title="中号" action={() => { void Widget.preview({ family: "systemMedium" }) }} />
            <Button title="大号" action={() => { void Widget.preview({ family: "systemLarge" }) }} />
          </HStack>
        </Section>

        <Section footer={<Text>图片版权归原作者所有，仅供个人桌面使用。</Text>}>
          <VStack alignment="leading" spacing={2}>
            <Text font={12} foregroundStyle="secondaryLabel">WallpaperWidget · ACG 壁纸小组件 v3.0.0</Text>
            <Text font={11} foregroundStyle="tertiaryLabel">
              当前：{idMode ? `指定 ID ${imageId.trim() || "未填"}` : "随机"} · {Math.max(5, Math.round(Number(reloadMinutes) || DEFAULT_SETTINGS.reloadMinutes))} 分钟刷新 · {cached ? "已有缓存" : "暂无缓存"}
            </Text>
            {meta && meta.url ? (
              <Text font={10} foregroundStyle="quaternaryLabel" lineLimit={2}>{meta.url}</Text>
            ) : null}
          </VStack>
          <Spacer minLength={4} />
        </Section>
      </List>
    </NavigationStack>
  )
}

async function main() {
  await Navigation.present({ element: <App /> })
}

void main().catch(async (e) => {
  await Dialog.alert({ title: "出错了", message: String(e) })
}).finally(Script.exit)
