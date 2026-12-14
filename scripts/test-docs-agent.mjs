import assert from 'node:assert/strict'
import test from 'node:test'
import { articleTitle, docsAgentEnabled, studioFrame } from '../.vitepress/theme/docs-agent.mjs'

test('only public static articles supply a label', () => {
  const guide = '/docs/zh-CN/getting-started/quickstart'
  assert.equal(articleTitle(guide, ' 快速入门 '), '快速入门')
  for (const path of ['/docs/', '/docs/_sandbox/x', '/docs/a/../b', '/docs/a//b', '/docs/a%2Fb',
    '/docs/a?secret=abc', '/docs/a#form', '/docs/a\\b', '/other/page', '/docs/' + 'a'.repeat(507)]) {
    assert.equal(articleTitle(path, 'Guide'), '')
  }
  for (const title of [' ', null, '\nGuide', 'a'.repeat(161)]) assert.equal(articleTitle(guide, title), '')
})

test('only fixed same-origin destinations are supported', () => {
  assert.equal(studioFrame('zh-CN'), '/zh-CN/studio/agent?general=1&embed=docs')
  for (const locale of ['en', 'ja', 'ko', '//example.invalid/', '?id=1']) {
    assert.equal(studioFrame(locale), '/studio/agent?general=1&embed=docs')
  }
})

test('the feature probe sends no credentials or referrer and fails closed', async t => {
  let reply = Response.json({ enabled: true })
  const fetcher = t.mock.method(globalThis, 'fetch', async () => reply)
  const controller = new AbortController()
  const { signal } = controller
  assert.equal(await docsAgentEnabled(signal), true)
  assert.deepEqual(fetcher.mock.calls[0].arguments, ['/lab/api/general-agent/docs-config', {
    method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal,
  }])
  for (reply of [Response.json({ enabled: false }), Response.json({ enabled: 'true' }),
    Response.json({ enabled: true, url: 'https://example.invalid' }), Response.json({enabled: true}, { status: 401 }),
    new Response('{"enabled":true}'), new Response('{', { headers: { 'content-type': 'application/json' } })]) {
    assert.equal(await docsAgentEnabled(signal), false)
  }
  reply = Response.json({ enabled: true })
  controller.abort()
  assert.equal(await docsAgentEnabled(signal), false)
})
