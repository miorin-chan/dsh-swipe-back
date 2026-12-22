import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byLabel, chatNode, fixtureText, pointerAway, sendDraft, type Page, type Pilot, type SceneContext } from '@miorin/dsh-plugin-shots'

const frame = 'document.querySelector("[data-sidebar-drawer]")'
const drawer = 'document.querySelector(\'[data-shortcut-modal="sidebar"]\')'
const composer = 'document.querySelector(\'[contenteditable="true"]\')'

// CDP touch dispatch drives the actual Chromium touch input path. This is a mobile
// Web viewport, not evidence of Safari's system back gesture or the iOS PWA shell.
async function swipe(page: Page, xs: readonly number[], y: number) {
  assert.ok(xs.length > 1)
  try {
    for (const [i, x] of xs.entries()) {
      await page.session.send('Input.dispatchTouchEvent', {
        type: i === 0 ? 'touchStart' : 'touchMove', touchPoints: [{ x, y, id: 1 }],
      })
    }
  } finally {
    await page.session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
}

async function openDrawer(page: Page, { locale, pick }: SceneContext) {
  const { title: fixtureTitle, reply: fixtureReply } = fixtureText(locale)
  const prompt = pick('核对界面。', 'Check the interface.')
  await page.waitFor(`Boolean(${frame})`)
  // The driver navigates from an existing about:blank document. Remove that
  // history entry and reload so the plugin starts in a real no-history tab.
  if (await page.eval('history.length') !== 1) {
    await page.session.send('Page.resetNavigationHistory')
    await page.reload()
    await page.waitFor(`Boolean(${frame})`)
  }
  const initial = await page.eval(`({ width: innerWidth, history: history.length, collapsed: (${frame})?.hasAttribute('data-sidebar-collapsed') })`)
  assert.deepEqual(initial, { width: 390, history: 1, collapsed: true })
  if (!(await page.eval(`Boolean(${chatNode(fixtureReply)})`))) {
    await sendDraft(page, prompt)
    await page.waitFor(`Boolean(${chatNode(fixtureReply)}) && !(${byLabel(pick('停止', 'Stop'))}) && document.body.innerText.includes(${JSON.stringify(fixtureTitle)})`)
    await page.eval('document.activeElement instanceof HTMLElement && document.activeElement.blur()')
    await pointerAway(page)
  }
  await swipe(page, [6, 28, 62, 102], 325)
  return await page.waitFor(`(() => {
    const frame = ${frame};
    const drawer = ${drawer};
    if (!frame || frame.hasAttribute('data-sidebar-collapsed') || !drawer || !drawer.getClientRects().length) return false;
    if (!drawer.innerText.includes(${JSON.stringify(fixtureTitle)})) return false;
    return { expanded: true, modal: drawer.getAttribute('aria-modal'),
      sidebar: drawer.innerText.split(String.fromCharCode(10)).map(text => text.trim()).filter(Boolean).slice(0, 12), historyLength: history.length };
  })()`)
}

const pilot: Pilot = {
  viewport: { width: 390, height: 844, mobile: true, deviceScaleFactor: 2 },
  locales: ['zh', 'en'],
  async seed({ home }, { pick }) {
    const patch = join(home, 'profiles/web/cordis.patch.yml')
    await writeFile(patch, (await readFile(patch, 'utf8')).replace('name: Fixture model', `name: ${pick('演示模型', 'Demo model')}`))
  },
  scenes: [{
    id: 'main',
    async capture(page, context) {
      const witness = await openDrawer(page, context)
      return { finder: 'document.documentElement', padding: 0, witness }
    },
  }, {
    id: 'dismiss',
    async capture(page, context) {
      // The main scene may already have opened the drawer. A standalone dismiss
      // scene reaches the same state with the real edge gesture before swiping left.
      const isOpen = await page.eval(`Boolean((${drawer})?.getClientRects().length) && !(${frame})?.hasAttribute('data-sidebar-collapsed')`)
      if (!isOpen) await openDrawer(page, context)
      await swipe(page, [155, 134, 100, 61], 325)
      const witness = await page.waitFor(`(() => {
        const frame = ${frame};
        const composer = ${composer};
        if (!frame?.hasAttribute('data-sidebar-collapsed') || !composer?.getClientRects().length) return false;
        return { expanded: false, composerVisible: true };
      })()`)
      return { finder: 'document.documentElement', padding: 0, witness }
    },
  }],
}

export default pilot
