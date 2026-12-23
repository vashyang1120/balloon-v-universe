// Node 24 and Playwright. Run node play-first/test8.cjs for both games,
// or pass m (MG-01) / v (MG-02). CHROME overrides the bundled browser.
// PF_URL points to an isolated Test 8 worker. This test creates dummy records.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')

async function test(volley) {
  const url = process.env.PF_URL && new URL(process.env.PF_URL)
  if (url)
    assert(
      ['localhost', '127.0.0.1'].includes(url.hostname) ||
        /^https:\/\/balloon-v-playfirst-test8\.[\w-]+\.workers\.dev$/.test(
          url.origin,
        ),
      'Only use an isolated test origin',
    )
  const name = 'QA' + randomBytes(3).toString('hex')
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--disable-gpu'],
  })
  let app
  try {
    if (!url) {
      const { serve } = await import(
        '../labs/play-first/backend-test1/server.mjs'
      )
      app = await serve(':memory:', { uiRoot: __dirname })
    }
    const errors = []
    async function fresh(i) {
      const p = await b.newPage({
        viewport:
          i === 1 ? { width: 1024, height: 768 } : { width: 390, height: 844 },
        hasTouch: true,
      })
      p.on('pageerror', (e) => {
        errors.push(e.message)
        console.log('error', e.message)
      })
      p.on('response', async (r) => {
        if (!r.ok() || r.url().includes('/v2/'))
          console.log(
            i,
            r.url().split('/').pop(),
            r.status(),
            r.ok() ? '' : (await r.text().catch(() => '')).slice(0, 70),
          )
      })
      // Local response only. Advance the original simulation and serve without injecting scores.
      await p.route('**/main.js*', async (r) => {
        const d = await r.fetch()
        await r.fulfill({
          response: d,
          body: (await d.text()).replace(
            'function frame(now) {',
            `window.advanceTest8=()=>{
 for(let n=0;n<30000 && game.state!==STATE.GAME_OVER;n++){if(game.state===STATE.SERVE_READY&&game.server==='left')playerServe();fixedUpdate(STEP)}
 return mgState().state
 };function frame(now) {`,
          ),
        })
      })
      p.setDefaultTimeout(14000)
      const tap = (x) => p.getByText(x, { exact: true }).first().tap(),
        css = (x) => p.locator(x).first().tap()
      await p.goto((url?.origin || app.url) + '/play-first/')
      const view = async (x) => {
        await p.locator(x).first().waitFor({ timeout: 45000 })
        const bad = await p.evaluate(() =>
          [...document.querySelectorAll('button,input,.me')]
            .filter((e) => {
              let r = e.getBoundingClientRect()
              return (
                r.bottom > innerHeight + 1 ||
                r.right > innerWidth + 1 ||
                r.top < 0 ||
                r.left < 0
              )
            })
            .map((e) => e.textContent.slice(0, 25)),
        )
        assert.deepEqual(
          bad,
          [],
          'Overflow ' + i + ' ' + x + ' ' + bad.join(','),
        )
      }
      await view('.card')
      if (i !== 1) await p.setViewportSize({ width: 844, height: 390 })
      async function play(v, m, rival) {
        await tap(v ? '氣球排球' : '氣球打地鼠')
        await view('.choices .' + m)
        await css('.choices .' + m)
        if (v && m === 'classic') await css('.rivals .' + rival)
        if (v) {
          await p.waitForFunction(
            () =>
              document.querySelector('iframe')?.contentWindow.mgState?.()
                .state === 'SERVE_READY',
            undefined,
            { timeout: 30000 },
          )
          assert.equal(
            await p.frames()[1].evaluate(() => advanceTest8()),
            'GAME_OVER',
          )
        } else {
          await p.waitForFunction(
            () =>
              document.querySelector('iframe')?.contentWindow.miniSession
                ?.state === 'playing',
          )
          await p.waitForTimeout(2500)
          for (let j = 0; j < 5; j++) await p.touchscreen.tap(264 + 80 * j, 243)
        }
      }
      return { p, tap, css, view, play }
    }
    const [x, y] = await Promise.all([fresh(1), fresh(2)])
    const game = volley
    await x.p.route('**/finish', (r) => r.abort(), { times: 1 })
    await Promise.all([
      x.play(game, 'happy'),
      y.play(game, 'classic', 'orange_king'),
    ])
    await x.view('[data-page=retry]')
    await x.tap('再試一次')
    await x.view('[data-page=result]')
    await x.tap('第一次玩')
    await x.p.fill('input', name)
    await x.css('.pick')
    await x.tap('保存成績')
    await x.view('.me')
    await x.css('.tabs .classic')
    await x.view('.empty button')
    await x.css('.tabs .happy')
    await x.view('.me')
    await x.tap('選其他遊戲')
    await x.tap('⚙ 工作人員')
    await y.view('[data-page=result]')
    await y.tap('玩過了')
    await y.p.fill('input', name)
    await y.css('.pick')
    let pair, proof
    y.p.on('dialog', async (d) => {
      if (!pair) {
        pair = d.defaultValue()
        await d.accept()
        return
      }
      x.p.on('dialog', async (q) => {
        if (!proof && q.defaultValue()) {
          proof = q.defaultValue()
          await q.accept()
          await d.accept(proof)
        } else await q.accept(pair)
      })
      await x.tap('授權其他裝置')
    })
    await y.tap('找回玩家')
    await y.view('.me')
    assert.match(await y.p.locator('.me').innerText(), new RegExp(name))
    if (volley) assert.match(await y.p.locator('.me').innerText(), /橘子王/)
    await y.css('.tabs .happy')
    await y.view('.dual[data-mode=happy] .me')
    if (volley) assert.match(await y.p.locator('.me').innerText(), /蠍子怪/)
    await y.p.reload()
    await y.view('.dual[data-mode=classic] .me')
    await y.p.route('**/nextPlayer', (r) => r.abort(), { times: 1 })
    await y.tap('換人玩')
    await y.tap('再試一次')
    await y.view('.card')
    assert.equal(await y.p.evaluate(() => backend.active()), false)
    assert.deepEqual(errors, [])
    console.log(volley ? 'MG-02 PASS' : 'MG-01 PASS')
  } finally {
    await b.close()
    await app?.close()
  }
}
;(async () => {
  const arg = process.argv[2]
  assert(!arg || ['m', 'v'].includes(arg))
  if (arg !== 'v') await test(false)
  if (arg !== 'm') await test(true)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
