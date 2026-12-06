/**
 * pet.ts — 网络电子宠物 · 数据层
 *
 * 宠物吃什么：Surge 的实时速度和连接，点击时再测一次延迟。
 * 点击它：随机做一个动作（转圈 / 吃东西 / 思考）→ 更新状态。
 */
import { Storage } from 'scripting'

export const API = 'http://127.0.0.1:6171'
export const KEY = '35838'
export const GROUP = '自建合集'

/** 底部的三个红绿灯，按你的实际节点改 */
export const LINES = [
  '荃湾-Snell-v6',
  '云悠香港荃湾-HY2',
  'HKS-AnyTLS',
]

export const CACHE_KEY = 'pet_data_v1'
export const ACTION_KEY = 'pet_action_v1'
export const ACTION_IDX = 'pet_action_idx'
export const BOND_KEY = 'pet_bond_total'

export interface LineStatus {
  name: string
  delay: number | null
}

export interface PetData {
  at: number
  ok: boolean
  mode: string
  policy: string
  down: number
  up: number
  conns: number
  delay: number | null
  lines: LineStatus[]
  error?: string
}

export type Mood = 'happy' | 'ok' | 'tired' | 'sick' | 'sleep' | 'dead'
export type ActionType = 'spin' | 'eat' | 'think'

export const MOOD = {
  happy: { emoji: '🐹', label: '精神抖擞', color: 'systemGreen' },
  ok:    { emoji: '🐱', label: '还算安稳', color: 'systemGreen' },
  tired: { emoji: '🐢', label: '有点喘',   color: 'systemOrange' },
  sick:  { emoji: '🦥', label: '不太舒服', color: 'systemRed' },
  sleep: { emoji: '😴', label: '睡着了',   color: 'secondaryLabel' },
  dead:  { emoji: '🫠', label: '找不到 Surge', color: 'systemRed' },
} as const

/** 三种动作，每种 4 帧，轮播看起来就像在动 */
export const ACTIONS: Record<ActionType, {
  main: string[]; sub: string[]; label: string
}> = {
  spin:  { main: ['🐹', '🐹', '🙃', '🐹'], sub: ['🌀', '💫', '🌀', '💫'], label: '转圈中…' },
  eat:   { main: ['🐹', '🐹', '😋', '🐹'], sub: ['🍎', '🍎', '🍽️', '🍎'], label: '吃东西…' },
  think: { main: ['🐹', '🐹', '🐹', '🐹'], sub: ['💭', '💭', '💡', '💭'], label: '思考中…' },
}

export const sleep = (ms: number) =>
  new Promise<void>(resolve => setTimeout(() => resolve(), ms))

/** Surge HTTP API */
async function get(path: string): Promise<any> {
  const res = await fetch(API + path, {
    headers: { 'x-key': KEY },
    allowInsecureRequest: true,
    timeout: 8,
  } as any)
  if (!res.ok) throw new Error('HTTP ' + res.status)
  return await res.json()
}

function listOf(v: any): any[] {
  if (Array.isArray(v)) return v
  if (v && Array.isArray(v.requests)) return v.requests
  return []
}

function num(v: any): number {
  return typeof v === 'number' && isFinite(v) ? v : 0
}

/**
 * 主动测一次延迟。
 * Surge 返回形如：
 *   {"云悠香港荃湾-HY2":{"receive":74,"available":1,"round-one-total":76}}
 * receive 就是毫秒；available=0 表示不可用。
 */
export async function testDelay(policy: string): Promise<number | null> {
  try {
    const res = await fetch(API + '/v1/policies/test', {
      method: 'POST',
      headers: { 'x-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        policy_names: [policy],
        url: 'http://www.gstatic.com/generate_204',
      }),
      allowInsecureRequest: true,
      timeout: 15,
    } as any)
    if (!res.ok) return null
    const j = await res.json()
    const r = j && j[policy]
    if (!r) return null
    if (r.available === 0) return null
    if (typeof r.receive === 'number') return r.receive
    if (typeof r['round-one-total'] === 'number') return r['round-one-total']
    return null
  } catch (e) {
    return null
  }
}

/** 采集一次状态。delay 为空时保留旧值或显示 -- */
export async function collect(delay: number | null = null): Promise<PetData> {
  const [outbound, sel, speed, active] = await Promise.all([
    get('/v1/outbound').catch(() => ({ mode: '?' })),
    get('/v1/policy_groups/select?group_name=' + encodeURIComponent(GROUP))
      .catch(() => ({ policy: '—' })),
    get('/v1/traffic/speed').catch(() => ({})),
    get('/v1/requests/active').catch(() => []),
  ])

  const policy = typeof sel?.policy === 'string' ? sel.policy : '—'
  const lines: LineStatus[] = LINES.map(name => ({
    name,
    delay: name === policy ? delay : null,
  }))

  return {
    at: Date.now(),
    ok: true,
    mode: typeof outbound?.mode === 'string' ? outbound.mode : '?',
    policy,
    down: num(speed?.in),
    up: num(speed?.out),
    conns: listOf(active).length,
    delay,
    lines,
  }
}

export function offline(error: string): PetData {
  return {
    at: Date.now(), ok: false, mode: '?', policy: '—',
    down: 0, up: 0, conns: 0, delay: null,
    lines: LINES.map(name => ({ name, delay: null })),
    error,
  }
}

/** 缓存 */
export function save(data: PetData) {
  Storage.set(CACHE_KEY, data)
}
export function load(): PetData | null {
  return Storage.get<PetData>(CACHE_KEY) ?? null
}

/* ---------------- 动作 ---------------- */

export function beginAction(type: ActionType) {
  Storage.set(ACTION_KEY, { type, at: Date.now() })
}

export function currentAction(): { type: ActionType; at: number } | null {
  const a = Storage.get<any>(ACTION_KEY)
  if (!a || !a.type || !a.at) return null
  if (Date.now() - a.at > 8000) return null
  return a
}

export function endAction() {
  Storage.set(ACTION_KEY, { type: '', at: 0 })
}

/** 轮换：转圈 → 吃东西 → 思考 → … */
export function nextAction(): ActionType {
  const i = (Storage.get<number>(ACTION_IDX) ?? -1) + 1
  Storage.set(ACTION_IDX, i)
  const list: ActionType[] = ['spin', 'eat', 'think']
  return list[i % list.length]
}

/** 动作的第几帧（每 320ms 换一帧） */
export function actionFrame(at: number): number {
  return Math.floor((Date.now() - at) / 320) % 4
}

/* ---------------- 养成 ---------------- */

export function bond(): { total: number; level: number } {
  const total = (Storage.get<number>(BOND_KEY) ?? 0) + 1
  Storage.set(BOND_KEY, total)
  return { total, level: Math.floor(total / 10) + 1 }
}

export function bondInfo(): { total: number; level: number } {
  const total = Storage.get<number>(BOND_KEY) ?? 0
  return { total, level: Math.floor(total / 10) + 1 }
}

/* ---------------- 心情 ---------------- */

export function moodOf(d: PetData | null): Mood {
  if (!d || !d.ok) return 'dead'
  if (d.delay == null) {
    if (d.conns === 0 && d.down === 0 && d.up === 0) return 'sleep'
    return 'ok'
  }
  if (d.delay < 120) return 'happy'
  if (d.delay < 300) return 'ok'
  if (d.delay < 600) return 'tired'
  return 'sick'
}

export function fmtSpeed(v: number): string {
  if (v < 1024) return v.toFixed(0) + 'B/s'
  if (v < 1024 * 1024) return (v / 1024).toFixed(0) + 'K/s'
  return (v / 1024 / 1024).toFixed(1) + 'M/s'
}

export function fmtDelay(v: number | null): string {
  return v == null ? '--' : Math.round(v) + 'ms'
}

export function ago(t: number): string {
  const s = Math.floor((Date.now() - t) / 1000)
  if (s < 60) return s + ' 秒前'
  if (s < 3600) return Math.floor(s / 60) + ' 分钟前'
  return Math.floor(s / 3600) + ' 小时前'
}
