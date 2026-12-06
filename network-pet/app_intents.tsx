/**
 * app_intents.tsx — 戳宠物
 *
 *  1. 挑一个动作（转圈 / 吃东西 / 思考），立刻显示
 *  2. 同时向 Surge 测当前节点的延迟
 *  3. 播 4 帧动作，每帧主动刷新一次
 *  4. 动作结束，写入新状态，宠物变心情
 */
import {
  AppIntentManager, AppIntentProtocol, Widget,
} from 'scripting'
import {
  beginAction, bond, collect, endAction, load, nextAction,
  offline, save, sleep, testDelay,
} from './pet'

export const TapPetIntent = AppIntentManager.register({
  name: 'TapPetIntent',
  protocol: AppIntentProtocol.AppIntent,
  perform: async () => {
    // 0. 没缓存就先取一次，至少知道当前节点是谁
    let prev = load()
    if (!prev) {
      try {
        prev = await collect()
        save(prev)
      } catch (e) {
        prev = offline(String(e))
      }
    }

    // 1. 开始动作
    const type = nextAction()
    beginAction(type)
    Widget.reloadAll()
    await sleep(100)

    // 2. 并行测延迟
    const policy = prev && prev.policy && prev.policy !== '—' ? prev.policy : ''
    const delayPromise = policy ? testDelay(policy) : Promise.resolve(null)

    // 3. 推 4 帧，每帧 320ms
    for (let i = 0; i < 4; i++) {
      await sleep(320)
      Widget.reloadAll()
    }

    // 4. 取测速结果，更新状态
    const delay = await delayPromise
    try {
      save(await collect(delay))
    } catch (e) {
      save(offline(String(e)))
    }

    // 5. 互动 +1，收工
    bond()
    endAction()
    Widget.reloadAll()
  },
})
