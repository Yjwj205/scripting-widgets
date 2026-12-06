/**
 * widget.tsx — 网络电子宠物
 *
 * 平时：显示宠物心情
 * 被戳：宠物转圈 / 吃东西 / 思考，同时测延迟
 *       动作结束 → 状态更新
 */
import {
  Button, HStack, Spacer, Text, VStack, Widget,
} from 'scripting'
import {
  ACTIONS, ActionType, actionFrame, ago, bondInfo, collect,
  currentAction, fmtDelay, fmtSpeed, load, MOOD, moodOf, offline, save,
} from './pet'
import { TapPetIntent } from './app_intents'

function dotColor(delay: number | null, active: boolean): string {
  if (!active) return 'quaternaryLabel'
  if (delay == null) return 'tertiaryLabel'
  if (delay < 120) return 'systemGreen'
  if (delay < 300) return 'systemYellow'
  return 'systemRed'
}

/** 动作画面：宠物本体 + 动作符号，每 320ms 换一帧 */
function ActionView(props: { type: ActionType; at: number }) {
  const a = ACTIONS[props.type]
  const f = actionFrame(props.at)
  const small = Widget.family === 'systemSmall'

  return (
    <VStack
      spacing={4}
      frame={{ maxWidth: 'infinity', maxHeight: 'infinity' }}
    >
      <HStack spacing={2}>
        <Text font={small ? 34 : 40}>{a.main[f]}</Text>
        <Text font={small ? 18 : 22}>{a.sub[f]}</Text>
      </HStack>
      <Text font={11} foregroundStyle="secondaryLabel">{a.label}</Text>
      {!small && Widget.family !== 'accessoryRectangular'
        ? <Text font={10} foregroundStyle="tertiaryLabel">正在问 Surge…</Text>
        : null}
    </VStack>
  )
}

function PetView(props: { data: any; meta: any; level: number }) {
  const { data, meta, level } = props

  if (Widget.family === 'accessoryCircular') {
    return (
      <VStack spacing={0}>
        <Text font={22}>{meta.emoji}</Text>
      </VStack>
    )
  }

  if (Widget.family === 'accessoryRectangular' || Widget.family === 'accessoryInline') {
    return (
      <HStack spacing={4}>
        <Text font={16}>{meta.emoji}</Text>
        <Text font={12} fontWeight="semibold">{meta.label}</Text>
        <Text font={10} foregroundStyle="secondaryLabel">{fmtDelay(data.delay)}</Text>
      </HStack>
    )
  }

  if (Widget.family === 'systemSmall') {
    return (
      <VStack
        spacing={2}
        padding={8}
        frame={{ maxWidth: 'infinity', maxHeight: 'infinity' }}
      >
        <Text font={44}>{meta.emoji}</Text>
        <Text font={12} fontWeight="semibold" foregroundStyle={meta.color}>
          {meta.label}
        </Text>
        <Text font={10} foregroundStyle="secondaryLabel">
          {fmtDelay(data.delay)} · {fmtSpeed(data.down)}
        </Text>
      </VStack>
    )
  }

  return (
    <VStack
      alignment="leading"
      spacing={6}
      padding={{ leading: true, trailing: true, top: true, bottom: true }}
      frame={{ maxWidth: 'infinity', maxHeight: 'infinity' }}
    >
      <HStack spacing={10}>
        <Text font={42}>{meta.emoji}</Text>
        <VStack alignment="leading" spacing={1}>
          <Text font={14} fontWeight="bold">{data.policy}</Text>
          <Text font={11} foregroundStyle={meta.color}>
            {meta.label} · {fmtDelay(data.delay)}
          </Text>
          <Text font={10} foregroundStyle="secondaryLabel">
            {String(data.mode).toUpperCase()} · {data.conns} 连接 · Lv.{level}
          </Text>
        </VStack>
        <Spacer />
        <VStack alignment="trailing" spacing={1}>
          <Text font={17} fontWeight="bold">{fmtSpeed(data.down)}</Text>
          <Text font={10} foregroundStyle="secondaryLabel">
            ↓ {fmtSpeed(data.up)} ↑
          </Text>
        </VStack>
      </HStack>

      <Spacer />

      <HStack spacing={5}>
        {data.lines.map((l: any) => (
          <Text
            font={13}
            foregroundStyle={dotColor(l.delay, l.name === data.policy)}
          >●</Text>
        ))}
        <Text font={10} foregroundStyle="secondaryLabel">
          {data.ok ? ago(data.at) + '体检' : data.error || '离线'}
        </Text>
        <Spacer />
        <Text font={10} foregroundStyle="secondaryLabel">戳我一下</Text>
      </HStack>
    </VStack>
  )
}

async function main() {
  // 1. 正在做动作：显示动作帧，320ms 后自己刷下一帧
  const act = currentAction()
  if (act) {
    Widget.present(
      <Button intent={TapPetIntent(undefined)} buttonStyle="plain">
        <ActionView type={act.type} at={act.at} />
      </Button>,
      { policy: 'after', date: new Date(Date.now() + 320) }
    )
    return
  }

  // 2. 正常状态
  let data = load()
  if (!data) {
    try {
      data = await collect()
      save(data)
    } catch (e) {
      data = offline(String(e))
    }
  }

  const mood = moodOf(data)
  const meta = MOOD[mood]
  const b = bondInfo()

  Widget.present(
    <Button intent={TapPetIntent(undefined)} buttonStyle="plain">
      <PetView data={data} meta={meta} level={b.level} />
    </Button>,
    { policy: 'after', date: new Date(Date.now() + 15 * 60 * 1000) }
  )
}

void main()
