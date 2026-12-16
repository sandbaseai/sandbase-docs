import assert from 'node:assert/strict'
import test from 'node:test'
import { articleTitle, docsAgentEnabled, fieldDirections, studioFrame } from '../.vitepress/theme/docs-agent.mjs'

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
  assert.ok(fetcher.mock.calls[0].arguments[1].signal instanceof AbortSignal)
  assert.deepEqual(fetcher.mock.calls[0].arguments, ['/lab/api/general-agent/docs-config', {
    method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal: fetcher.mock.calls[0].arguments[1].signal,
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

test('the same public name is distinct in request and response groups in all locales', () => {
  for (const [request, response] of [['Request body', 'Agent object'], ['请求体', 'Agent 对象'],
    ['リクエストボディ', 'Agent オブジェクト'], ['요청 본문', 'Agent 객체']]) {
    const input = { name: 'runtime_profile' }
    const result = { name: 'runtime_profile' }
    const header = { name: 'Idempotency-Key' }
    const directions = fieldDirections([
      { title: request, fields: [input] },
      { title: response, fields: [result] },
      { title: 'Headers', fields: [header] },
    ])
    assert.equal(directions.get(input), 'request')
    assert.equal(directions.get(result), 'response')
    assert.equal(directions.get(header), 'request')
  }
})

test('unknown headings, ambiguous declarations and grouped or malformed names have no action', () => {
  const result = { name: 'id' }
  const groups = [
    { title: 'Request body', fields: [{ name: 'id' }, { name: 'start · end' }, { name: 'start' }] },
    { title: 'Path parameters', fields: [{ name: 'id' }, { name: 'id' }] },
    { title: 'Response fields', fields: [result] },
    { title: 'Supported MIME types', fields: [{ name: 'image' }] },
    { title: 'Request Body', fields: [{ name: 'model' }] },
    { title: 'Response', fields: [null, ' a', '1x', 'a.b', 'a\n', 'field?', '_id', 'a b'].map(name => ({ name })) },
  ]
  assert.deepEqual([...fieldDirections(groups)], [[result, 'response']])
  assert.equal(fieldDirections().size, 0)
})

test('field actions depend only on public headings and field names', () => {
  const field = {
    name: 'model',
    get default() { assert.fail('default read') },
    get description() { assert.fail('description read') },
  }
  const directions = fieldDirections([{ title: 'Query parameters', fields: [field] }])
  assert.equal(directions.get(field), 'request')
  assert.equal(directions.has({ name: 'model' }), false)
})

function network(t, online) {
  const browser = Object.assign(new EventTarget(), { navigator: { onLine: online } })
  globalThis.window = browser
  t.after(() => { delete globalThis.window })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  return browser
}
const settle = () => new Promise(resolve => setImmediate(resolve))

test('transient failures permit one delayed anonymous retry only', async t => {
  network(t, true)
  for (const status of [408, 502, 503, 504]) {
    const fetcher = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status }))
    const pending = docsAgentEnabled(new AbortController().signal)
    await settle()
    t.mock.timers.tick(999)
    assert.equal(fetcher.mock.callCount(), 1)
    t.mock.timers.tick(1)
    assert.equal(await pending, false)
    assert.equal(fetcher.mock.callCount(), 2)
    for (const { arguments: [url, options] } of fetcher.mock.calls) {
      assert.equal(url, '/lab/api/general-agent/docs-config')
      assert.equal(options.credentials, 'omit')
      assert.equal(options.referrerPolicy, 'no-referrer')
      assert.equal(options.redirect, 'error')
    }
    fetcher.mock.restore()
  }
})

test('offline articles recover once on reconnect unless navigation cancels first', async t => {
  const browser = network(t, false)
  for (const leave of [true, false]) {
    const controller = new AbortController()
    let calls = 0
    const fetcher = t.mock.method(globalThis, 'fetch', async () => {
      if (++calls === 1) throw new TypeError('offline')
      return Response.json({ enabled: true })
    })
    const pending = docsAgentEnabled(controller.signal)
    await settle()
    t.mock.timers.tick(60000)
    assert.equal(calls, 1)
    if (leave) controller.abort()
    browser.dispatchEvent(new Event('online'))
    browser.dispatchEvent(new Event('online'))
    assert.equal(await pending, !leave)
    assert.equal(calls, leave ? 1 : 2)
    fetcher.mock.restore()
  }
})

test('timeout cancels the attempt, navigation cancels the retry', async t => {
  network(t, true)
  const fetcher = t.mock.method(globalThis, 'fetch', (_, { signal }) =>
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))))
  const controller = new AbortController()
  const pending = docsAgentEnabled(controller.signal)
  t.mock.timers.tick(4000)
  await settle()
  assert.equal(fetcher.mock.calls[0].arguments[1].signal.aborted, true)
  t.mock.timers.tick(1000)
  await settle()
  assert.equal(fetcher.mock.callCount(), 2)
  controller.abort()
  assert.equal(await pending, false)
  assert.equal(fetcher.mock.calls[1].arguments[1].signal.aborted, true)
})

test('respect explicit backoff and permission failures', async t => {
  for (const status of [401, 403, 404, 429, 503]) {
    const fetcher = t.mock.method(globalThis, 'fetch', async () =>
      new Response(null, { status, headers: status === 503 ? { 'Retry-After': '60' } : {} }))
    assert.equal(await docsAgentEnabled(new AbortController().signal), false)
    assert.equal(fetcher.mock.callCount(), 1)
    fetcher.mock.restore()
  }
})
